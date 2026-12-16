"""Seller profiles and outbound gear listings."""
from alembic import op
import sqlalchemy as sa

revision = "gear_20261217"
down_revision = "coach_20261217"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "gearseller",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("display_name", sa.String(64), nullable=False),
    )
    op.create_table(
        "gearlisting",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("seller_id", sa.Integer(), sa.ForeignKey("gearseller.user_id", ondelete="CASCADE"), nullable=False),
        sa.Column("slot", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("category", sa.String(16), nullable=False),
        sa.Column("description", sa.String(600), nullable=False),
        sa.Column("price_minor", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
        sa.Column("merchant_url", sa.String(500), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("seller_id", "slot", name="uq_gearlisting_seller_slot"),
        sa.CheckConstraint("slot >= 0 AND slot < 20", name="ck_gearlisting_slot"),
        sa.CheckConstraint("price_minor BETWEEN 1 AND 100000000", name="ck_gearlisting_price"),
        sa.CheckConstraint("currency IN ('INR', 'USD', 'EUR', 'GBP')", name="ck_gearlisting_currency"),
        sa.CheckConstraint(
            "category IN ('weights','bands','mats','accessories','other')", name="ck_gearlisting_category",
        ),
    )
    op.create_index("ix_gearlisting_active_id", "gearlisting", ["active", "id"])


def downgrade() -> None:
    op.drop_table("gearlisting")
    op.drop_table("gearseller")
