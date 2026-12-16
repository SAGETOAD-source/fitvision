"""Keep report snapshots and audited staff holds separate from seller publication."""
from alembic import op
import sqlalchemy as sa

revision = "gear_moderation_20261217"
down_revision = "gear_20261217"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("gearlisting", sa.Column("moderation_held", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.create_table(
        "gearreport",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("listing_id", sa.Integer(), sa.ForeignKey("gearlisting.id", ondelete="SET NULL")),
        sa.Column("original_listing_id", sa.Integer(), nullable=False),
        sa.Column("reporter_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="SET NULL")),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("merchant_url", sa.String(500), nullable=False),
        sa.Column("seller_name", sa.String(64), nullable=False),
        sa.Column("reason", sa.String(20), nullable=False),
        sa.Column("note", sa.String(500)),
        sa.Column("status", sa.String(12), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status IN ('pending','dismissed','hidden')", name="ck_gearreport_status"),
        sa.CheckConstraint(
            "reason IN ('unsafe_link','misleading','counterfeit','other')", name="ck_gearreport_reason",
        ),
    )
    pending = sa.text("status = 'pending' AND listing_id IS NOT NULL")
    op.create_index(
        "uq_gearreport_pending", "gearreport", ["listing_id", "reporter_id"], unique=True,
        sqlite_where=pending, postgresql_where=pending,
    )
    op.create_index("ix_gearreport_status_id", "gearreport", ["status", "id"])
    op.create_index("ix_gearreport_listing_id", "gearreport", ["listing_id"])
    op.create_table(
        "gearmoderationaction",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("listing_id", sa.Integer(), nullable=False),
        sa.Column("report_id", sa.Integer(), sa.ForeignKey("gearreport.id")),
        sa.Column("moderator_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(12), nullable=False),
        sa.Column("note", sa.String(500)),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("action IN ('dismiss','hide','restore')", name="ck_gearmoderationaction_action"),
        sa.UniqueConstraint("report_id", name="uq_gearmoderationaction_report"),
    )


def downgrade() -> None:
    op.drop_table("gearmoderationaction")
    op.drop_table("gearreport")
    op.drop_column("gearlisting", "moderation_held")
