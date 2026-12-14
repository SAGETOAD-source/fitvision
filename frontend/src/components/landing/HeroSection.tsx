import Image from "next/image";
import { Button } from "@/components/ui/Button";

export default function HeroSection() {
  return (
    <section id="experience" aria-labelledby="hero-heading" className="fv-hero">
      <div className="fv-hero-photo">
        <Image
          src="/images/editorial/exercise-squat.png"
          alt="A woman holding a bodyweight squat, with a guide along her hip, knee and ankle."
          width={1200}
          height={896}
          sizes="(max-width: 639px) 150vw, (max-width: 1250px) 96vw, 1200px"
          preload
          className="h-auto w-full"
        />
        {/* The guide shares the photo's coordinates so it follows the same crop. */}
        <svg
          viewBox="0 0 1200 896"
          className="absolute inset-0 h-full w-full"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path d="M585 312 468 517 641 562 554 756" strokeWidth="2" strokeOpacity=".65" />
          <path d="M575 545 A68 68 0 0 0 613 624" stroke="var(--fv-accent)" strokeWidth="3" />
          <path d="M660 562 H749 L793 518 H833" strokeOpacity=".7" strokeWidth="1.5" />
          <g fill="currentColor" stroke="none">
            <circle cx="585" cy="312" r="5" />
            <circle cx="468" cy="517" r="6" />
            <circle cx="554" cy="756" r="5" />
          </g>
          <circle cx="641" cy="562" r="17" strokeOpacity=".8" strokeWidth="1.5" />
          <circle cx="641" cy="562" r="8" fill="var(--fv-accent)" stroke="none" />
        </svg>
        <div className="fv-hero-caption">
          <span>Form preview</span>
          <strong>Squat</strong>
        </div>
      </div>

      <div className="fv-hero-content">
        <h1 id="hero-heading" className="font-display font-black">
          <span className="block">YOUR BODY.</span>{" "}
          <span className="block">YOUR DATA.</span>{" "}
          <span className="fv-hero-signature block font-serif italic">YOUR EVOLUTION.</span>
        </h1>
        <p>
          FitVision counts your reps and gives you live form tips as you move.
        </p>

        <div className="fv-hero-actions">
          <Button size="lg" href="/routines">Start training</Button>
          <a className="fv-hero-guide" href="#workflow">
            How it works
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v16m-7-7 7 7 7-7" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
