import { isValidExerciseKey, type ValidExerciseKey } from "./workout_reducer";
import type { RoutineQueueItem, WorkoutSegment } from "./workout_session";

export const CHECKIN_SLOT = "fitvision.coach-checkin";
export const CHECKIN_QUEUE_SLOT = "fitvision.coach-checkins";

export type CheckinDraft = { planId: number | null; exercise: ValidExerciseKey; reps: number };
export type AssignedWorkout = { title: string; scheduledDate: string; queue: RoutineQueueItem[] };

export function parseAssignedPlanId(input: string | null): number | null {
  if (!input || !/^[1-9][0-9]{0,9}$/.test(input)) return null;
  const id = Number(input);
  return id <= 2147483647 ? id : null;
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function boundedInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function coachWorkoutFromOverview(data: unknown, planId: number): AssignedWorkout | null {
  const root = object(data);
  if (!Array.isArray(root?.plans) || !Array.isArray(root.relationships)) return null;
  const rawPlan = root.plans.map(object).find((candidate) => candidate?.id === planId);
  if (!rawPlan || typeof rawPlan.title !== "string" || typeof rawPlan.scheduled_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(rawPlan.scheduled_date) || !Array.isArray(rawPlan.exercises) ||
      rawPlan.exercises.length < 1 || rawPlan.exercises.length > 6) return null;
  if (!root.relationships.map(object).some((relationship) =>
    relationship?.id === rawPlan.relationship_id && relationship?.role === "trainee"
  )) return null;

  const queue: RoutineQueueItem[] = [];
  const seen = new Set<string>();
  for (const entry of rawPlan.exercises) {
    const item = object(entry);
    if (typeof item?.exercise !== "string" || !isValidExerciseKey(item.exercise)
      || seen.has(item.exercise) || !boundedInt(item.sets, 1, 20) || !boundedInt(item.reps, 1, 1000)) return null;
    seen.add(item.exercise);
    queue.push({ exercise: item.exercise, targetSets: item.sets, targetReps: item.reps });
  }
  return { title: rawPlan.title, scheduledDate: rawPlan.scheduled_date, queue };
}

export function workoutCheckinDrafts(segments: readonly WorkoutSegment[], planId: number | null): CheckinDraft[] {
  const totals = new Map<ValidExerciseKey, number>();
  for (const segment of segments) {
    if (!segment.startedAt || !segment.endedAt || !isValidExerciseKey(segment.exercise) || !boundedInt(segment.reps, 1, 1000)) continue;
    totals.set(segment.exercise, (totals.get(segment.exercise) ?? 0) + segment.reps);
  }
  return [...totals].filter(([, reps]) => reps <= 20000).map(([exercise, reps]) => ({ planId, exercise, reps }));
}
