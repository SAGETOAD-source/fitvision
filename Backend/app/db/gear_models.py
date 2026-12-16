"""Seller profiles and seller-owned outbound catalogue listings."""
from datetime import datetime, timezone

import sqlalchemy as sa
from sqlmodel import Field, SQLModel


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
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_type=sa.DateTime(timezone=True),
    )
