"use client";

import { useId, useState } from "react";
import styles from "./RecoveryReadout.module.css";
import { recoveryTrace } from "./recoveryTrace";

const phaseCopy = [
  {
    title: "Rep counted",
    cue: "Full body in frame.",
    explanation: "The test holds a tracked pose after the count registers, then replaces the frame with a blank image.",
  },
  {
    title: "Tracking lost",
    cue: "Step back — keep your full body in frame.",
    explanation: "The app shows a framing cue. In this test, the recorded count stays where it was.",
  },
  {
    title: "Back in frame",
    cue: "Tracking is back.",
    explanation: "The framing cue clears when the pose returns. The earlier count is still there in this run.",
  },
] as const;

export default function RecoveryReadout() {
  const id = useId();
  const [stage, setStage] = useState(0);
  const frame = recoveryTrace.stages[stage]!;
  const copy = phaseCopy[stage]!;
  const outside = frame.status === "body_not_visible";
  return (
    <section className={`${styles.chapter} fv-evidence-recovery`} aria-labelledby={id + "-heading"}>
      <div className={`${styles.inner} fv-evidence-recovery-inner`}>
        <details className={styles.debrief} onToggle={(event) => { if (!event.currentTarget.open) setStage(0); }}>
          <summary className={styles.summary}>
            <span>
              <strong id={id + "-heading"}>What if you step out of frame?</strong>
              <small>02 / Recovery · A separate browser test with simulated tracking loss.</small>
            </span>
            <span className={styles.marker} aria-hidden="true">+</span>
          </summary>

          <div className={styles.body}>
            <div className={styles.steps} role="group" aria-label="Inspect a stage of tracking recovery">
              {phaseCopy.map((item, index) => (
                <button key={item.title} type="button" aria-controls={id + "-stage"} aria-pressed={stage === index} onClick={() => setStage(index)}>
                  <span aria-hidden="true">0{index + 1}</span>{item.title}
                </button>
              ))}
            </div>
            <div className={styles.scene} id={id + "-stage"}>
              <div className={styles.frameWrap}>
                <svg className={styles.illustration} viewBox="0 0 160 104" fill="none" aria-hidden="true" focusable="false">
                  <path className={styles.grid} d="M15 74h130M80 15v74" />
                  <path className={styles.bracket} d="M31 16H17v12m112-12h14v12M17 76v12h14m112-12v12h-14" />
                  {!outside ? (
                    <g className={styles.pose}>
                      <circle cx="80" cy="27" r="6" />
                      <path d="M80 37v25M65 56l7-16h16l8 16M80 62l-11 13-4 9m15-22 11 13 4 9" />
                    </g>
                  ) : (
                    <path className={styles.exit} d="M74 52h33m-8-8 8 8-8 8" />
                  )}
                </svg>
                <span className={styles.badge}>{outside ? "POSE OUT OF VIEW" : "POSE IN VIEW"}</span>
              </div>
              <div className={styles.result} role="status" aria-live="polite" aria-atomic="true">
                <span className={styles.metricLabel}>Reps counted</span>
                <strong className={styles.count}>{String(frame.reps).padStart(2, "0")}</strong>
                <p className={styles.cue}>{copy.cue}</p>
                <p className={styles.reason}>{copy.explanation}</p>
              </div>
            </div>
            <p className={styles.note}>Illustrated from one browser test with recorded footage and a simulated interruption after a completed rep. Your camera is off.</p>
          </div>
        </details>
      </div>
    </section>
  );
}
