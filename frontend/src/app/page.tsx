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
import { Marquee } from "@/components/ui/Marquee";
import { BigScrollText } from "@/components/ui/BigScrollText";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export const metadata: Metadata = {
  title: "FitVision — Count reps and check your form",
  description:
    "Choose a workout, set up your camera and follow live form tips. FitVision counts your reps while you train.",
};

const TRAINING_FEATURES = [
  "Live rep counting",
  "Form tips",
  "Six exercises",
  "Guided routines",
  "Workout history",
];

export default function HomePage() {
  return (
    <div
      id="top"
      className="min-h-screen bg-bg-base text-white antialiased flex flex-col selection:bg-brand selection:text-white"
    >
      <LandingNavbar />
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
        <HeroSection />
        <Marquee items={TRAINING_FEATURES} ariaLabel="Training features" />

        <ScrollReveal>
          <WorkflowSection />
        </ScrollReveal>
        <BigScrollText text="FIND YOUR FORM" />
        <ScrollReveal>
          <ExercisesSection />
        </ScrollReveal>

        <TaglineReveal />

        <ScrollReveal>
          <ReturnLoopSection />
        </ScrollReveal>
        <ScrollReveal>
          <PrivacySection />
        </ScrollReveal>
        <ScrollReveal>
          <CtaSection />
        </ScrollReveal>
      </main>
      <LandingFooter />
    </div>
  );
}
