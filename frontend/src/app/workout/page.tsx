"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import WorkoutScreen from "@/components/WorkoutScreen";
import { usePageTransition } from "@/components/layout/PageTransition";
import { Button, Card, LoadingSpinner, SectionLabel } from "@/components/ui";
import {
  isBodyGoal,
  isFocusArea,
  type BodyGoal,
  type FocusArea,
  type RoutineResponse,
} from "@/lib/auth_contracts";
import { coachWorkoutFromOverview, parseAssignedPlanId, type AssignedWorkout } from "@/lib/coach_workout";
import { getExerciseDisplayName } from "@/components/workout/ExercisePicker";
import { type RoutineQueueItem } from "@/lib/workout_session";

function WorkoutContent() {
  const searchParams = useSearchParams();
  const { transitionPush } = usePageTransition();

  const exerciseParam = searchParams.get("exercise") || "squat";
  const guidedSquat = exerciseParam === "squat" && searchParams.get("setup") === "1";
  const [cameraRequested, setCameraRequested] = useState(false);
  const coachParam = searchParams.get("coachPlan");
  const coachPlanId = parseAssignedPlanId(coachParam);
  const [coachConsent, setCoachConsent] = useState<number | null>(null);
  const [coachAttempt, setCoachAttempt] = useState(0);
  const [assigned, setAssigned] = useState<{ id: number; plan: AssignedWorkout | null; denied: boolean } | null>(null);
  useEffect(() => {
    if (coachPlanId === null) return;
    const controller = new AbortController();
    void fetch("/api/community/me", { cache: "no-store", signal: controller.signal }).then(async (response) => {
      const data: unknown = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      setAssigned({ id: coachPlanId, plan: response.ok ? coachWorkoutFromOverview(data, coachPlanId) : null, denied: response.status === 401 });
    }).catch(() => {
      if (!controller.signal.aborted) setAssigned({ id: coachPlanId, plan: null, denied: false });
    });
    return () => controller.abort();
  }, [coachPlanId, coachAttempt]);
  const isRoutineMode = searchParams.get("routine") === "1";
  const rawGoal = searchParams.get("goal");
  const rawFocus = searchParams.get("focus");

  const validGoal: BodyGoal | null = isBodyGoal(rawGoal) ? rawGoal : null;
  const validFocus: FocusArea | null = isFocusArea(rawFocus) ? rawFocus : null;

  const [routineQueue, setRoutineQueue] = useState<RoutineQueueItem[] | null>(
    null
  );
  const [attempt, setAttempt] = useState(0);
  const requestKey = JSON.stringify([validGoal, validFocus, attempt]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadError, setRoutineError] = useState<string | null>(null);
  const routineLoading = validGoal && loadedKey !== requestKey;
  const routineError = validGoal ? loadError : "Missing or invalid routine goal parameter.";

  useEffect(() => {
    if (!isRoutineMode || !validGoal) return;
    const controller = new AbortController();
    const { signal } = controller;
    const params = new URLSearchParams({ goal: validGoal });
    if (validFocus) {
      params.set("focus", validFocus);
    }
    void fetch(`/api/routines?${params.toString()}`, { cache: "no-store", signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (signal.aborted) return;
        if (!res.ok || !data?.routine) {
          setRoutineError(
            data?.detail || "Unable to load your routine. Please retry."
          );
          return;
        }

        const routine = data.routine as RoutineResponse;
        const queue: RoutineQueueItem[] = routine.exercises.map((item) => ({
          exercise: item.exercise,
          targetSets: item.sets,
          targetReps: item.reps,
        }));
        setRoutineError(null);
        setRoutineQueue(queue);
      })
      .catch(() => {
        if (!signal.aborted) setRoutineError("Unable to reach the FitVision server. Please retry.");
      })
      .finally(() => {
        if (!signal.aborted) setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [isRoutineMode, validGoal, validFocus, requestKey]);

  if (coachParam !== null) {
    if (coachPlanId !== null && assigned?.id !== coachPlanId) return (
      <main id="main-content" tabIndex={-1} className="min-h-[100dvh] grid place-items-center p-6">
        <LoadingSpinner label="Loading coach plan…" showLabel />
      </main>
    );
    if (coachPlanId === null || !assigned?.plan) return (
      <main id="main-content" tabIndex={-1} className="min-h-[100dvh] grid place-items-center p-6">
        <Card variant="default" padding="lg" className="max-w-xl w-full space-y-4">
          <SectionLabel>Coach plans</SectionLabel>
          <h1 className="text-2xl font-bold">Can’t open this workout</h1>
          <p role="alert" className="text-text-muted">Only the trainee assigned an available plan can start it.</p>
          <div className="flex flex-wrap gap-3">
            {assigned?.denied && <Button href="/login?next=%2Fcoach">Sign in</Button>}
            {!assigned?.denied && coachPlanId !== null && <Button onClick={() => { setAssigned(null); setCoachAttempt(n => n + 1); }}>Retry</Button>}
            <Button href="/coach" variant="secondary">Back to Coach</Button>
          </div>
        </Card>
      </main>
    );
    const { plan } = assigned;
    const first = plan.queue.find((item) => item.exercise === searchParams.get("exercise"))?.exercise ?? plan.queue[0].exercise;
    if (coachConsent !== coachPlanId) return (
      <main id="main-content" tabIndex={-1} className="min-h-[100dvh] grid place-items-center p-6">
        <Card variant="default" padding="lg" className="max-w-xl w-full space-y-5">
          <SectionLabel>Your coach’s plan</SectionLabel>
          <h1 className="text-3xl font-bold">{plan.title}</h1>
          <ul className="divide-y divide-border-subtle" aria-label="Assigned exercises">
            {plan.queue.map((item) => <li key={item.exercise} className="flex flex-wrap justify-between gap-2 py-2"><span>{getExerciseDisplayName(item.exercise)}</span><span className="text-text-muted">{item.targetSets} sets × {item.targetReps} reps</span></li>)}
          </ul>
          <p className="text-sm text-text-muted">Your camera stays off until you start. Your coach only sees the check-ins you choose to share, never your video.</p>
          <div className="flex flex-wrap gap-3"><Button onClick={() => setCoachConsent(coachPlanId)}>Start camera</Button><Button href="/coach" variant="secondary">Back to Coach</Button></div>
        </Card>
      </main>
    );
    return <WorkoutScreen key={`coach-${coachPlanId}`} mode="routine" exerciseKey={first}
      guidedSetup={first === "squat"} routineQueue={plan.queue} coachPlanId={coachPlanId}
      onBack={() => { void transitionPush("/coach"); }} />;
  }

  if (isRoutineMode) {
    if (routineLoading) {
      return (
        <main id="main-content" tabIndex={-1} className="h-[100dvh] w-screen bg-bg-base text-white flex items-center justify-center p-6">
          <LoadingSpinner
            size="lg"
            label="Loading routine exercises..."
            showLabel
          />
        </main>
      );
    }

    if (routineError || !routineQueue || routineQueue.length === 0) {
      return (
        <main id="main-content" tabIndex={-1} className="min-h-[100dvh] w-full bg-bg-base text-white flex items-center justify-center p-6">
          <Card variant="default" padding="lg" className="max-w-md w-full space-y-5">
            <SectionLabel>Routine Mode</SectionLabel>
            <h1 className="font-display text-2xl font-black uppercase tracking-tight text-white">
              Unable to Load Routine
            </h1>
            <p role="alert" className="text-sm text-text-muted font-sans">
              {routineError || "No exercises were returned for this routine."}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" size="md" onClick={() => setAttempt((n) => n + 1)}>
                Retry
              </Button>
              <Button
                variant="secondary"
                size="md"
                href="/workout?exercise=squat"
              >
                Free Workout
              </Button>
            </div>
          </Card>
        </main>
      );
    }

    return (
      <WorkoutScreen
        mode="routine"
        exerciseKey={searchParams.get("exercise") || routineQueue[0].exercise}
        routineQueue={routineQueue}
        routineGoal={validGoal}
        routineFocus={validFocus}
        onBack={() => {
          void transitionPush("/routines");
        }}
      />
    );
  }

  if (guidedSquat && !cameraRequested) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-[100dvh] bg-bg-base text-white grid place-items-center p-4 sm:p-8">
        <Card variant="default" padding="lg" className="w-full max-w-xl space-y-5">
          <SectionLabel>FitVision / First rep</SectionLabel>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight">Set up for one squat.</h1>
          <ol className="space-y-2 list-decimal list-inside text-sm sm:text-base text-text-muted">
            <li>Set your phone or laptop beside you, facing your side.</li>
            <li>Step back until your head and feet fit in the frame.</li>
            <li>Start when you’re ready. Move at your own pace.</li>
          </ol>
          <p className="text-sm text-text-muted">No account needed. The camera stays off until you start, and your video stays on this device.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button variant="primary" size="md" onClick={() => setCameraRequested(true)}>Start camera</Button>
            <Button variant="secondary" size="md" href="/">Back to FitVision</Button>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <WorkoutScreen
      mode="free"
      exerciseKey={exerciseParam}
      guidedSetup={guidedSquat}
      onBack={() => {
        void transitionPush("/");
      }}
    />
  );
}

export default function WorkoutPage() {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1} className="h-[100dvh] w-screen bg-bg-base text-white flex items-center justify-center">
          <LoadingSpinner size="lg" label="Loading live workout..." />
        </main>
      }
    >
      <WorkoutContent />
    </Suspense>
  );
}
