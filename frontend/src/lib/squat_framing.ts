import { POSE_LANDMARKS } from "./pose_utils";
import type { NormalizedLandmark } from "./types";

export type FramingPhase = "checking" | "ready" | "tracking" | "lost" | "rearming";

export const FRAME_STALE_MS = 650;
export const FRAME_READY_MS = 360;
export const FRAME_READY_SAMPLES = 4;
export const FRAME_LOSS_CUE_MS = 180;
export const SQUAT_UPRIGHT_DEGREES = 150;

const required = ["NOSE", "LEFT_HIP", "RIGHT_HIP", "LEFT_KNEE", "RIGHT_KNEE", "LEFT_ANKLE", "RIGHT_ANKLE"];
const footMarkers = ["LEFT_HEEL", "RIGHT_HEEL", "LEFT_FOOT_INDEX", "RIGHT_FOOT_INDEX"];

/** A guided setup check, not a determination of camera alignment or form quality. */
export function hasUsableSquatFrame(
  landmarks: NormalizedLandmark[],
  confidence: number
): boolean {
  const inFrame = (name: string) => {
    const point = landmarks[POSE_LANDMARKS[name]];
    return !!point && Number.isFinite(point.x) && Number.isFinite(point.y)
      && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1
      && typeof point.visibility === "number" && point.visibility >= confidence;
  };
  return required.every(inFrame) && footMarkers.some(inFrame);
}

type Observation = "invalid" | "upright" | "other";

export interface FrameGateResult {
  phase: FramingPhase;
  feed: boolean;
  discardPending: boolean;
}

/** Consumes only distinct frames with monotonic timestamps. It does not own the rep total. */
export class SquatFrameGate {
  phase: FramingPhase;
  started: boolean;
  private armed: boolean;
  private uprightSince: number | null = null;
  private uprightSamples = 0;
  private lostSince: number | null = null;
  private lastValidAt: number | null = null;

  constructor(requireStart: boolean, alreadyStarted = false) {
    this.started = !requireStart || alreadyStarted;
    this.armed = !requireStart;
    this.phase = this.started ? (this.armed ? "tracking" : "rearming") : "checking";
  }

  private clearBaseline() {
    this.uprightSince = null;
    this.uprightSamples = 0;
  }

  interrupt(now: number, showImmediately = false): FrameGateResult {
    const discardPending = this.armed;
    this.armed = false;
    this.lastValidAt = null;
    this.clearBaseline();
    this.lostSince ??= now;
    if (!this.started) {
      this.phase = "checking";
    } else if (showImmediately || now - this.lostSince >= FRAME_LOSS_CUE_MS) {
      this.phase = "lost";
    }
    return { phase: this.phase, feed: false, discardPending };
  }

  observe(observation: Observation, now: number): FrameGateResult {
    if (observation === "invalid") return this.interrupt(now);
    const stale = this.lastValidAt !== null && now - this.lastValidAt >= FRAME_STALE_MS;
    const discardPending = stale ? this.interrupt(now).discardPending : false;
    this.lastValidAt = now;
    this.lostSince = null;
    if (this.armed) {
      return { phase: "tracking", feed: true, discardPending };
    }

    if (observation === "upright") {
      this.uprightSince ??= now;
      this.uprightSamples += 1;
    } else {
      this.clearBaseline();
    }

    const stable = this.uprightSince !== null
      && now - this.uprightSince >= FRAME_READY_MS
      && this.uprightSamples >= FRAME_READY_SAMPLES;
    if (this.started && stable) {
      this.armed = true;
      this.phase = "tracking";
    } else if (this.started) {
      this.phase = "rearming";
    } else {
      this.phase = stable ? "ready" : "checking";
    }

    // Never feed the frame that establishes a new baseline into the previous movement.
    return { phase: this.phase, feed: false, discardPending };
  }

  start(now: number): boolean {
    if (this.started || this.phase !== "ready" || this.lastValidAt === null
      || now - this.lastValidAt >= FRAME_STALE_MS) return false;
    this.started = true;
    this.armed = true;
    this.phase = "tracking";
    return true;
  }
}
