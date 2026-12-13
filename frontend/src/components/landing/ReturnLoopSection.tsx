import React from "react";
import { Button } from "@/components/ui/Button";
import styles from "./landing.module.css";

const links = [
  ["Pick a routine", "Choose a goal and see your sets and reps before you start.", "/routines"],
  ["Try a strength circuit", "Follow a full workout, one exercise at a time.", "/workout?routine=1&goal=muscular"],
  ["Track your progress", "Sign in to see past workouts and your training streak.", "/dashboard"],
];

export default function ReturnLoopSection() {
  return (
    <section id="progress" className={styles.section}>
      <h2>Keep it going</h2>
      {links.map(([title, text, href]) => (
        <div className={styles.row} key={href}>
          <Button variant="ghost" href={href}>{title}</Button>
          <p>{text}</p>
        </div>
      ))}
    </section>
  );
}
