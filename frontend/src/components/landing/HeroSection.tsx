import Link from "next/link";
import SquatProof from "./SquatProof";
import RecoveryReadout from "./RecoveryReadout";

export default function HeroSection() {
  return (
    <section id="experience" aria-labelledby="hero-heading" className="fv-field">
      <div className="fv-field-inner">
        <div className="fv-field-copy">
          <p className="fv-field-edition"><span aria-hidden="true">F / 01</span> FITVISION FIELD TEST</p>
          <h1 id="hero-heading"><span>Train.</span>{" "}<em>We’ll count.</em></h1>
          <p className="fv-field-lead">Your camera counts reps and gives you form cues as you move. No wearable needed.</p>
          <div className="fv-field-actions">
            <div className="fv-field-action-row"><Link className="fv-field-start" href="/workout?exercise=squat&setup=1">
              Try one squat
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <a className="fv-field-see-record" href="#field-test-record">See a recorded rep <span aria-hidden="true">↓</span></a></div>
            <p>Camera needed to train. No account required.</p>
          </div>
        </div>
        <div className="fv-field-record" id="field-test-record" tabIndex={-1} aria-label="Camera tracking field test" role="group">
          <div className="fv-field-record-header">
            <strong>Test record / Squat</strong>
            <span>Camera off</span>
          </div>
          <SquatProof />
          <RecoveryReadout />
        </div>
      </div>
    </section>
  );
}
