import React from "react";
import { Button } from "@/components/ui/Button";
import type { ValidExerciseKey } from "@/lib/workout_reducer";
import { SectionLabel } from "@/components/ui/SectionLabel";

const spans = ["lg:col-span-4 bg-gradient-to-r from-brand to-surface", "lg:col-span-2", "lg:col-span-2", "lg:col-span-4", "lg:col-span-3", "lg:col-span-3"];

const exercises: [ValidExerciseKey, string, string, string][] = [
  ["squat", "Squat", "Legs", "Sit your hips back and keep your heels down."],
  ["pushup", "Push-up", "Chest", "Keep your body in a straight line as you lower your chest."],
  ["situp", "Sit-up", "Core", "Lift your shoulders and lower yourself slowly."],
  ["pullup", "Pull-up", "Back", "Pull your chin above the bar without swinging."],
  ["jumpingjack", "Jumping Jack", "Full body", "Reach overhead as you jump and land softly."],
  ["latpulldown", "Lat Pulldown", "Back", "Draw your elbows down and keep your chest tall."],
];

function BiomechanicalPlate({
  variant,
}: {
  variant: "pullup-diagram" | "latpulldown-diagram";
}) {
  if (variant === "pullup-diagram") {
    return (
      <svg
        viewBox="0 0 480 200"
        className="w-full h-full object-contain"
        aria-hidden="true"
      >
        {/* Subtle studio grid */}
        <g className="text-white/5" stroke="currentColor" strokeWidth="1">
          <line x1="0" y1="40" x2="480" y2="40" />
          <line x1="0" y1="100" x2="480" y2="100" />
          <line x1="0" y1="160" x2="480" y2="160" />
          <line x1="160" y1="0" x2="160" y2="200" />
          <line x1="320" y1="0" x2="320" y2="200" />
        </g>

        {/* Overhead pull-up bar */}
        <line
          x1="210"
          y1="34"
          x2="430"
          y2="34"
          className="text-white/50"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Kinematic stick figure silhouette (chin-over-bar pull phase) */}
        <g
          className="text-white/80"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          {/* Head */}
          <circle cx="320" cy="48" r="12" className="fill-surface-elevated" />
          {/* Torso */}
          <line x1="320" y1="62" x2="320" y2="124" />
          {/* Shoulders */}
          <line x1="288" y1="74" x2="352" y2="74" />
          {/* Left arm (gripping bar) */}
          <polyline points="288,74 268,94 274,34" />
          {/* Right arm (gripping bar) */}
          <polyline points="352,74 372,94 366,34" />
          {/* Lower body */}
          <polyline points="320,124 308,164 314,188" />
          <polyline points="320,124 332,164 326,188" />
        </g>

        {/* Tracked elbow flexion arcs */}
        <path
          d="M 277 82 A 14 14 0 0 1 284 68"
          className="text-accent"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeDasharray="3 3"
        />
        <path
          d="M 363 82 A 14 14 0 0 0 356 68"
          className="text-accent"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeDasharray="3 3"
        />

        {/* Highlighted MediaPipe tracked joint nodes */}
        <g className="text-accent" fill="currentColor">
          <circle cx="288" cy="74" r="5" />
          <circle cx="352" cy="74" r="5" />
          <circle cx="268" cy="94" r="5.5" />
          <circle cx="372" cy="94" r="5.5" />
          <circle cx="274" cy="34" r="4" />
          <circle cx="366" cy="34" r="4" />
        </g>

        {/* Telemetry callout tag */}
        <text
          x="394"
          y="96"
          className="fill-accent font-mono text-[10px] font-bold uppercase"
        >
          ELBOW ARC
        </text>
        <text
          x="394"
          y="110"
          className="fill-text-muted font-mono text-[9px] uppercase"
        >
          COUNT ON DOWN
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 200"
      className="w-full h-full object-contain"
      aria-hidden="true"
    >
      {/* Subtle studio grid */}
      <g className="text-white/5" stroke="currentColor" strokeWidth="1">
        <line x1="0" y1="40" x2="420" y2="40" />
        <line x1="0" y1="100" x2="420" y2="100" />
        <line x1="0" y1="160" x2="420" y2="160" />
        <line x1="140" y1="0" x2="140" y2="200" />
        <line x1="280" y1="0" x2="280" y2="200" />
      </g>

      {/* Vertical torso stability reference axis (18° ceiling guard) */}
      <line
        x1="280"
        y1="30"
        x2="280"
        y2="164"
        className="text-accent/50"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Pulldown cable & handle bar */}
      <line
        x1="280"
        y1="10"
        x2="280"
        y2="68"
        className="text-white/35"
        stroke="currentColor"
        strokeWidth="2"
      />
      <line
        x1="224"
        y1="68"
        x2="336"
        y2="68"
        className="text-white/65"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Seated upright athlete biomechanics */}
      <g
        className="text-white/80"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <circle cx="280" cy="48" r="11" className="fill-surface-elevated" />
        <line x1="280" y1="60" x2="280" y2="128" />
        <line x1="252" y1="76" x2="308" y2="76" />
        <polyline points="252,76 232,102 232,68" />
        <polyline points="308,76 328,102 328,68" />
        {/* Bench */}
        <line x1="246" y1="138" x2="314" y2="138" className="text-white/35" />
        <polyline points="280,128 260,152 260,182" />
        <polyline points="280,128 300,152 300,182" />
      </g>

      {/* Tracked joints */}
      <g className="text-accent" fill="currentColor">
        <circle cx="280" cy="76" r="4.5" />
        <circle cx="280" cy="128" r="4.5" />
        <circle cx="232" cy="102" r="5.5" />
        <circle cx="328" cy="102" r="5.5" />
      </g>

      <text
        x="342"
        y="88"
        className="fill-accent font-mono text-[10px] font-bold uppercase"
      >
        TORSO GUARD
      </text>
      <text
        x="342"
        y="102"
        className="fill-text-muted font-mono text-[9px] uppercase"
      >
        LEAN &lt;= 18°
      </text>
    </svg>
  );
}

export default function ExercisesSection() {
  return (
    <section id="exercises" className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-32">
      <SectionLabel>Movement library</SectionLabel>
      <h2 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight mt-3 mb-10">Supported Exercises</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
        {exercises.map(([key, name, group, cue], i) => (
          <article key={key} className={`rounded-3xl border border-border-subtle bg-surface-elevated overflow-hidden flex items-center hover:border-accent transition-colors ${spans[i]}`}>
            <div className="flex-1 p-6 sm:p-8">
              <span className="font-mono text-sm text-accent">{group}</span>
              <h3 className="font-display text-2xl font-black uppercase tracking-tight my-3">{name}</h3>
              <p className="text-base leading-relaxed text-text-muted mb-6 max-w-sm">{cue}</p>
              <Button variant="secondary" size="sm" href={`/workout?exercise=${key}`}>Start {name}</Button>
            </div>
            {(key === "pullup" || key === "latpulldown") && (
              <div className="hidden xl:block w-2/5 h-52">
                <BiomechanicalPlate variant={key === "pullup" ? "pullup-diagram" : "latpulldown-diagram"} />
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
