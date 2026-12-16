import type { Metadata } from "next";
import LandingNavbar from "@/components/landing/LandingNavbar";
import HeroSection from "@/components/landing/HeroSection";
import RepEvidenceSection from "@/components/landing/RepEvidenceSection";
import WorkflowSection from "@/components/landing/WorkflowSection";
import ExercisesSection from "@/components/landing/ExercisesSection";
import ReturnLoopSection from "@/components/landing/ReturnLoopSection";
import CtaSection from "@/components/landing/CtaSection";
import LandingFooter from "@/components/landing/LandingFooter";
import "./fitvision-edition.css";

export const metadata: Metadata = {
  title: "FitVision — Count reps and check your form",
  description:
    "Choose a workout, set up your camera and follow live form tips. FitVision counts your reps while you train.",
};

export default function HomePage() {
  return (
    <div
      id="top"
      className="min-h-screen bg-bg-base text-white antialiased flex flex-col selection:bg-brand selection:text-white"
    >
      <LandingNavbar />
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col fv-editorial">
        <HeroSection />
        <RepEvidenceSection />
        <div className="fv-field-manual"><WorkflowSection /></div>
        <div className="fv-field-library"><ExercisesSection /></div>
        <ReturnLoopSection />
        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
