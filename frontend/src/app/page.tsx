import React from "react";
import type { Metadata } from "next";
import LandingNavbar from "@/components/landing/LandingNavbar";
import HeroSection from "@/components/landing/HeroSection";
import PrivacySection from "@/components/landing/PrivacySection";
import TaglineReveal from "@/components/landing/TaglineReveal";
import WorkflowSection from "@/components/landing/WorkflowSection";
import ExercisesSection from "@/components/landing/ExercisesSection";
import ReturnLoopSection from "@/components/landing/ReturnLoopSection";
import CtaSection from "@/components/landing/CtaSection";
import LandingFooter from "@/components/landing/LandingFooter";
import { BigScrollText } from "@/components/ui/BigScrollText";

import WaveDivider from "@/components/landing/WaveDivider";

export const metadata: Metadata = {
  title: "FitVision | Rep counting and form feedback",
  description: "Choose a workout and get live rep counting and form tips with your camera.",
};

export default function HomePage() {
  return (
    <div id="top" className="bg-black text-white antialiased">
      <LandingNavbar />
      <main id="main-content">
        <HeroSection />
        <PrivacySection />
        <WaveDivider flip />
        <TaglineReveal />
        <WorkflowSection />
        <WaveDivider />
        <BigScrollText text="Train smarter. Count every rep." />
        <WaveDivider flip />
        <ExercisesSection />
        <ReturnLoopSection />
        <WaveDivider />
        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
