import React from "react";
import { Button } from "@/components/ui/Button";
import type { ValidExerciseKey } from "@/lib/workout_reducer";
import styles from "./landing.module.css";

const exercises: [ValidExerciseKey, string, string, string][] = [
  ["squat", "Squat", "Legs", "Sit your hips back and keep your heels down."],
  ["pushup", "Push-up", "Chest", "Keep your body in a straight line as you lower your chest."],
  ["situp", "Sit-up", "Core", "Lift your shoulders and lower yourself slowly."],
  ["pullup", "Pull-up", "Back", "Pull your chin above the bar without swinging."],
  ["jumpingjack", "Jumping Jack", "Full body", "Reach overhead as you jump and land softly."],
  ["latpulldown", "Lat Pulldown", "Back", "Draw your elbows down and keep your chest tall."],
];

export default function ExercisesSection() {
  return (
    <section id="exercises" className={styles.section}>
      <h2>Pick your move</h2>
      <div className={styles.grid}>
        {exercises.map(([key, name, group, cue], i) => (
          <article key={key}>
            <div className={styles.index}><span>0{i + 1}</span>{group}</div>
            <h3>{name}</h3>
            <p>{cue}</p>
            <Button variant="ghost" href={`/workout?exercise=${key}`}>Start {name}</Button>
          </article>
        ))}
      </div>
    </section>
  );
}
