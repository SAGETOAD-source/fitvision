"""Seller profiles and seller-owned outbound catalogue listings."""
from datetime import datetime, timezone

import sqlalchemy as sa
from sqlmodel import Field, Session, SQLModel, select


class GearSeller(SQLModel, table=True):
    user_id: int = Field(foreign_key="user.id", ondelete="CASCADE", primary_key=True)
    display_name: str = Field(max_length=64)


class GearListing(SQLModel, table=True):
    __table_args__ = (
        sa.UniqueConstraint("seller_id", "slot", name="uq_gearlisting_seller_slot"),
        sa.CheckConstraint("slot >= 0 AND slot < 20", name="ck_gearlisting_slot"),
        sa.CheckConstraint("price_minor BETWEEN 1 AND 100000000", name="ck_gearlisting_price"),
        sa.CheckConstraint("currency IN ('INR', 'USD', 'EUR', 'GBP')", name="ck_gearlisting_currency"),
        sa.CheckConstraint(
            "category IN ('weights','bands','mats','accessories','other')", name="ck_gearlisting_category",
        ),
        sa.Index("ix_gearlisting_active_id", "active", "id"),
    )

    id: int | None = Field(default=None, primary_key=True)
    seller_id: int = Field(foreign_key="gearseller.user_id", ondelete="CASCADE")
    slot: int
    title: str = Field(max_length=100)
    category: str = Field(max_length=16)
    description: str = Field(max_length=600)
    price_minor: int
    currency: str = Field(max_length=3)
    merchant_url: str = Field(max_length=500)
    active: bool = True
    moderation_held: bool = Field(default=False, sa_column_kwargs={"server_default": sa.false()})
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_type=sa.DateTime(timezone=True),
    )


class GearReport(SQLModel, table=True):
    """Snapshot submitted details so an edit or deletion cannot rewrite a report."""
    __table_args__ = (
        sa.CheckConstraint("status IN ('pending','dismissed','hidden')", name="ck_gearreport_status"),
        sa.CheckConstraint(
            "reason IN ('unsafe_link','misleading','counterfeit','other')", name="ck_gearreport_reason",
        ),
        sa.Index(
            "uq_gearreport_pending", "listing_id", "reporter_id", unique=True,
            sqlite_where=sa.text("status = 'pending' AND listing_id IS NOT NULL"),
            postgresql_where=sa.text("status = 'pending' AND listing_id IS NOT NULL"),
        ),
        sa.Index("ix_gearreport_status_id", "status", "id"),
        sa.Index("ix_gearreport_listing_id", "listing_id"),
    )

    id: int | None = Field(default=None, primary_key=True)
    listing_id: int | None = Field(default=None, foreign_key="gearlisting.id", ondelete="SET NULL")
    original_listing_id: int
    reporter_id: int | None = Field(default=None, foreign_key="user.id", ondelete="SET NULL")
    title: str = Field(max_length=100)
    merchant_url: str = Field(max_length=500)
    seller_name: str = Field(max_length=64)
    reason: str = Field(max_length=20)
    note: str | None = Field(default=None, max_length=500)
    status: str = Field(default="pending", max_length=12)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_type=sa.DateTime(timezone=True),
    )


class GearModerationAction(SQLModel, table=True):
    """Append-only decision history. Snapshot identifiers remain available after withdrawal."""
    __table_args__ = (
        sa.CheckConstraint("action IN ('dismiss','hide','restore')", name="ck_gearmoderationaction_action"),
        sa.UniqueConstraint("report_id", name="uq_gearmoderationaction_report"),
    )

    id: int | None = Field(default=None, primary_key=True)
    listing_id: int
    report_id: int | None = Field(default=None, foreign_key="gearreport.id")
    moderator_id: int
    action: str = Field(max_length=12)
    note: str | None = Field(default=None, max_length=500)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_type=sa.DateTime(timezone=True),
    )


def lock_listing(
    db: Session, listing_id: int, *, seller_id: int | None = None, visible: bool = False,
    excluding_seller: int | None = None,
) -> GearListing | None:
    """SQL-only, common lock ordering for checkout link report, hold, edit, and removal."""
    filters = [GearListing.id == listing_id]
    if seller_id is not None:
        filters.append(GearListing.seller_id == seller_id)
    if visible:
        filters.extend([GearListing.active.is_(True), GearListing.moderation_held.is_(False)])
    if excluding_seller is not None:
        filters.append(GearListing.seller_id != excluding_seller)
    if db.get_bind().dialect.name == "sqlite":
        # SQLite ignores FOR UPDATE. A no-op update takes the writer lock before the read.
        db.exec(sa.update(GearListing).where(*filters).values(id=GearListing.id))
    return db.exec(
        select(GearListing).where(*filters).with_for_update().execution_options(populate_existing=True)
    ).first()
