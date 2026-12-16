"""Opt-in coach–trainee relationships and their private records."""

from datetime import date, datetime, timezone

import sqlalchemy as sa
from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class CoachProfile(SQLModel, table=True):
    __tablename__ = "coach_profile"

    user_id: int = Field(foreign_key="user.id", ondelete="CASCADE", primary_key=True)
    display_name: str = Field(max_length=60)


class CoachInvite(SQLModel, table=True):
    __tablename__ = "coach_invite"

    code_hash: str = Field(max_length=64, primary_key=True)
    coach_user_id: int = Field(foreign_key="user.id", ondelete="CASCADE", index=True)
    expires_at: datetime = Field(sa_type=sa.DateTime(timezone=True))
    consumed_at: datetime | None = Field(default=None, sa_type=sa.DateTime(timezone=True))


class CoachRelationship(SQLModel, table=True):
    __tablename__ = "coach_relationship"
    __table_args__ = (
        sa.CheckConstraint("coach_user_id <> trainee_user_id", name="ck_coach_no_self_link"),
        sa.Index(
            "uq_coach_active_pair",
            "coach_user_id", "trainee_user_id", unique=True,
            postgresql_where=sa.text("revoked_at IS NULL"),
            sqlite_where=sa.text("revoked_at IS NULL"),
        ),
    )

    id: int | None = Field(default=None, primary_key=True)
    coach_user_id: int = Field(foreign_key="user.id", ondelete="CASCADE", index=True)
    trainee_user_id: int = Field(foreign_key="user.id", ondelete="CASCADE", index=True)
    coach_name: str = Field(max_length=60)
    trainee_name: str = Field(max_length=60)
    created_at: datetime = Field(default_factory=utc_now, sa_type=sa.DateTime(timezone=True))
    revoked_at: datetime | None = Field(default=None, sa_type=sa.DateTime(timezone=True))


class CoachPlan(SQLModel, table=True):
    __tablename__ = "coach_plan"

    id: int | None = Field(default=None, primary_key=True)
    relationship_id: int = Field(foreign_key="coach_relationship.id", ondelete="CASCADE", index=True)
    title: str = Field(max_length=100)
    scheduled_date: date
    exercises: list[dict[str, str | int]] = Field(sa_column=sa.Column(sa.JSON(), nullable=False))


class CoachCheckIn(SQLModel, table=True):
    __tablename__ = "coach_checkin"
    __table_args__ = (
        sa.CheckConstraint("source IN ('tracked', 'manual')", name="ck_coach_checkin_source"),
    )

    id: int | None = Field(default=None, primary_key=True)
    relationship_id: int = Field(foreign_key="coach_relationship.id", ondelete="CASCADE", index=True)
    plan_id: int | None = Field(default=None, foreign_key="coach_plan.id", ondelete="CASCADE", index=True)
    exercise: str = Field(max_length=32)
    reps: int
    planned_reps: int | None = None
    difficulty: int | None = None
    note: str | None = Field(default=None, max_length=500)
    source: str = Field(max_length=7)
    created_at: datetime = Field(default_factory=utc_now, sa_type=sa.DateTime(timezone=True))


class CoachMessage(SQLModel, table=True):
    __tablename__ = "coach_message"
    __table_args__ = (sa.Index("ix_coach_message_timeline", "relationship_id", "id"),)

    id: int | None = Field(default=None, primary_key=True)
    relationship_id: int = Field(foreign_key="coach_relationship.id", ondelete="CASCADE")
    sender_user_id: int = Field(foreign_key="user.id", ondelete="CASCADE")
    text: str = Field(max_length=2000)
    created_at: datetime = Field(default_factory=utc_now, sa_type=sa.DateTime(timezone=True))
