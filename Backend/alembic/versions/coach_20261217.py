"""Private coach relationships, invites, assigned plans, check-ins and messages."""

from alembic import op
import sqlalchemy as sa


revision = "coach_20261217"
down_revision = "0003_workout_save_keys"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "coach_profile",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("display_name", sa.String(60), nullable=False),
    )
    op.create_table(
        "coach_invite",
        sa.Column("code_hash", sa.String(64), primary_key=True),
        sa.Column("coach_user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("consumed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_coach_invite_coach_user_id", "coach_invite", ["coach_user_id"])

    op.create_table(
        "coach_relationship",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("coach_user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), nullable=False),
        sa.Column("trainee_user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), nullable=False),
        sa.Column("coach_name", sa.String(60), nullable=False),
        sa.Column("trainee_name", sa.String(60), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("coach_user_id <> trainee_user_id", name="ck_coach_no_self_link"),
    )
    op.create_index("ix_coach_relationship_coach_user_id", "coach_relationship", ["coach_user_id"])
    op.create_index("ix_coach_relationship_trainee_user_id", "coach_relationship", ["trainee_user_id"])
    op.create_index(
        "uq_coach_active_pair", "coach_relationship", ["coach_user_id", "trainee_user_id"], unique=True,
        postgresql_where=sa.text("revoked_at IS NULL"), sqlite_where=sa.text("revoked_at IS NULL"),
    )

    op.create_table(
        "coach_plan",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("relationship_id", sa.Integer(), sa.ForeignKey("coach_relationship.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("scheduled_date", sa.Date(), nullable=False),
        sa.Column("exercises", sa.JSON(), nullable=False),
    )
    op.create_index("ix_coach_plan_relationship_id", "coach_plan", ["relationship_id"])

    op.create_table(
        "coach_checkin",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("relationship_id", sa.Integer(), sa.ForeignKey("coach_relationship.id", ondelete="CASCADE"), nullable=False),
        sa.Column("plan_id", sa.Integer(), sa.ForeignKey("coach_plan.id", ondelete="CASCADE"), nullable=True),
        sa.Column("exercise", sa.String(32), nullable=False),
        sa.Column("reps", sa.Integer(), nullable=False),
        sa.Column("planned_reps", sa.Integer(), nullable=True),
        sa.Column("difficulty", sa.Integer(), nullable=True),
        sa.Column("note", sa.String(500), nullable=True),
        sa.Column("source", sa.String(7), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("source IN ('tracked', 'manual')", name="ck_coach_checkin_source"),
    )
    op.create_index("ix_coach_checkin_relationship_id", "coach_checkin", ["relationship_id"])
    op.create_index("ix_coach_checkin_plan_id", "coach_checkin", ["plan_id"])

    op.create_table(
        "coach_message",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("relationship_id", sa.Integer(), sa.ForeignKey("coach_relationship.id", ondelete="CASCADE"), nullable=False),
        sa.Column("sender_user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), nullable=False),
        sa.Column("text", sa.String(2000), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_coach_message_timeline", "coach_message", ["relationship_id", "id"])


def downgrade() -> None:
    for name in ("coach_message", "coach_checkin", "coach_plan", "coach_relationship", "coach_invite", "coach_profile"):
        op.drop_table(name)
