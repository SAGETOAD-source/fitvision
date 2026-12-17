"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button, Card, LoadingSpinner, SectionLabel } from "@/components/ui";
import {
  BODY_GOALS,
  type BodyGoal,
  type FocusArea,
  type RoutineResponse,
} from "@/lib/auth_contracts";
import {
  isValidExerciseKey,
  type ValidExerciseKey,
} from "@/lib/workout_reducer";
import exercisesSnapshot from "../../../public/exercises_snapshot.json";

type FocusOptionValue = FocusArea | null;

interface SnapshotExerciseEntry {
  display_name: string;
}

const SNAPSHOT_EXERCISES = exercisesSnapshot.exercises as Record<
  ValidExerciseKey,
  SnapshotExerciseEntry
>;

const GOAL_LABELS: Record<BodyGoal, string> = {
  slim: "Slim",
  muscular: "Muscular",
  bulk: "Bulk",
};

const FOCUS_TABS: ReadonlyArray<{ value: FocusOptionValue; label: string }> = [
  { value: null, label: "Balanced" },
  { value: "legs", label: "Legs" },
  { value: "upper_body", label: "Upper Body" },
  { value: "core", label: "Core" },
];

const CUES: Record<ValidExerciseKey, string> = {
  squat: "Keep your heels down as you sit back.",
  pushup: "Lower your chest and hips together.",
  situp: "Keep your feet planted as you sit up.",
  jumpingjack: "Raise your arms as you jump your feet apart.",
  pullup: "Pull up smoothly and lower with control.",
  latpulldown: "Draw your elbows down toward your sides.",
};

/**
 * Public Recommendation Hub (/routines):
 * - Open to guests and signed-in users (GET /v1/routines is public).
 * - Guests browse all goal x focus recommendations and start immediately.
 * - Signed-in users get their saved profile pre-loaded and can save updates.
 */
export function RoutinesView() {
  const router = useRouter();
  const {
    user,
    profile,
    isLoading: authLoading,
    updateProfile,
  } = useAuth();

  const [goalDraft, setSelectedGoal] = useState<BodyGoal>();
  const [focusDraft, setSelectedFocus] = useState<FocusOptionValue>();
  const selectedGoal = goalDraft ?? profile?.body_goal ?? "muscular";
  // null is an explicit "Balanced" selection, distinct from an untouched field.
  const selectedFocus = focusDraft === undefined ? profile?.focus_area ?? null : focusDraft;

  const [attempt, setAttempt] = useState(0);
  const requestKey = JSON.stringify([selectedGoal, selectedFocus, attempt]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const routineLoading = loadedKey !== requestKey;
  const [routine, setRoutine] = useState<RoutineResponse | null>(null);
  const [routineError, setRoutineError] = useState<string | null>(null);

  const [savingDefault, setSavingDefault] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    const { signal } = controller;
    const params = new URLSearchParams({ goal: selectedGoal });
    if (selectedFocus) {
      params.set("focus", selectedFocus);
    }
    void fetch(`/api/routines?${params.toString()}`, { cache: "no-store", signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);

        if (signal.aborted) return;
        if (!res.ok) {
          setRoutine(null);
          setRoutineError(
            data?.detail || "Unable to load routine recommendations right now."
          );
          return;
        }

        setRoutineError(null);
        setRoutine((data?.routine as RoutineResponse | undefined) ?? null);
      })
      .catch(() => {
        if (signal.aborted) return;
        setRoutine(null);
        setRoutineError("Unable to reach the FitVision server. Please retry.");
      })
      .finally(() => {
        if (!signal.aborted) setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [authLoading, selectedGoal, selectedFocus, requestKey]);

  const isAuthenticated = Boolean(user);

  const hasUnsavedPreferenceChange =
    isAuthenticated &&
    profile !== null &&
    (profile.body_goal !== selectedGoal ||
      profile.focus_area !== selectedFocus);

  const handleSaveAsDefault = async () => {
    setSavingDefault(true);
    setSaveMessage(null);
    try {
      const res = await updateProfile({
        body_goal: selectedGoal,
        focus_area: selectedFocus,
      });
      if (res.success) {
        setSaveMessage("Saved to your profile.");
      } else if (res.status === 401) {
        router.replace("/login?next=%2Froutines");
      } else {
        setSaveMessage(res.error || "Could not save profile.");
      }
    } finally {
      setSavingDefault(false);
    }
  };

  if (authLoading) {
    return (
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-24 flex justify-center">
        <LoadingSpinner label="Loading workout recommendations..." showLabel />
      </section>
    );
  }

  const activeFocusLabel =
    FOCUS_TABS.find((t) => t.value === selectedFocus)?.label ?? "Balanced";

  return (
    <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      {/* Top Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3">
          <SectionLabel>
            {isAuthenticated ? "Personalized Plan" : "Workout Recommendations"}
          </SectionLabel>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-white">
              Recommended Routine
            </h1>
            <div aria-hidden="true" className="w-14 h-1 bg-brand mt-4" />
          </div>
          <p className="text-sm sm:text-base text-text-muted font-sans max-w-2xl leading-relaxed">
            Pick your training goal and focus area to view recommended sets and repetitions across FitVision&apos;s 6 tracked exercises, then start right away.
          </p>
        </div>

        {isAuthenticated && (
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="ghost" size="sm" href="/dashboard">
              Dashboard
            </Button>
            <Button variant="ghost" size="sm" href="/onboarding">
              Edit in Wizard
            </Button>
          </div>
        )}
      </div>

      {/* Guest Banner (non-blocking — full routine browsing & live workout available immediately) */}
      {!isAuthenticated && (
        <Card
          variant="elevated"
          padding="md"
          data-testid="routines-guest-banner"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-border-subtle"
        >
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-accent">
              Open Preview Mode
            </div>
            <p className="text-xs sm:text-sm text-text-muted font-sans leading-relaxed">
              Start any exercise or full routine right now without an account. Sign in to save your default goal and log completed reps.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button variant="secondary" size="sm" href="/login?next=%2Froutines">
              Log In
            </Button>
            <Button variant="ghost" size="sm" href="/signup">
              Sign Up
            </Button>
          </div>
        </Card>
      )}

      {/* Signed-in prompt if onboarding not completed yet */}
      {isAuthenticated && profile && !profile.onboarding_completed && (
        <Card
          variant="elevated"
          padding="md"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-brand"
        >
          <p className="text-xs sm:text-sm text-text-muted font-sans">
            You haven&apos;t saved a default goal yet. Complete the 2-step onboarding wizard or adjust your plan below.
          </p>
          <Button variant="secondary" size="sm" href="/onboarding">
            Complete Setup
          </Button>
        </Card>
      )}

      {/* Goal & Focus Controls */}
      <Card variant="default" padding="md" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Body Goal Selector */}
          <div className="space-y-3">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-widest text-accent">
              Body Goal
            </span>
            <div
              role="group"
              aria-label="Select body goal"
              className="flex flex-wrap gap-2.5"
            >
              {BODY_GOALS.map((goal) => {
                const active = selectedGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={active}
                    data-testid={`routine-goal-${goal}`}
                    onClick={() => {
                      setSelectedGoal(goal);
                      setSaveMessage(null);
                    }}
                    className={`fv-btn-interactive px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
                      active
                        ? "bg-brand border-accent text-white"
                        : "bg-surface-elevated border-border-subtle text-text-muted hover:text-white hover:border-white/40"
                    }`}
                  >
                    {GOAL_LABELS[goal]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focus Area Selector */}
          <div className="space-y-3">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-widest text-accent">
              Focus Area
            </span>
            <div
              role="group"
              aria-label="Select focus area"
              className="flex flex-wrap gap-2.5"
            >
              {FOCUS_TABS.map((tab) => {
                const active = selectedFocus === tab.value;
                const testKey = tab.value ?? "balanced";
                return (
                  <button
                    key={testKey}
                    type="button"
                    aria-pressed={active}
                    data-testid={`routine-focus-${testKey}`}
                    onClick={() => {
                      setSelectedFocus(tab.value);
                      setSaveMessage(null);
                    }}
                    className={`fv-btn-interactive px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
                      active
                        ? "bg-brand border-accent text-white"
                        : "bg-surface-elevated border-border-subtle text-text-muted hover:text-white hover:border-white/40"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {(hasUnsavedPreferenceChange || saveMessage) && (
          <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-4">
            <span className="font-mono text-xs text-text-muted">
              {saveMessage
                ? saveMessage
                : `Previewing ${GOAL_LABELS[selectedGoal]} / ${activeFocusLabel}.`}
            </span>
            {hasUnsavedPreferenceChange && (
              <Button
                variant="secondary"
                size="sm"
                loading={savingDefault}
                loadingText="Saving"
                onClick={handleSaveAsDefault}
              >
                Save As Default
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Active Routine Mode Launcher */}
      <Card
        variant="elevated"
        padding="md"
        data-testid="routine-mode-slot"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-brand"
      >
        <div className="space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-accent">
            Train in order
          </div>
          <p className="text-xs sm:text-sm text-text-muted font-sans leading-relaxed">
            Follow your plan one exercise at a time. Sign in to save each exercise as you finish.
          </p>
        </div>
        <div className="shrink-0">
          <Button
            variant="primary"
            size="md"
            href={`/workout?routine=1&goal=${selectedGoal}${
              selectedFocus ? `&focus=${selectedFocus}` : ""
            }`}
          >
            START FULL ROUTINE
          </Button>
        </div>
      </Card>

      {/* Routine Exercise Cards */}
      {routineLoading ? (
        <div className="py-16 flex justify-center">
          <LoadingSpinner label="Fetching routine..." showLabel />
        </div>
      ) : routineError ? (
        <Card variant="default" padding="lg" className="space-y-4">
          <p role="alert" className="text-sm text-white font-sans">
            {routineError}
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </Button>
        </Card>
      ) : routine ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
            <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
              {GOAL_LABELS[routine.goal]} · {activeFocusLabel} Plan
            </h2>
            <span className="px-3 py-1 rounded-full bg-surface-elevated border border-border-subtle font-mono text-xs font-bold uppercase tracking-wider text-accent">
              {routine.exercises.length} {routine.exercises.length === 1 ? "Exercise" : "Exercises"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {routine.exercises.map((item, idx) => {
              const snapshotEntry = isValidExerciseKey(item.exercise)
                ? SNAPSHOT_EXERCISES[item.exercise]
                : undefined;
              const displayName = snapshotEntry?.display_name ?? item.exercise;
              const cue = isValidExerciseKey(item.exercise) ? CUES[item.exercise] : null;

              return (
                <Card
                  key={`${item.exercise}-${idx}`}
                  variant="interactive"
                  padding="md"
                  data-testid={`routine-card-${item.exercise}`}
                  className="flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-accent">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {cue && (
                        <span className="px-2.5 py-1 rounded-full bg-surface border border-border-subtle font-mono text-[10px] uppercase tracking-wider text-text-muted">
                          {item.exercise === "pullup" ? "Pull-up bar" : item.exercise === "latpulldown" ? "Cable machine" : "No equipment"}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
                        {displayName}
                      </h3>
                      {cue && (
                        <p className="text-base text-text-muted mt-2">
                          {cue}
                        </p>
                      )}
                    </div>

                    {/* Prescribed Volume (Sets x Reps) */}
                    <div className="flex items-center gap-4 rounded-2xl bg-surface border border-border-subtle px-4 py-3">
                      <span className="font-display text-2xl font-black text-white" aria-hidden="true">
                        {item.sets} <span className="text-accent">x</span> {item.reps}
                      </span>
                      <span className="text-sm text-text-muted">
                        <span aria-hidden="true">Sets × reps</span>
                        <span className="sr-only">{item.sets} sets of {item.reps} reps</span>
                      </span>
                    </div>

                  </div>

                  <div>
                    <Button
                      variant="primary"
                      size="sm"
                      href={`/workout?exercise=${item.exercise}`}
                    >
                      START
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default RoutinesView;
