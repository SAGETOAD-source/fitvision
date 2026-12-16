import Link from "next/link";
import SquatProof from "./SquatProof";

export default function HeroSection() {
  return (
    <section id="experience" aria-labelledby="hero-heading" className="fv-field">
      <div className="fv-field-inner">
        <div className="fv-field-copy">
          <p className="fv-field-edition"><span aria-hidden="true">F / 01</span> CAMERA TRAINING</p>
          <h1 id="hero-heading">Train.<br />We’ll count.</h1>
          <p className="fv-field-lead">Your camera counts reps and gives you form cues as you move. No wearable needed.</p>
          <div className="fv-field-actions">
            <Link className="fv-field-start" href="/workout?exercise=squat&setup=1">
              Try one squat
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <p>Camera needed to train. No account required.</p>
          </div>
        </div>
        <SquatProof />
      </div>
    </section>
  );
}
