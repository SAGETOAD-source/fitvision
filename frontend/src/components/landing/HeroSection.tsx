import Image from "next/image";
import Link from "next/link";
import SquatProof from "./SquatProof";
import RecoveryReadout from "./RecoveryReadout";

export default function HeroSection() {
  return (
    <>
      <section id="experience" aria-labelledby="hero-heading" className="fv-photo-hero">
        <div className="fv-photo-hero-copy">
          <h1 id="hero-heading"><span>Train.</span>{" "}<em>We’ll count.</em></h1>
          <Link className="fv-photo-start" href="/workout?exercise=squat&setup=1" aria-describedby="first-squat-disclosure">
            Try one squat
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
          <p id="first-squat-disclosure">Camera required. No account needed.</p>
        </div>
        <Image
          className="fv-photo-hero-image"
          src="/images/editorial/exercise-squat.png"
          alt="An athlete holding the bottom of a squat"
          width={1200}
          height={896}
          sizes="(max-width: 700px) 100vw, (max-width: 1440px) 60vw, 800px"
          preload
        />
      </section>
      <section className="fv-rep-demo" id="field-test-record" aria-labelledby="rep-demo-heading">
        <div className="fv-rep-demo-heading">
          <h2 id="rep-demo-heading">One squat. <em>One rep.</em></h2>
        </div>
        <SquatProof>
          <RecoveryReadout />
        </SquatProof>
      </section>
    </>
  );
}
