import { FocusReveal } from "@/components/ui/FocusReveal";
import styles from "./RepEvidenceSection.module.css";

function FrameDiagram({ cropped = false }: { cropped?: boolean }) {
  return (
    <svg
      className={`${styles.frame} ${cropped ? styles.cropped : ""}`}
      viewBox="0 0 160 108"
      aria-hidden="true"
      focusable="false"
    >
      <svg x="3" y="4" width="154" height="100" viewBox="0 0 154 100" overflow="hidden">
        <path className={styles.gridline} d="M0 76H154 M77 0V100" />
        <g transform={cropped ? "translate(-29 -11) scale(1.38)" : undefined}>
          <circle className={styles.figureLine} cx="77" cy="24" r="6" />
          <path className={styles.figureLine} d="M77 33v27m-18-7 9-13h18l10 13M77 60 66 74l-6 11h-5m22-25 11 14 6 11h5" />
          <path className={styles.keypoints} d="M68 40h.01m17.99 0h.01M77 60h.01M66 74h.01m21.99 0h.01M60 85h.01m33.99 0h.01" />
        </g>
      </svg>
      <path className={styles.bracket} d="M18 5H5v13m137-13h13v13M5 90v13h13m137-13v13h-13" />
    </svg>
  );
}

export default function RepEvidenceSection() {
  return (
    <section
      id="privacy"
      aria-labelledby="rep-evidence-title"
      className={`${styles.chapter} fv-privacy`}
    >
      <div className={styles.inner}>
        <div className={styles.story}>
          <p className={styles.index}>Notes <span aria-hidden="true">/</span> Camera and privacy</p>
          <FocusReveal id="rep-evidence-title" className={styles.title}>
            Your video <em>stays here.</em>
          </FocusReveal>
          <p className={styles.description}>
            FitVision tracks your movement inside your browser. Your camera
            video isn’t sent to a server.
          </p>
        </div>

        <figure className={styles.readout} aria-labelledby="rep-evidence-caption">
          <figcaption className={styles.readoutHeader} id="rep-evidence-caption">
            <span>Set up for a squat</span>
            <span className={styles.example}>Framing illustration</span>
          </figcaption>
          <div className={styles.frames}>
            <div className={styles.frameExample}>
              <FrameDiagram />
              <strong>Whole body in view</strong>
            </div>
            <div className={styles.frameExample}>
              <FrameDiagram cropped />
              <strong>Too close? Step back.</strong>
            </div>
          </div>
        </figure>

        <dl className={styles.notes}>
          <div>
            <dt>What gets saved</dt>
            <dd>With an account, workout history can save what you trained and how many reps you did, not your camera video.</dd>
          </div>
          <div>
            <dt>If tracking loses you</dt>
            <dd>Move back into view to continue. Reps you’ve already counted stay with the current set.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
