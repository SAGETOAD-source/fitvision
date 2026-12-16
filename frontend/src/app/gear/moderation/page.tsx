import type { Metadata } from "next";
import LandingFooter from "@/components/landing/LandingFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import { landingThemeBoot } from "@/components/landing/landingThemePreference";
import Queue from "./Queue";
import "../../fitvision-edition.css";

export const metadata: Metadata = {
  title: "Gear review queue — FitVision",
  robots: { index: false, follow: false },
};

export default function GearModerationPage() {
  return (
    <div id="top" suppressHydrationWarning className="fv-home min-h-screen flex flex-col antialiased">
      <script dangerouslySetInnerHTML={{ __html: landingThemeBoot }} />
      <LandingNavbar showTheme />
      <main id="main-content" tabIndex={-1} className="flex-1"><Queue /></main>
      <LandingFooter />
    </div>
  );
}
