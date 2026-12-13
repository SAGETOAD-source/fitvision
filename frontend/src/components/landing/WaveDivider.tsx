import React from "react";
export default function WaveDivider({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none"
      className={`block w-full h-12 md:h-24 bg-black text-brand -my-px relative ${flip ? "rotate-180" : ""}`}>
      <path fill="currentColor" d="M0 58C450 -110 940 190 1440 22V90H0Z" />
    </svg>
  );
}
