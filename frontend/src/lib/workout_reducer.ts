/**
 * workout_reducer.ts
 *
 * Pure state reducer and action definitions for the live workout screen.
 * Manages UI states: loading, active, permission_denied, body_not_visible, error, stopped.
 */

import { ExerciseConfig, ModelData } from "./types";
import type { FramingPhase } from "./squat_framing";

export const VALID_EXERCISE_KEYS = [
  "squat",
  "pushup",
  "situp",
  "pullup",
  "jumpingjack",
  "latpulldown",
] as const;

export type ValidExerciseKey = (typeof VALID_EXERCISE_KEYS)[number];

export function isValidExerciseKey(key: string): key is ValidExerciseKey {
  return VALID_EXERCISE_KEYS.includes(key as ValidExerciseKey);
}

export type WorkoutStatus =
  | "loading"
  | "active"
  | "permission_denied"
  | "body_not_visible"
  | "disconnected"
  | "error"
  | "stopped";

export interface WorkoutState {
  status: WorkoutStatus;
  exerciseKey: string;
  config: ExerciseConfig | null;
  framing: FramingPhase | null;
  setStarted: boolean;
  model: ModelData | null;
  repCount: number;
  confirmedState: string;
  feedback: string | null;
  errorMessage: string;
}

export type WorkoutAction =
  | { type: "INIT_START"; exerciseKey: string; completedReps?: number; setStarted?: boolean }
  | { type: "CAMERA_DISCONNECTED"; message: string }
  | { type: "CONFIG_LOADED"; config: ExerciseConfig; model: ModelData }
  | { type: "CAMERA_READY"; framing?: FramingPhase }
  | { type: "FRAMING_UPDATE"; phase: FramingPhase }
  | { type: "SET_STARTED" }
  | { type: "PERMISSION_DENIED" }
  | { type: "ERROR"; message: string }
  | {
      type: "FRAME_UPDATE";
      bodyVisible: boolean;
      confirmedState?: string;
      repCount?: number;
      feedback?: string | null;
    }
  | { type: "STOP" }
  | { type: "RESET_REPS" };

export const initialWorkoutState = (exerciseKey: string, setStarted = true): WorkoutState => ({
  status: "loading",
  exerciseKey: isValidExerciseKey(exerciseKey) ? exerciseKey : "squat",
  config: null,
  framing: null,
  setStarted,
  model: null,
  repCount: 0,
  confirmedState: "READY",
  feedback: null,
  errorMessage: "",
});

export function workoutReducer(
  state: WorkoutState,
  action: WorkoutAction
): WorkoutState {
  switch (action.type) {
    case "INIT_START":
      return {
        ...initialWorkoutState(action.exerciseKey, action.setStarted),
        repCount: action.completedReps ?? 0,
      };

    case "CONFIG_LOADED":
      return {
        ...state,
        config: action.config,
        model: action.model,
      };

    case "CAMERA_READY":
      if (state.status !== "loading") return state;
      return {
        ...state,
        status: "active",
        framing: action.framing ?? null,
      };

    case "FRAMING_UPDATE": {
      if ((state.status !== "active" && state.status !== "body_not_visible") || state.framing === action.phase) return state;
      return {
        ...state,
        framing: action.phase,
        status: action.phase === "lost" ? "body_not_visible" : "active",
        confirmedState: action.phase === "tracking" ? "READY" : "PAUSED",
        feedback: null,
      };
    }

    case "SET_STARTED":
      if (state.status !== "active" || state.setStarted) return state;
      return { ...state, setStarted: true, framing: "tracking", confirmedState: "READY", feedback: null };

    case "PERMISSION_DENIED":
      return {
        ...state,
        status: "permission_denied",
      };

    case "CAMERA_DISCONNECTED":
      return {
        ...state,
        status: "disconnected",
        confirmedState: "PAUSED",
        feedback: null,
        errorMessage: action.message,
      };

    case "ERROR":
      return {
        ...state,
        status: "error",
        errorMessage: action.message,
      };

    case "FRAME_UPDATE": {
      // Ignore stale frames from a stopped or interrupted run.
      if (
        state.status === "stopped" ||
        state.status === "permission_denied" ||
        state.status === "disconnected" ||
        state.status === "error"
      ) {
        return state;
      }

      // If body is not visible, transition status to body_not_visible (while retaining active counts)
      const nextStatus: WorkoutStatus = action.bodyVisible
        ? "active"
        : "body_not_visible";

      return {
        ...state,
        status: nextStatus,
        confirmedState: action.confirmedState ?? state.confirmedState,
        repCount: action.repCount !== undefined ? action.repCount : state.repCount,
        // Form assessed before losing the subject should not compete with the framing cue.
        feedback: !action.bodyVisible
          ? null
          : action.feedback !== undefined ? action.feedback : state.feedback,
      };
    }

    case "STOP":
      return {
        ...state,
        status: "stopped",
      };

    case "RESET_REPS":
      return {
        ...state,
        repCount: 0,
        feedback: null,
        confirmedState: "READY",
      };

    default:
      return state;
  }
}

