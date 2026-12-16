"use client";

import { useEffect, useReducer, useRef, useCallback } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { POSE_MODEL_PATH, VISION_RUNTIME_PATH } from "@/lib/vision_assets";
import { ExerciseConfig, ModelData, NormalizedLandmark } from "@/lib/types";
import { RepCounter } from "@/lib/rep_counter";
import { predict } from "@/lib/classifier";
import {
  extractSignals,
  buildFeatureVector,
  POSE_LANDMARKS,
} from "@/lib/pose_utils";
import {
  workoutReducer,
  initialWorkoutState,
  WorkoutState,
  isValidExerciseKey,
} from "@/lib/workout_reducer";

export interface MediaStreamTrackLike {
  stop: () => void;
}

export interface MediaStreamLike {
  getTracks: () => MediaStreamTrackLike[];
}

export interface WakeLockSentinelLike {
  release: () => Promise<void> | void;
}

export interface PoseLandmarkerLike {
  close: () => void;
  detectForVideo: (video: HTMLVideoElement, timestamp: number) => { landmarks: NormalizedLandmark[][] };
}

export interface RunToken {
  cancelled: boolean;
  cancel: () => void;
}

export function createRunToken(): RunToken {
  const token: RunToken = { cancelled: false, cancel: () => { token.cancelled = true; } };
  return token;
}

export class CancellationError extends Error {
  constructor(message?: string) {
    super(message || "Run cancelled");
    this.name = "CancellationError";
  }
}

export function checkCancelled(token: RunToken): void {
  if (token.cancelled) {
    throw new CancellationError("Run cancelled");
  }
}

export function isCancellationError(err: unknown): boolean {
  return (
    err instanceof CancellationError ||
    (err instanceof DOMException && err.name === "AbortError")
  );
}

export async function runGuardedStep<T>(
  token: RunToken,
  step: () => Promise<T>
): Promise<{ cancelled: boolean; value?: T }> {
  try {
    checkCancelled(token);
    const value = await step();
    checkCancelled(token);
    return { cancelled: false, value };
  } catch (err) {
    if (isCancellationError(err)) {
      return { cancelled: true };
    }
    throw err;
  }
}

export type CameraPermissionState = "granted" | "prompt" | "denied" | "unsupported";

export async function getCameraPermissionState(): Promise<CameraPermissionState> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return "unsupported";
  }
  try {
    const status = await navigator.permissions.query({ name: "camera" as PermissionName });
    return status.state;
  } catch {
    return "unsupported";
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  timeoutMessage: string
): Promise<{ value: T; timedOut: boolean; abandonedPromise: Promise<T> | null }> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const racePromise = Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new TimeoutError(timeoutMessage)), ms);
    })
  ]);

  try {
    const value = await racePromise;
    if (timeoutId) clearTimeout(timeoutId);
    return { value, timedOut: false, abandonedPromise: null };
  } catch (err) {
    if (err instanceof TimeoutError) {
      return { value: null as unknown as T, timedOut: true, abandonedPromise: promise };
    }
    if (timeoutId) clearTimeout(timeoutId);
    throw err;
  }
}

export class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimeoutError";
  }
}

export function isTimeoutError(err: unknown): boolean {
  return err instanceof TimeoutError;
}

export function cleanupWorkoutEngine(
  stream: MediaStreamLike | null,
  animFrameId: number | null,
  wakeLock: WakeLockSentinelLike | null,
  cancelAnimFrameFn: (id: number) => void = (id) => {
    if (typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(id);
    }
  },
  video?: HTMLVideoElement | null,
  landmarker?: PoseLandmarkerLike | null
): void {
  if (animFrameId !== null && typeof cancelAnimFrameFn === "function") {
    cancelAnimFrameFn(animFrameId);
  }

  if (stream) {
    try {
      const tracks = stream.getTracks();
      if (Array.isArray(tracks)) {
        tracks.forEach((track) => {
          if (track && typeof track.stop === "function") {
            track.stop();
          }
        });
      }
    } catch (e) {
      console.warn("Error stopping stream tracks:", e);
    }
  }

  if (wakeLock && typeof wakeLock.release === "function") {
    try {
      wakeLock.release();
    } catch {
      // Ignored if wake lock was already released
    }
  }

  if (landmarker && typeof landmarker.close === "function") {
    try {
      landmarker.close();
    } catch {
      // Ignored
    }
  }

  if (video) {
    try {
      video.srcObject = null;
      if (typeof video.pause === "function") {
        video.pause();
      }
    } catch {
      // Ignored
    }
  }
}

export interface UseWorkoutEngineProps {
  exerciseKey: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onStop?: (stats: { reps: number; exercise: string }) => void;
}

export function useWorkoutEngine({
  exerciseKey,
  videoRef,
  canvasRef,
  onStop,
}: UseWorkoutEngineProps) {
  const safeExercise = isValidExerciseKey(exerciseKey) ? exerciseKey : "squat";
  const [state, dispatch] = useReducer(
    workoutReducer,
    initialWorkoutState(safeExercise)
  );

  const repCounterRef = useRef<RepCounter | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const tokenRef = useRef<RunToken | null>(null);
  const unwatchCamera = useRef<(() => void) | null>(null);
  const pendingCamera = useRef<Promise<MediaStream> | null>(null);

  const releaseRun = useCallback((video: HTMLVideoElement | null) => {
    tokenRef.current?.cancel();
    tokenRef.current = null;
    unwatchCamera.current?.();
    unwatchCamera.current = null;
    cleanupWorkoutEngine(
      streamRef.current,
      animFrameIdRef.current,
      wakeLockRef.current,
      undefined,
      video,
      landmarkerRef.current
    );
    animFrameIdRef.current = null;
    streamRef.current = null;
    wakeLockRef.current = null;
    landmarkerRef.current = null;
  }, []);

  const requestWakeLock = useCallback(async (token: RunToken) => {
    if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
      try {
        const sentinel = await (navigator as any).wakeLock.request("screen");
        if (token.cancelled) {
          try {
            await sentinel?.release?.();
          } catch {
            // Ignored
          }
          return;
        }
        wakeLockRef.current = sentinel;
      } catch (err) {
        console.warn("Wake lock request failed or unsupported:", err);
      }
    }
  }, []);

  const initializeEngine = useCallback(async (completedReps = 0) => {
    const token = createRunToken();
    tokenRef.current = token;
    const videoEl = videoRef.current;
    const disconnect = () => {
      if (token.cancelled) return;
      releaseRun(videoEl);
      dispatch({
        type: "CAMERA_DISCONNECTED",
        message: "Check your camera, then reconnect to continue this set.",
      });
    };

    dispatch({ type: "INIT_START", exerciseKey: safeExercise, completedReps });

    try {
      let cfg: ExerciseConfig;
      const configResult = await runGuardedStep(token, async () => {
        const snapResp = await fetch("/exercises_snapshot.json");
        if (!snapResp.ok) throw new Error(`HTTP ${snapResp.status}`);
        const data = await snapResp.json();
        return data?.exercises?.[safeExercise];
      });

      if (configResult.cancelled) return;
      cfg = configResult.value!;

      if (!cfg) {
        throw new Error(`Exercise '${safeExercise}' configuration not found.`);
      }

      // Keep completed reps, but never join a partial movement across a camera gap.
      repCounterRef.current = new RepCounter(safeExercise, cfg);
      repCounterRef.current.repCount = completedReps;

      const modelResult = await runGuardedStep(token, async () => {
        const modelResp = await fetch(`/models/${safeExercise}.json`);
        if (!modelResp.ok) {
          throw new Error(`Failed to load model /models/${safeExercise}.json`);
        }
        return modelResp.json();
      });

      if (modelResult.cancelled) return;
      const modelData: ModelData = modelResult.value!;

      dispatch({ type: "CONFIG_LOADED", config: cfg, model: modelData });

      // G1: Await FilesetResolver and PoseLandmarker directly.
      // If token is cancelled, close marker immediately and return.
      const vision = await FilesetResolver.forVisionTasks(VISION_RUNTIME_PATH);
      if (token.cancelled) return;

      const marker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_PATH,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });

      if (token.cancelled) {
        marker.close();
        return;
      }
      landmarkerRef.current = marker;

      // F5: getUserMedia is started only after permission check so cancelled run does not leak
      const permissionState = await getCameraPermissionState();
      // F2: check cancellation after every await (Req 2)
      if (token.cancelled) return;
      const shouldTimeout = permissionState === "granted";

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: "user",
          width: { ideal: 720 },
          height: { ideal: 1280 },
        },
        audio: false,
      };
      const request = navigator.mediaDevices.getUserMedia(constraints);
      pendingCamera.current = request;
      let cameraStream: MediaStream;
      try {
        if (shouldTimeout) {
          const result = await withTimeout(request, 10000, "Your camera did not respond.");
          if (result.timedOut || !result.value) {
            request.then((late) => late.getTracks().forEach((t) => t.stop())).catch(() => {});
            throw new TimeoutError("Your camera did not respond. Check the connection and try again.");
          }
          cameraStream = result.value;
        } else {
          cameraStream = await request;
        }
      } finally {
        if (pendingCamera.current === request) pendingCamera.current = null;
      }

      if (token.cancelled) {
        cameraStream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = cameraStream;
      const track = cameraStream.getVideoTracks()[0];
      if (!track || track.readyState === "ended") {
        disconnect();
        return;
      }
      track.addEventListener("ended", disconnect);
      unwatchCamera.current = () => track.removeEventListener("ended", disconnect);

      if (!videoEl) throw new Error("The workout video is unavailable. Please retry.");
      videoEl.srcObject = cameraStream;
      await videoEl.play();
      if (token.cancelled) return;
      await requestWakeLock(token);
      if (token.cancelled) return;

      // A stopped track can retain a playable last frame without firing an ended event.
      const isEnded = () => track.readyState === "ended";
      if (isEnded()) {
        disconnect();
        return;
      }

      dispatch({ type: "CAMERA_READY" });

      let lastFrameTime = -1;
      const runLoop = () => {
        if (token.cancelled) return;
        if (isEnded()) {
          disconnect();
          return;
        }
        const video = videoEl;
        const canvas = canvasRef.current;

        if (
          canvas && video.readyState >= 2 && !track.muted &&
          video.currentTime !== lastFrameTime && landmarkerRef.current
        ) {
          lastFrameTime = video.currentTime;
          const timestamp = performance.now();
          let results;
          try {
            results = landmarkerRef.current.detectForVideo(video, timestamp);
          } catch {
            if (isEnded()) {
              disconnect();
            } else {
              releaseRun(videoEl);
              dispatch({ type: "ERROR", message: "Movement tracking stopped. Retry to continue this set." });
            }
            return;
          }

          if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
          if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (results.landmarks && results.landmarks.length > 0) {
            const lms = results.landmarks[0] as NormalizedLandmark[];
            const sigs = extractSignals(lms, cfg);

            if (sigs !== null) {
              if (ctx) drawPoseSkeleton(ctx, lms, canvas.width, canvas.height, true);

              const features = buildFeatureVector(sigs, cfg);
              const rawPred = predict(modelData, features);

              if (repCounterRef.current) {
                const updateRes = repCounterRef.current.update(rawPred, sigs);
                dispatch({
                  type: "FRAME_UPDATE",
                  bodyVisible: true,
                  confirmedState: (updateRes.confirmedState || rawPred).toUpperCase(),
                  repCount: updateRes.repCount,
                  // A counted rep is not necessarily an assessment of form.
                  feedback: updateRes.repCompleted ? updateRes.feedback : undefined,
                });
              }
            } else {
              if (ctx) drawPoseSkeleton(ctx, lms, canvas.width, canvas.height, false);
              dispatch({ type: "FRAME_UPDATE", bodyVisible: false });
            }
          } else {
            dispatch({ type: "FRAME_UPDATE", bodyVisible: false });
          }
        }

        animFrameIdRef.current = requestAnimationFrame(runLoop);
      };

      animFrameIdRef.current = requestAnimationFrame(runLoop);
    } catch (err: unknown) {
      if (token.cancelled) return;
      const failure = err instanceof DOMException || err instanceof Error ? err : null;
      const name = failure?.name;
      const message = failure?.message ?? "";
      if (name === "NotFoundError" || name === "NotReadableError" || name === "OverconstrainedError") {
        releaseRun(videoEl);
        dispatch({
          type: "CAMERA_DISCONNECTED",
          message: name === "NotReadableError"
            ? "Close other apps using the camera, then reconnect."
            : "No camera detected. Check the connection and reconnect. If it stays unavailable, finish this set before restarting your browser.",
        });
        return;
      }
      releaseRun(videoEl);
      if (name === "NotAllowedError" || name === "PermissionDeniedError" || message.includes("Permission denied")) {
        dispatch({ type: "PERMISSION_DENIED" });
      } else {
        dispatch({ type: "ERROR", message: message || "Unable to start the workout. Please retry." });
      }
    }
  }, [safeExercise, videoRef, canvasRef, requestWakeLock, releaseRun]);

  const retry = useCallback(() => {
    // A pending browser permission prompt cannot be cancelled by the page.
    if (pendingCamera.current) return false;
    const completed = repCounterRef.current?.repCount ?? state.repCount;
    releaseRun(videoRef.current);
    void initializeEngine(completed);
    return true;
  }, [initializeEngine, releaseRun, state.repCount, videoRef]);

  const stopWorkout = useCallback(() => {
    releaseRun(videoRef.current);
    dispatch({ type: "STOP" });
    onStop?.({ reps: state.repCount, exercise: safeExercise });
  }, [onStop, state.repCount, safeExercise, videoRef, releaseRun]);

  const resetReps = useCallback(() => {
    repCounterRef.current?.reset();
    dispatch({ type: "RESET_REPS" });
  }, []);

  useEffect(() => {
    const videoEl = videoRef.current;
    // A document cached by browser navigation can outlive its React tree's active view.
    const onPageHide = () => {
      if (!tokenRef.current) return;
      releaseRun(videoEl);
      dispatch({
        type: "CAMERA_DISCONNECTED",
        message: "Camera paused. Reconnect to continue this set.",
      });
    };
    window.addEventListener("pagehide", onPageHide);
    void initializeEngine();
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      releaseRun(videoEl);
    };
  }, [initializeEngine, releaseRun, videoRef]);

  return {
    state,
    stopWorkout,
    resetReps,
    retry,
  };
}

export function drawPoseSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  w: number,
  h: number,
  isValid: boolean
) {
  const connections = [
    [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE],
    [POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.LEFT_ANKLE],
    [POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE],
    [POSE_LANDMARKS.RIGHT_KNEE, POSE_LANDMARKS.RIGHT_ANKLE],
    [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.RIGHT_HIP],
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER],
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_ELBOW],
    [POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.LEFT_WRIST],
    [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_ELBOW],
    [POSE_LANDMARKS.RIGHT_ELBOW, POSE_LANDMARKS.RIGHT_WRIST],
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_HIP],
    [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_HIP],
  ];

  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);

  ctx.lineWidth = 5;
  ctx.strokeStyle = isValid ? "#10b981" : "#f59e0b";

  for (const [startIdx, endIdx] of connections) {
    const p1 = landmarks[startIdx];
    const p2 = landmarks[endIdx];
    if (
      p1 &&
      p2 &&
      (p1.visibility ?? 1) > 0.3 &&
      (p2.visibility ?? 1) > 0.3
    ) {
      ctx.beginPath();
      ctx.moveTo(p1.x * w, p1.y * h);
      ctx.lineTo(p2.x * w, p2.y * h);
      ctx.stroke();
    }
  }

  ctx.fillStyle = isValid ? "#38bdf8" : "#fbbf24";
  for (const lm of landmarks) {
    if ((lm.visibility ?? 1) > 0.3) {
      ctx.beginPath();
      ctx.arc(lm.x * w, lm.y * h, 6, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  ctx.restore();
}
