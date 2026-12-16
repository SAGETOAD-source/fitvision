"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export default function SquatProof() {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const playButton = useRef<HTMLButtonElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    if (failed) {
      closeButton.current?.focus();
      return;
    }
    const video = player.current;
    video?.focus();
    void video?.play().catch(() => {
      // The visible player controls still work if playback policy requires another gesture.
    });
  }, [open, failed]);

  function showRecording() {
    setFailed(false);
    setOpen(true);
  }

  function dismissRecording() {
    player.current?.pause();
    setOpen(false);
    requestAnimationFrame(() => playButton.current?.focus());
  }

  return (
    <figure className="fv-proof" aria-labelledby="squat-proof-caption">
      <div className="fv-proof-meta">
        <span><span aria-hidden="true" className="fv-proof-dot" /> FORM CHECK</span>
        <span>01 / SQUAT</span>
      </div>
      <div className="fv-proof-frame" id="squat-recording">
        <Image
          src="/images/editorial/exercise-squat.png"
          alt="A woman holding a bodyweight squat in side profile."
          width={1200}
          height={896}
          sizes="(max-width: 819px) 92vw, 620px"
          preload
          className="fv-proof-poster"
        />
        {!open && (
          <button ref={playButton} type="button" className="fv-proof-trigger" onClick={showRecording} aria-controls="squat-recording">
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
              <path fill="currentColor" d="m5 2 9 6-9 6z" />
            </svg>
            Watch one rep
          </button>
        )}
        {open && (
          <div className="fv-proof-playback">
            {failed ? (
              <p role="status" className="fv-proof-unavailable">The recording couldn’t load. You can still try a squat with your own camera.</p>
            ) : (
              <video
                ref={player}
                controls
                muted
                playsInline
                preload="metadata"
                tabIndex={0}
                src="/images/editorial/first-rep-demo.mp4"
                aria-label="Silent replay of recorded squat tracking: the FitVision counter goes from zero to one when the rep completes"
                onError={() => setFailed(true)}
              />
            )}
            <button ref={closeButton} type="button" className="fv-proof-close" onClick={dismissRecording}>Back to photo</button>
          </div>
        )}
      </div>
      <figcaption id="squat-proof-caption">
        <span>Recorded tracking replay <span aria-hidden="true">·</span> No camera needed</span>
        <a href="/images/editorial/first-rep-demo-credit.txt">Footage credit</a>
      </figcaption>
    </figure>
  );
}
