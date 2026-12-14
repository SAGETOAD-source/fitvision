"""Associate a workout save key with one completed workout per account."""

from alembic import op
import sqlalchemy as sa


revision = "0003_workout_save_keys"
down_revision = "0002_timezone_aware_datetimes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "workoutsavekey",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("user.id"), nullable=False),
        sa.Column("save_key", sa.String(36), nullable=False),
        sa.Column("payload_hash", sa.String(64), nullable=False),
        sa.Column(
            "workout_id", sa.Integer(),
            sa.ForeignKey("workoutsession.id", ondelete="CASCADE"),
            nullable=False, unique=True,
        ),
        sa.PrimaryKeyConstraint("user_id", "save_key"),
    )


def downgrade() -> None:
    op.drop_table("workoutsavekey")
