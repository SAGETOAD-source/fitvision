"""Validated, text-only community API inputs and explicit public projections."""

import re
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, field_validator

from app.exercises_config import EXERCISES


def known_exercise(value: str) -> str:
    if value not in EXERCISES:
        raise ValueError("Choose a supported FitVision exercise")
    return value


def without_null(value: str) -> str:
    # PostgreSQL text cannot store U+0000. Reject surrogates before UTF-8 serialization as well.
    if "\x00" in value or any(0xd800 <= ord(char) <= 0xdfff for char in value):
        raise ValueError("Unsupported character in text")
    return value


DisplayName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60), AfterValidator(without_null)]
PlanTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100), AfterValidator(without_null)]
CheckInNote = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500), AfterValidator(without_null)]
MessageText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000), AfterValidator(without_null)]
ExerciseKey = Annotated[str, StringConstraints(max_length=32), AfterValidator(known_exercise)]
RecordId = Annotated[int, Field(strict=True, ge=1, le=2_147_483_647)]
RepCount = Annotated[int, Field(strict=True, ge=0, le=20000)]
PlannedRepCount = Annotated[int, Field(strict=True, ge=1, le=20000)]
TargetReps = Annotated[int, Field(strict=True, ge=1, le=1000)]
Difficulty = Annotated[int, Field(strict=True, ge=1, le=5)]
Role = Literal["coach", "trainee"]
CheckInSource = Literal["tracked", "manual"]


class StrictInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EnableCoach(StrictInput):
    display_name: DisplayName


class EmptyInviteRequest(StrictInput):
    pass


class AcceptCoachInvite(EnableCoach):
    code: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9_-]{24}$")]


class PlanExercise(StrictInput):
    exercise: ExerciseKey
    sets: Annotated[int, Field(strict=True, ge=1, le=20)]
    reps: TargetReps


class CoachPlanCreate(StrictInput):
    relationship_id: RecordId
    title: PlanTitle
    scheduled_date: date
    exercises: list[PlanExercise] = Field(min_length=1, max_length=6)

    @field_validator("scheduled_date", mode="before")
    @classmethod
    def exact_calendar_date(cls, value: object) -> date:
        if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
            raise ValueError("Use a calendar date in YYYY-MM-DD format")
        day = date.fromisoformat(value)
        today = datetime.now(timezone.utc).date()
        # Allow yesterday UTC for time zones still on their current local day.
        if not today - timedelta(days=1) <= day <= today + timedelta(days=366):
            raise ValueError("Schedule a plan from the current day up to one year ahead")
        return day

    @field_validator("exercises")
    @classmethod
    def unique_exercises(cls, exercises: list[PlanExercise]) -> list[PlanExercise]:
        if len({item.exercise for item in exercises}) != len(exercises):
            raise ValueError("Each exercise can appear only once in a plan")
        return exercises


class CoachCheckInCreate(StrictInput):
    relationship_id: RecordId
    plan_id: RecordId | None = None
    exercise: ExerciseKey
    reps: RepCount
    planned_reps: PlannedRepCount | None = None
    difficulty: Difficulty | None = None
    note: CheckInNote | None = None
    source: CheckInSource = Field(description="Tracked is a client-reported device count, not a verified measurement.")


class CoachMessageCreate(StrictInput):
    text: MessageText


class CoachEnabled(BaseModel):
    coach_enabled: bool


class InviteCode(BaseModel):
    code: str


class CoachRelationshipView(BaseModel):
    id: int
    role: Role
    display_name: str


class CoachPlanView(BaseModel):
    id: int
    relationship_id: int
    title: str
    scheduled_date: date
    exercises: list[PlanExercise]
    completed: bool


class CoachCheckInView(BaseModel):
    id: int
    relationship_id: int
    plan_id: int | None
    exercise: str
    reps: int
    planned_reps: int | None
    difficulty: int | None
    note: str | None
    source: CheckInSource
    created_at: datetime


class CommunityView(CoachEnabled):
    relationships: list[CoachRelationshipView]
    plans: list[CoachPlanView]
    checkins: list[CoachCheckInView]


class CoachMessageView(BaseModel):
    id: int
    mine: bool
    text: str
    created_at: datetime


class CoachMessagePage(BaseModel):
    messages: list[CoachMessageView]
