import React from "react";
import { Button } from "@/components/ui/Button";
import styles from "./landing.module.css";

export default function HeroSection() {
  return (
    <section id="experience" className={styles.hero}>
      <div className={styles.stage}>
        <div>
          <h1 className={styles.headline}>
            Make <br />every rep <br /><em>count.</em>
          </h1>
          <p>Focus on your form. FitVision counts your reps and gives you tips as you move.</p>
          <Button size="lg" variant="secondary" href="/routines">START TRAINING</Button>
        </div>
        <figure className={styles.dial}>
          <svg viewBox="0 0 360 360" aria-hidden="true">
            {Array.from({ length: 60 }, (_, i) => (
              <path key={i} d={i % 5 ? "M180 12v13" : "M180 6v25"}
                transform={`rotate(${i * 6} 180 180)`} stroke="currentColor"
                strokeOpacity={i < 48 ? 1 : 0.24} strokeWidth={i % 5 ? 2 : 5} />
            ))}
            <circle cx="180" cy="180" r="139" fill="none" stroke="currentColor" opacity=".25" />
          </svg>
          <figcaption>Sample set · Squats<strong>12</strong>of 15 reps</figcaption>
        </figure>
      </div>
    </section>
  );
}
