"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const beats = [
  {
    label: "In frame", from: 0, seek: 0, count: "00",
    title: "Pose found",
    description: "FitVision finds the hips, knees and ankles in the recording. Standing still doesn’t add a rep.",
  },
  {
    label: "Lower", from: 2.42, seek: 2.42, count: "00",
    title: "The rep is underway",
    description: "The lowered pose starts a rep. The count stays at zero until the return.",
  },
  {
    label: "Rep counted", from: 3.94, seek: 4.3, count: "01",
    title: "Back upright. One rep.",
    description: "The pose briefly drops out. Once it returns upright, enough movement was recorded for this rep to count.",
  },
] as const;

function beatAt(time: number) {
  // These are anchors in the published replay, not timestamps for raw model events.
  return time >= beats[2].from ? 2 : time >= beats[1].from ? 1 : 0;
}

export default function SquatProof() {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [beat, setBeat] = useState(2);
  const monitor = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const autoplay = useRef(false);
  const pendingSeek = useRef<number | null>(null);
  const evidence = beats[beat];

  useEffect(() => {
    if (!playing) {
      if (restore.current) {
        restore.current = false;
        trigger.current?.focus();
      }
      return;
    }
    if (failed) {
      close.current?.focus();
      return;
    }
    if (autoplay.current) {
      const active = video.current;
      active?.focus();
      void active?.play().catch(() => { /* Native controls remain available. */ });
    }
  }, [playing, failed]);

  useEffect(() => {
    const active = video.current;
    const panel = monitor.current;
    if (!playing || !active || !panel) return;

    // Replay starts only from an explicit control. Returning never resumes it.
    const pauseWhenHidden = () => {
      if (document.hidden) active.pause();
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.target === panel && !entry.isIntersecting)) active.pause();
    }) : null;
    observer?.observe(panel);
    return () => {
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      observer?.disconnect();
    };
  }, [playing, failed]);

  function open() {
    autoplay.current = true;
    pendingSeek.current = null;
    setFailed(false);
    setBeat(0);
    setPlaying(true);
  }

  function inspect(index: number) {
    const time = beats[index].seek;
    const active = video.current;
    autoplay.current = false;
    setBeat(index);
    // The three annotated observations remain usable even when media does not load.
    if (failed) return;
    if (active && active.readyState >= 1) {
      active.pause();
      active.currentTime = time;
      return;
    }
    pendingSeek.current = time;
    setPlaying(true);
  }

  function dismiss() {
    restore.current = true;
    pendingSeek.current = null;
    video.current?.pause();
    setPlaying(false);
    setFailed(false);
    setBeat(2);
  }

  return (
    <figure className="fv-field-proof" aria-labelledby="fv-field-proof-title">
      <header className="fv-field-proof-head">
        <span id="fv-field-proof-title">One squat, tracked</span>
        <span className="fv-field-proof-mode" id="squat-replay-status">Recorded demo <span aria-hidden="true">·</span> Camera off</span>
      </header>
      <div ref={monitor} className="fv-field-monitor" id="squat-recording">
        {!playing ? (
          <>
            <Image src="/images/editorial/first-rep-poster.webp" alt="Recorded squat landmarks and the result: one rep counted." width={800} height={520} sizes="(max-width: 719px) 94vw, (max-width: 1250px) 65vw, 800px" preload />
            <button ref={trigger} type="button" onClick={open} className="fv-field-play" aria-controls="squat-recording" aria-describedby="squat-replay-status">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="m5 2 9 6-9 6z" /></svg>
              Watch one rep
            </button>
          </>
        ) : (
          <>
            {failed ? (
              <p role="status" className="fv-field-media-failure">The replay couldn’t load. The three observations below still explain the recorded rep.</p>
            ) : (
              <video
                ref={video}
                controls
                muted
                playsInline
                preload="metadata"
                tabIndex={0}
                src="/images/editorial/first-rep-demo.mp4"
                aria-label="Silent replay of recorded squat tracking, from setup to one rep counted"
                onLoadedMetadata={(event) => {
                  if (pendingSeek.current === null) return;
                  event.currentTarget.currentTime = pendingSeek.current;
                  pendingSeek.current = null;
                }}
                onTimeUpdate={(event) => {
                  const active = event.currentTarget;
                  if (!active.seeking && pendingSeek.current === null) setBeat(beatAt(active.currentTime));
                }}
                onSeeked={(event) => setBeat(beatAt(event.currentTarget.currentTime))}
                onError={() => setFailed(true)}
              />
            )}
            <button ref={close} type="button" onClick={dismiss} className="fv-field-close" aria-label="Close squat replay">Close replay</button>
          </>
        )}
      </div>
      <ol className="fv-field-beats" aria-label="Explore the recorded rep">
        {beats.map((step, i) => (
          <li key={step.label}>
            <button
              type="button" onClick={() => inspect(i)} aria-current={i === beat ? "step" : undefined}
              aria-controls="squat-recording squat-replay-note"
            >
              <span aria-hidden="true">0{i + 1}</span>{step.label}
            </button>
          </li>
        ))}
      </ol>
      <div className="fv-field-annotation" id="squat-replay-note" aria-live="polite" aria-atomic="true">
        <div>
          <p className="fv-field-annotation-title">{evidence.title}</p>
          <p className="fv-field-annotation-copy">{evidence.description}</p>
        </div>
        <p className="fv-field-annotation-count">
          <span>Reps</span>
          <strong>{evidence.count}</strong>
        </p>
      </div>
      <figcaption className="fv-field-proof-caption">
        <span>Tracked pose landmarks from one recorded squat.</span>
        <a href="/images/editorial/first-rep-demo-credit.txt">How it’s measured</a>
      </figcaption>
    </figure>
  );
}
