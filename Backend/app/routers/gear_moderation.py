"""Account reports and staff-only moderation; reports do not unpublish listings."""
from datetime import datetime
from typing import Annotated, Literal
import unicodedata

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request
from pydantic import AfterValidator, BaseModel, ConfigDict, StringConstraints
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.auth.dependencies import get_current_user
from app.config import get_settings
from app.db.database import get_session
from app.db.gear_models import GearListing, GearModerationAction, GearReport, GearSeller, lock_listing
from app.db.models import User
from app.rate_limit import limiter

router = APIRouter()
Reason = Literal["unsafe_link", "misleading", "counterfeit", "other"]
Status = Literal["pending", "dismissed", "hidden"]
Identifier = Annotated[int, Path(gt=0, le=2147483647)]
DB = Annotated[Session, Depends(get_session)]
Auth = Annotated[User, Depends(get_current_user)]


def validate_note(value: str) -> str:
    if any(unicodedata.category(ch).startswith("C") and ch not in "\n\r" for ch in value):
        raise ValueError("Use plain text; control characters are not allowed.")
    return value


Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500), AfterValidator(validate_note)]


class ReportInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: Reason
    note: Note | None = None


class ModerationInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    note: Note | None = None


class ResolveInput(ModerationInput):
    action: Literal["dismiss", "hide"]


class Received(BaseModel):
    status: Literal["received"] = "received"


class ModeratorReport(BaseModel):
    id: int
    listing_id: int
    listing_available: bool
    listing_active: bool | None
    moderation_held: bool | None
    title: str
    merchant_url: str
    seller_name: str
    reason: Reason
    note: str | None
    status: Status
    created_at: datetime


class ModeratorQueue(BaseModel):
    can_moderate: Literal[True] = True
    reports: list[ModeratorReport]


class ResolveResponse(BaseModel):
    status: Status


class RestoreResponse(BaseModel):
    status: Literal["restored", "unchanged"]


def get_moderator(user: Auth) -> User:
    if user.id not in get_settings().gear_moderator_ids:
        raise HTTPException(status_code=403, detail="Moderation access is not available.")
    return user


Moderator = Annotated[User, Depends(get_moderator)]


@router.post("/listings/{listing_id}/reports", status_code=202, response_model=Received)
@limiter.limit("12/hour")
def report_listing(request: Request, listing_id: Identifier, values: ReportInput, user: Auth, db: DB):
    # Lock serializes with listing changes to avoid reporting an already removed/held listing.
    listing = lock_listing(db, listing_id, visible=True, excluding_seller=user.id)
    if not listing:
        return Received()
    seller = db.get(GearSeller, listing.seller_id)
    account = db.get(User, listing.seller_id)
    if not seller or not account or not account.is_active:
        return Received()
    existing = db.exec(select(GearReport.id).where(
        GearReport.listing_id == listing.id, GearReport.reporter_id == user.id, GearReport.status == "pending",
    )).first()
    if existing is not None:
        return Received()
    db.add(GearReport(
        listing_id=listing.id, original_listing_id=listing.id, reporter_id=user.id,
        title=listing.title, merchant_url=listing.merchant_url, seller_name=seller.display_name,
        reason=values.reason, note=values.note or None,
    ))
    try:
        db.commit()
    except IntegrityError:
        # The partial unique index enforces the pending-report limit across connections.
        db.rollback()
    return Received()


@router.get("/moderation", response_model=ModeratorQueue)
@limiter.limit("60/minute")
def moderation_queue(
    request: Request, moderator: Moderator, db: DB,
    status: Status = "pending", limit: int = Query(25, ge=1, le=100), offset: int = Query(0, ge=0, le=10000),
):
    rows = db.exec(
        select(GearReport, GearListing)
        .outerjoin(GearListing, GearListing.id == GearReport.listing_id)
        .where(GearReport.status == status)
        .order_by(GearReport.id.desc()).offset(offset).limit(limit)
    ).all()
    return ModeratorQueue(reports=[
        ModeratorReport(
            id=report.id, listing_id=report.original_listing_id, listing_available=listing is not None,
            listing_active=listing.active if listing is not None else None,
            moderation_held=listing.moderation_held if listing is not None else None,
            title=report.title, merchant_url=report.merchant_url, seller_name=report.seller_name,
            reason=report.reason, note=report.note, status=report.status, created_at=report.created_at,
        )
        for report, listing in rows
    ])


@router.post("/moderation/reports/{report_id}/resolve", response_model=ResolveResponse)
@limiter.limit("30/minute")
def resolve_report(request: Request, report_id: Identifier, values: ResolveInput, moderator: Moderator, db: DB):
    # Listing lock comes first, matching seller edit/removal and hold/restore ordering.
    current = db.get(GearReport, report_id)
    if current is None:
        raise HTTPException(status_code=404, detail="Report not found.")
    live_listing = lock_listing(db, current.listing_id) if current.listing_id is not None else None
    if live_listing is None and db.get_bind().dialect.name == "sqlite":
        db.exec(sa.update(GearReport).where(GearReport.id == report_id).values(id=GearReport.id))
    report = db.exec(
        select(GearReport).where(GearReport.id == report_id).with_for_update().execution_options(populate_existing=True)
    ).one()
    if report.status != "pending":
        raise HTTPException(status_code=409, detail="This report was already resolved.")
    if values.action == "hide":
        if live_listing is None or report.listing_id != live_listing.id:
            raise HTTPException(status_code=409, detail="The listing was removed. Dismiss the report to close it.")
        live_listing.moderation_held = True
        db.add(live_listing)
    report.status = "hidden" if values.action == "hide" else "dismissed"
    db.add(report)
    db.add(GearModerationAction(
        listing_id=report.original_listing_id, report_id=report.id, moderator_id=moderator.id,
        action=values.action, note=values.note or None,
    ))
    db.commit()
    return ResolveResponse(status=report.status)


@router.post("/moderation/listings/{listing_id}/restore", response_model=RestoreResponse)
@limiter.limit("30/minute")
def restore_listing(request: Request, listing_id: Identifier, moderator: Moderator, db: DB, values: ModerationInput | None = None):
    row = lock_listing(db, listing_id)
    if not row:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if not row.moderation_held:
        return RestoreResponse(status="unchanged")
    row.moderation_held = False
    db.add(row)
    db.add(GearModerationAction(
        listing_id=row.id, moderator_id=moderator.id, action="restore", note=(values.note or None) if values else None,
    ))
    db.commit()
    return RestoreResponse(status="restored")
