"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const MANIFESTO_LINES = [
  "You focus on your form.",
  "We keep count of every rep.",
].map((line) => line.split(" "));

function Wave({ position }: { position: "top" | "bottom" }) {
  return (
    <svg
      aria-hidden="true"
      className={`absolute inset-x-0 h-10 sm:h-16 w-full ${position === "top" ? "top-0" : "bottom-0 rotate-180"}`}
      viewBox="0 0 1440 64"
      preserveAspectRatio="none"
    >
      <path fill="black" d="M0 0H1440V10C940 135 560 -58 0 53Z" />
    </svg>
  );
}

const TOTAL_WORDS = MANIFESTO_LINES.reduce((sum, line) => sum + line.length, 0);

// Highlight each word in reading order as the section enters the viewport.
export default function TaglineReveal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [litCount, setLitCount] = useState<number>(TOTAL_WORDS);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;

    const computeLitWords = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Start lighting words as section enters lower 85% of viewport; finish by 28% from top
      const start = vh * 0.88;
      const end = vh * 0.25;
      const raw = (start - rect.top) / Math.max(1, start - end);
      const progress = Math.max(0, Math.min(1, raw));
      const nextCount = Math.max(2, Math.round(progress * TOTAL_WORDS));
      setLitCount(nextCount);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(computeLitWords);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  let runningIndex = 0;

  return (
    <section
      ref={sectionRef}
      id="manifesto"
      data-testid="tagline-reveal-section"
      className="relative overflow-hidden bg-brand px-4 py-20 sm:py-28"
    >
      <Wave position="top" />
      <div className="relative mx-auto max-w-6xl text-center">
        <p className="font-display text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight leading-tight fv-text-balance">
          {MANIFESTO_LINES.map((line, lineIdx) => (
            <span key={lineIdx} className={lineIdx === 0 ? "block" : "mt-2 block font-serif italic font-medium normal-case tracking-normal"}>
              {line.map((word, index) => {
                const wordIdx = runningIndex++;
                const isLit = reducedMotion || wordIdx < litCount;

                return (
                  <React.Fragment key={`${lineIdx}-${wordIdx}`}>
                    <span
                      data-lit={isLit ? "true" : "false"}
                      className={`inline-block transition-opacity duration-300 ease-out motion-reduce:transition-none motion-reduce:opacity-100 ${
                        isLit ? "opacity-100" : "opacity-60"
                      }`}
                    >
                      {word}
                    </span>
                    {index < line.length - 1 ? " " : null}
                  </React.Fragment>
                );
              })}
            </span>
          ))}
        </p>
      </div>
      <Wave position="bottom" />
    </section>
  );
}
