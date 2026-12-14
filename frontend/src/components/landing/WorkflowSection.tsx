import React from "react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import {
  ProgressAccordion,
  type ProgressAccordionItem,
} from "@/components/ui/ProgressAccordion";

const WORKFLOW_STEPS: ProgressAccordionItem[] = [
  {
    num: "01",
    title: "Set Up Your Camera",
    description:
      "Prop up your phone or open your laptop. Step back until you can see your whole body, including your feet.",
    tag: "Full body",
    imageSrc: "/images/editorial/workflow-setup.png",
    imageAlt:
      "Female athlete standing at full-body training distance facing a laptop camera in a dark concrete studio",
  },
  {
    num: "02",
    title: "Move Naturally",
    description:
      "Start your first rep at a comfortable pace. Stay in view as you move through the exercise.",
    tag: "Your pace",
    imageSrc: "/images/editorial/workflow-movement.png",
    imageAlt:
      "Female athlete performing a controlled parallel bodyweight squat in a dark performance studio",
  },
  {
    num: "03",
    title: "Get Instant Feedback",
    description:
      "Check the count between reps. A short tip on screen tells you what to adjust on your next one.",
    tag: "Form tips",
    imageSrc: "/images/editorial/workflow-feedback.png",
    imageAlt: "An athlete with a guide showing how FitVision follows her movement",
  },
];

export default function WorkflowSection() {
  return (
    <section
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-28 md:scroll-mt-32"
      id="workflow"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
        <div className="space-y-3">
          <SectionLabel>Getting started</SectionLabel>
          <div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white font-black uppercase tracking-tight fv-text-balance">
              How FitVision Works
            </h2>
            <div aria-hidden="true" className="w-14 h-1 bg-brand mt-4" />
          </div>
        </div>
        <p className="text-sm sm:text-base text-text-muted max-w-md font-sans leading-relaxed">
          Pick an exercise or follow a routine. All you need to get started is a camera and room to move.
        </p>
      </div>

      <ProgressAccordion
        items={WORKFLOW_STEPS}
        progressDuration={6000}
        ariaLabel="3-step FitVision workflow"
      />
    </section>
  );
}
