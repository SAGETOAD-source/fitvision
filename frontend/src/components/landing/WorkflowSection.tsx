import React from "react";
import styles from "./landing.module.css";

const steps = [
  ["Set Up Your Camera", "Prop up your phone or laptop. Step back until you can see yourself from head to toe."],
  ["Move Naturally", "Pick an exercise and start your first set at a pace that feels right for you."],
  ["Get Instant Feedback", "Follow your rep count on screen and use the form tips to adjust your next rep."],
];

export default function WorkflowSection() {
  return (
    <section id="workflow" className={styles.section}>
      <h2>How it works</h2>
      <ol className={styles.steps}>
        {steps.map(([title, copy], i) => (
          <li key={title}>
            <span aria-hidden="true">0{i + 1}</span>
            <h3>{title}</h3>
            <p>{copy}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
