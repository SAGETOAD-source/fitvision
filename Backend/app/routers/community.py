"""Private coaching plans, check-ins and text chat for mutually linked accounts."""

import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

import sqlalchemy as sa
from fastapi import APIRouter, Body, Depends, Path, Query, Request, Response
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.auth.dependencies import get_current_user
from app.db.community_models import CoachCheckIn, CoachInvite, CoachMessage, CoachPlan, CoachProfile, CoachRelationship, utc_now
from app.db.database import get_session
from app.db.models import User
from app.exceptions import FitVisionError
from app.models.community_schemas import (
    AcceptCoachInvite,
    CoachCheckInCreate,
    CoachCheckInView,
    CoachEnabled,
    CoachMessageCreate,
    CoachMessagePage,
    CoachMessageView,
    CoachPlanCreate,
    CoachPlanView,
    CoachRelationshipView,
    CommunityView,
    EmptyInviteRequest,
    EnableCoach,
    InviteCode,
    Role,
)
from app.rate_limit import get_client_ip, limiter

Db = Annotated[Session, Depends(get_session)]
BaseUser = Annotated[User, Depends(get_current_user)]
LinkId = Annotated[int, Path(ge=1, le=2_147_483_647)]
Cursor = Annotated[int | None, Query(ge=1, le=2_147_483_647)]
PageLimit = Annotated[int, Query(ge=1, le=100)]
INVITE_LIFETIME = timedelta(minutes=20)


class CommunityNotFound(FitVisionError):
    status_code = 404


class CommunityInvalid(FitVisionError):
    status_code = 422


class CommunityConflict(FitVisionError):
    status_code = 409


def _identity(request: Request, current_user: BaseUser) -> int:
    assert current_user.id is not None
    request.state.community_user_id = current_user.id
    return current_user.id


def _account_key(request: Request) -> str:
    user_id = getattr(request.state, "community_user_id", None)
    return f"community:{user_id}" if user_id is not None else get_client_ip(request)


def _private_response(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store, private"


CurrentUserId = Annotated[int, Depends(_identity)]

router = APIRouter(prefix="/community", tags=["community"], dependencies=[Depends(_private_response)])


def _digest(code: str) -> str:
    return hashlib.sha256(code.encode("ascii")).hexdigest()


def _member(user_id: int):
    return sa.or_(
        CoachRelationship.coach_user_id == user_id,
        CoachRelationship.trainee_user_id == user_id,
    )


def _link(
    db: Session, relationship_id: int, user_id: int, role: Role | None = None, *, write: bool = False,
) -> CoachRelationship:
    criteria = [
        CoachRelationship.id == relationship_id,
        CoachRelationship.revoked_at.is_(None),
        _member(user_id),
    ]
    if role == "coach":
        criteria.append(CoachRelationship.coach_user_id == user_id)
    if role == "trainee":
        criteria.append(CoachRelationship.trainee_user_id == user_id)
    stmt = select(CoachRelationship).where(*criteria)
    if write and db.get_bind().dialect.name == "sqlite":
        # SQLite ignores SELECT FOR UPDATE. An authorized no-op update locks the
        # writer before adding a private item, so revocation cannot interleave.
        locked_id = db.execute(
            sa.update(CoachRelationship).where(*criteria).values(revoked_at=None)
            .returning(CoachRelationship.id)
        ).scalar_one_or_none()
        if locked_id is None:
            raise CommunityNotFound("Active relationship not found")
    elif write:
        stmt = stmt.with_for_update()
    row = db.exec(stmt).first()
    if row is None:
        raise CommunityNotFound("Active relationship not found")
    return row


def _relationship_view(row: CoachRelationship, user_id: int) -> CoachRelationshipView:
    assert row.id is not None
    is_coach = row.coach_user_id == user_id
    return CoachRelationshipView(
        id=row.id,
        role="coach" if is_coach else "trainee",
        display_name=row.trainee_name if is_coach else row.coach_name,
    )


def _aware(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def _plan_view(row: CoachPlan, completed: bool) -> CoachPlanView:
    assert row.id is not None
    return CoachPlanView(
        id=row.id, relationship_id=row.relationship_id, title=row.title,
        scheduled_date=row.scheduled_date, exercises=row.exercises, completed=completed,
    )


def _checkin_view(row: CoachCheckIn) -> CoachCheckInView:
    assert row.id is not None
    return CoachCheckInView(
        id=row.id, relationship_id=row.relationship_id, plan_id=row.plan_id,
        exercise=row.exercise, reps=row.reps, planned_reps=row.planned_reps, difficulty=row.difficulty,
        note=row.note, source=row.source, created_at=_aware(row.created_at),
    )


def _message_view(row: CoachMessage, user_id: int) -> CoachMessageView:
    assert row.id is not None
    return CoachMessageView(
        id=row.id, mine=row.sender_user_id == user_id, text=row.text, created_at=_aware(row.created_at),
    )


@router.get("/me", response_model=CommunityView, response_model_exclude_none=True)
@limiter.limit("90/minute", key_func=_account_key)
def my_community(
    request: Request, user_id: CurrentUserId, db: Db,
    limit: PageLimit = 40,
    relationship_before_id: Cursor = None,
    plan_before_id: Cursor = None,
    checkin_before_id: Cursor = None,
) -> CommunityView:
    criteria = (_member(user_id), CoachRelationship.revoked_at.is_(None))
    relationship_read = select(CoachRelationship).where(*criteria)
    if relationship_before_id is not None:
        relationship_read = relationship_read.where(CoachRelationship.id < relationship_before_id)
    relationships = db.exec(relationship_read.order_by(CoachRelationship.id.desc()).limit(limit)).all()

    active_links = select(CoachRelationship.id).where(*criteria)
    plan_read = select(CoachPlan).where(CoachPlan.relationship_id.in_(active_links))
    if plan_before_id is not None:
        plan_read = plan_read.where(CoachPlan.id < plan_before_id)
    plans = db.exec(plan_read.order_by(CoachPlan.id.desc()).limit(limit)).all()

    completed_by_plan: dict[int, set[str]] = {}
    if plans:
        completion_rows = db.exec(
            select(CoachCheckIn.plan_id, CoachCheckIn.exercise)
            .where(CoachCheckIn.plan_id.in_([plan.id for plan in plans]), CoachCheckIn.reps > 0)
            .distinct()
        ).all()
        for plan_id, exercise in completion_rows:
            if plan_id is not None:
                completed_by_plan.setdefault(plan_id, set()).add(exercise)

    checkin_read = select(CoachCheckIn).where(CoachCheckIn.relationship_id.in_(active_links))
    if checkin_before_id is not None:
        checkin_read = checkin_read.where(CoachCheckIn.id < checkin_before_id)
    checkins = db.exec(checkin_read.order_by(CoachCheckIn.id.desc()).limit(limit)).all()

    return CommunityView(
        coach_enabled=db.get(CoachProfile, user_id) is not None,
        relationships=[_relationship_view(row, user_id) for row in relationships],
        plans=[
            _plan_view(plan, bool(plan.exercises) and all(
                exercise["exercise"] in completed_by_plan.get(plan.id, set()) for exercise in plan.exercises
            ))
            for plan in plans
        ],
        checkins=[_checkin_view(row) for row in checkins],
    )


@router.post("/coach/enable", response_model=CoachEnabled)
@limiter.limit("8/minute", key_func=_account_key)
def enable_coach(request: Request, body: EnableCoach, user_id: CurrentUserId, db: Db) -> CoachEnabled:
    profile = db.get(CoachProfile, user_id)
    if profile is None:
        profile = CoachProfile(user_id=user_id, display_name=body.display_name)
    else:
        profile.display_name = body.display_name
    db.add(profile)
    try:
        db.commit()
    except IntegrityError:
        # A concurrent first enable can insert the per-account row before this request.
        db.rollback()
        profile = db.get(CoachProfile, user_id)
        if profile is None:
            raise CommunityConflict("Could not enable coach mode; try again") from None
        profile.display_name = body.display_name
        db.add(profile)
        db.commit()
    return CoachEnabled(coach_enabled=True)


@router.post("/coach/invites", response_model=InviteCode, status_code=201)
@limiter.limit("8/minute", key_func=_account_key)
def create_coach_invite(
    request: Request, user_id: CurrentUserId, db: Db, body: EmptyInviteRequest = Body(default=EmptyInviteRequest()),
) -> InviteCode:
    if db.get(CoachProfile, user_id) is None:
        raise CommunityConflict("Enable coach mode first")
    now = utc_now()
    db.execute(
        sa.delete(CoachInvite).where(
            CoachInvite.coach_user_id == user_id, CoachInvite.expires_at <= now,
        )
    )
    code = secrets.token_urlsafe(18)
    db.add(CoachInvite(code_hash=_digest(code), coach_user_id=user_id, expires_at=now + INVITE_LIFETIME))
    db.commit()
    return InviteCode(code=code)


@router.post("/coach/accept", response_model=CoachRelationshipView, status_code=201)
@limiter.limit("12/minute", key_func=_account_key)
def accept_coach_invite(
    request: Request, body: AcceptCoachInvite, user_id: CurrentUserId, db: Db,
) -> CoachRelationshipView:
    now = utc_now()
    # Claim the digest once with an atomic expiry/consumption check.
    coach_id = db.execute(
        sa.update(CoachInvite)
        .where(
            CoachInvite.code_hash == _digest(body.code),
            CoachInvite.coach_user_id != user_id,
            CoachInvite.consumed_at.is_(None),
            CoachInvite.expires_at > now,
        )
        .values(consumed_at=now)
        .returning(CoachInvite.coach_user_id)
    ).scalar_one_or_none()
    if coach_id is None:
        raise CommunityNotFound("Invite is unavailable")
    coach = db.get(CoachProfile, coach_id)
    coach_account = db.get(User, coach_id)
    if coach is None or coach_account is None or not coach_account.is_active:
        db.rollback()
        raise CommunityNotFound("Invite is unavailable")
    relationship = CoachRelationship(
        coach_user_id=coach_id, trainee_user_id=user_id,
        coach_name=coach.display_name, trainee_name=body.display_name,
    )
    db.add(relationship)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise CommunityConflict("You are already linked to this coach") from None
    db.refresh(relationship)
    return _relationship_view(relationship, user_id)


@router.delete("/relationships/{relationship_id}", status_code=204, response_class=Response)
@limiter.limit("15/minute", key_func=_account_key)
def revoke_coach_relationship(
    request: Request, relationship_id: LinkId, user_id: CurrentUserId, db: Db, response: Response,
) -> Response:
    revoked = db.execute(
        sa.update(CoachRelationship)
        .where(CoachRelationship.id == relationship_id, CoachRelationship.revoked_at.is_(None), _member(user_id))
        .values(revoked_at=utc_now())
        .returning(CoachRelationship.id)
    ).scalar_one_or_none()
    if revoked is None:
        raise CommunityNotFound("Active relationship not found")
    db.commit()
    response.status_code = 204
    return response


@router.post("/plans", response_model=CoachPlanView, status_code=201)
@limiter.limit("20/minute", key_func=_account_key)
def assign_plan(request: Request, body: CoachPlanCreate, user_id: CurrentUserId, db: Db) -> CoachPlanView:
    _link(db, body.relationship_id, user_id, "coach", write=True)
    plan = CoachPlan(
        relationship_id=body.relationship_id, title=body.title, scheduled_date=body.scheduled_date,
        exercises=[exercise.model_dump() for exercise in body.exercises],
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return _plan_view(plan, False)


@router.post("/checkins", response_model=CoachCheckInView, response_model_exclude_none=True, status_code=201)
@limiter.limit("30/minute", key_func=_account_key)
def create_checkin(
    request: Request, body: CoachCheckInCreate, user_id: CurrentUserId, db: Db,
) -> CoachCheckInView:
    _link(db, body.relationship_id, user_id, "trainee", write=True)
    planned_reps = body.planned_reps
    if body.plan_id is not None:
        plan = db.exec(
            select(CoachPlan).where(CoachPlan.id == body.plan_id, CoachPlan.relationship_id == body.relationship_id)
        ).first()
        if plan is None:
            raise CommunityNotFound("Plan not found for this relationship")
        assignment = next((item for item in plan.exercises if item["exercise"] == body.exercise), None)
        if assignment is None:
            raise CommunityInvalid("This exercise is not assigned in the plan")
        # Use the assigned total across all sets; store actual reported reps separately.
        planned_reps = int(assignment["sets"]) * int(assignment["reps"])
    checkin = CoachCheckIn(
        relationship_id=body.relationship_id, plan_id=body.plan_id, exercise=body.exercise,
        reps=body.reps, planned_reps=planned_reps, difficulty=body.difficulty, note=body.note, source=body.source,
    )
    db.add(checkin)
    db.commit()
    db.refresh(checkin)
    return _checkin_view(checkin)


@router.get("/relationships/{relationship_id}/messages", response_model=CoachMessagePage)
@limiter.limit("90/minute", key_func=_account_key)
def list_coach_messages(
    request: Request, relationship_id: LinkId, user_id: CurrentUserId, db: Db,
    limit: PageLimit = 40, before_id: Cursor = None,
) -> CoachMessagePage:
    _link(db, relationship_id, user_id)
    query = select(CoachMessage).where(CoachMessage.relationship_id == relationship_id)
    if before_id is not None:
        query = query.where(CoachMessage.id < before_id)
    messages = db.exec(query.order_by(CoachMessage.id.desc()).limit(limit)).all()
    return CoachMessagePage(messages=[_message_view(row, user_id) for row in reversed(messages)])


@router.post("/relationships/{relationship_id}/messages", response_model=CoachMessageView, status_code=201)
@limiter.limit("30/minute", key_func=_account_key)
def send_coach_message(
    request: Request, relationship_id: LinkId, body: CoachMessageCreate, user_id: CurrentUserId, db: Db,
) -> CoachMessageView:
    _link(db, relationship_id, user_id, write=True)
    row = CoachMessage(relationship_id=relationship_id, sender_user_id=user_id, text=body.text)
    db.add(row)
    db.commit()
    db.refresh(row)
    return _message_view(row, user_id)
