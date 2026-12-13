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
    description: "Step back until you can see yourself from head to toe.",
    tag: "Camera",
    placeholderLabel: "Head to toe in frame",
  },
  {
    num: "02",
    title: "Move Naturally",
    description: "Choose an exercise and start at your own pace.",
    tag: "Movement",
    placeholderLabel: "Find your rhythm",
  },
  {
    num: "03",
    title: "Get Instant Feedback",
    description: "Check your rep count and use the form tips on your next rep.",
    tag: "Feedback",
    placeholderLabel: "Make the next rep better",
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
          All you need is a phone or laptop and enough room to move.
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
