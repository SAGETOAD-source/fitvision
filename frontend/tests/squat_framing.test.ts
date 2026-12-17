import { describe, expect, it } from "vitest";
import { FRAME_STALE_MS, SquatFrameGate, hasUsableSquatFrame } from "@/lib/squat_framing";
import { createInitialWorkoutSession, getActiveSegment, getPendingSegmentsToSave, workoutSessionReducer } from "@/lib/workout_session";

const points = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.9 }));

describe("squat framing and explicit start", () => {
  it("requires real in-frame head, hips, knees, ankles and at least one usable foot marker", () => {
    const pose = points();
    expect(hasUsableSquatFrame(pose, 0.3)).toBe(true);
    pose[0].y = -0.01;
    expect(hasUsableSquatFrame(pose, 0.3)).toBe(false);
    pose[0].y = 0.2;
    pose[27].visibility = 0.1;
    expect(hasUsableSquatFrame(pose, 0.3)).toBe(false);
    pose[27].visibility = 0.9;
    for (const i of [29, 30, 31, 32]) pose[i].y = 1.02;
    expect(hasUsableSquatFrame(pose, 0.3)).toBe(false);
  });

  it("cannot start from an interrupted or stale Ready frame", () => {
    const gate = new SquatFrameGate(true);
    for (const time of [0, 130, 260, 400]) gate.observe("upright", time);
    expect(gate.phase).toBe("ready");
    expect(gate.start(400 + FRAME_STALE_MS)).toBe(false);
    expect(gate.observe("invalid", 1051).phase).toBe("checking");
    expect(gate.start(1052)).toBe(false);
  });

  it("starts the stored segment clock only on explicit Start set and leaves no abandoned segment", () => {
    const preview = createInitialWorkoutSession({ initialExercise: "squat", deferStart: true, now: "2026-12-16T00:00:00.000Z" });
    expect(getActiveSegment(preview)?.startedAt).toBeNull();
    expect(getActiveSegment(workoutSessionReducer(preview, { type: "REPS_UPDATE", reps: 4 }))?.reps).toBe(0);
    const abandoned = workoutSessionReducer(preview, { type: "END", finalReps: 4 });
    expect(abandoned.segments).toHaveLength(0);
    expect(getPendingSegmentsToSave(abandoned)).toHaveLength(0);
    const started = { type: "START_ACTIVE_SEGMENT", segmentId: preview.activeSegmentId, now: "2026-12-16T00:01:00.000Z" } as const;
    const firstSet = workoutSessionReducer(preview, started);
    expect(getActiveSegment(firstSet)?.startedAt).toBe(started.now);
    expect(workoutSessionReducer(firstSet, { ...started, now: "2026-12-16T00:03:00.000Z" })).toBe(firstSet);
  });
});
