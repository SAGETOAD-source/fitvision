import React from "react";
import { Button } from "@/components/ui/Button";

export default function HeroSection() {
  return (
    <section
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-14 sm:pb-24 scroll-mt-28 md:scroll-mt-32"
      id="experience"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Athletic Campaign Messaging */}
        <div className="lg:col-span-6 flex flex-col space-y-6 sm:space-y-7">
          {/* Status Pill Badge */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/40 w-fit max-w-full">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse shrink-0"
            />
            <span className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-white font-mono">
              CAMERA GUIDED WORKOUTS
            </span>
          </div>

          {/* Approved Headline Hierarchy */}
          <div>
            <h1 className="flex flex-col tracking-tight text-white">
              <span className="font-display text-3xl sm:text-5xl xl:text-[56px] leading-[1.04] font-black uppercase tracking-tight text-white">
                YOUR BODY.
              </span>
              <span className="font-display text-3xl sm:text-5xl xl:text-[56px] leading-[1.04] font-black uppercase tracking-tight text-white mt-1">
                YOUR DATA.
              </span>
              <span className="font-serif italic text-3xl sm:text-5xl xl:text-[54px] leading-[1.12] text-white/90 font-normal mt-2 uppercase tracking-tight">
                YOUR EVOLUTION.
              </span>
            </h1>
            <div aria-hidden="true" className="w-16 h-1 bg-brand mt-5" />
          </div>

          {/* Subhead */}
          <p className="text-base sm:text-lg text-text-muted leading-relaxed max-w-xl font-sans">
            Focus on your form. FitVision counts your reps and gives you tips as you move.
          </p>

          {/* Dual CTAs using shared signature Button */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button variant="primary" size="md" href="/routines">
              START TRAINING
            </Button>
            <Button variant="secondary" size="md" href="#workflow">
              HOW IT WORKS
            </Button>
          </div>

          {/* Telemetry Chips (inline SVGs, zero emojis) */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
            <div className="px-3.5 py-1.5 rounded-full bg-surface-elevated border border-border-subtle inline-flex items-center gap-2">
              <svg
                className="w-3.5 h-3.5 text-accent shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              <span className="text-xs text-white font-medium">Live rep count</span>
            </div>
            <div className="px-3.5 py-1.5 rounded-full bg-surface-elevated border border-border-subtle inline-flex items-center gap-2">
              <svg
                className="w-3.5 h-3.5 text-accent shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <span className="text-xs text-white font-medium">Form feedback</span>
            </div>
            <div className="px-3.5 py-1.5 rounded-full bg-surface-elevated border border-border-subtle inline-flex items-center gap-2">
              <svg
                className="w-3.5 h-3.5 text-accent shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span className="text-xs text-white font-medium">Six exercises</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 min-w-0">
          <figure className="overflow-hidden rounded-3xl border border-white/15 bg-surface">
            <figcaption className="px-5 sm:px-8 py-5 flex justify-between items-center gap-3 text-sm">
              <span className="font-mono text-accent">Workout preview</span>
              <span>Set 2 of 3</span>
            </figcaption>
            <div className="relative overflow-hidden bg-gradient-to-br from-brand via-brand to-black p-6 sm:p-9">
              <div aria-hidden="true" className="absolute -right-8 inset-y-0 -skew-x-[24deg] flex gap-4">
                {[1, 2, 3].map(n => <span key={n} className="w-7 sm:w-12 bg-white/10" />)}
              </div>
              <div className="relative">
                <h2 className="font-display text-2xl sm:text-3xl font-black uppercase">Squats</h2>
                <p className="flex items-baseline gap-3 my-5">
                  <strong className="font-display text-8xl sm:text-9xl tracking-tighter">12</strong>
                  <span className="font-mono text-xl">/ 15 reps</span>
                </p>
                <div aria-hidden="true" className="flex gap-1.5">
                  {Array.from({ length: 15 }, (_, i) => (
                    <span key={i} className={`h-4 flex-1 -skew-x-12 ${i < 12 ? "bg-white" : "bg-white/20"}`} />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 p-5 sm:p-8">
              <span className="font-bold">Good depth!</span>
              <a href="#motion-lab" className="underline underline-offset-4 hover:text-accent focus-visible:ring-2">See the squat demo</a>
            </div>
          </figure>
        </div>
      </div>

      {/* Subtle Scroll Storytelling Cue (Desktop) */}
      <div className="hidden lg:flex justify-center mt-12">
        <a
          href="#privacy"
          className="inline-flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.18em] text-text-muted/80 hover:text-white transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span>Scroll to explore</span>
          <svg
            className="w-3.5 h-3.5 text-accent fv-scroll-cue"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 3v10M3.5 8.5L8 13l4.5-4.5" />
          </svg>
        </a>
      </div>
    </section>
  );
}
