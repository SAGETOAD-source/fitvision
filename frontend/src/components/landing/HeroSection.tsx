import { Button } from "@/components/ui/Button";
import SquatProof from "./SquatProof";

export default function HeroSection() {
  return (
    <section id="experience" aria-labelledby="hero-heading" className="fv-hero">
      <div className="fv-hero-content">
        <div className="fv-hero-copy">
          <span className="fv-hero-eyebrow">01 / BODYWEIGHT TRAINING</span>
          <h1 id="hero-heading" className="font-display font-black">
            <span>Your camera</span>{" "}
            <span className="fv-hero-signature font-serif italic">counts your reps.</span>
          </h1>
          <p>Try a squat and see your rep count and form cues update as you move.</p>
          <div className="fv-hero-actions">
            <Button size="lg" href="/workout?exercise=squat&setup=1">Try one squat</Button>
            <a className="fv-hero-guide" href="#workflow">How it works <span aria-hidden="true">↓</span></a>
          </div>
          <p className="fv-hero-disclosure">Camera required to train. No account needed.</p>
        </div>
        <SquatProof />
      </div>
    </section>
  );
}
