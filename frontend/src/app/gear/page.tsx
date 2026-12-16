import type { Metadata } from "next";
import LandingFooter from "@/components/landing/LandingFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import { landingThemeBoot } from "@/components/landing/landingThemePreference";
import GearCatalogue from "./GearCatalogue";
import "../fitvision-edition.css";

export const metadata: Metadata = {
  title: "Gear catalogue — FitVision",
  description: "Browse training equipment listed by independent sellers. Purchase only on the seller’s site.",
};

export default function GearPage() {
  return (
    <div id="top" suppressHydrationWarning className="fv-home min-h-screen flex flex-col antialiased">
      <script dangerouslySetInnerHTML={{ __html: landingThemeBoot }} />
      <LandingNavbar showTheme />
      <main id="main-content" tabIndex={-1} className="flex-1"><GearCatalogue /></main>
      <LandingFooter />
    </div>
  );
}
