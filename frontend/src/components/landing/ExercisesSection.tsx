import Image from "next/image";
import { VALID_EXERCISE_KEYS, type ValidExerciseKey } from "@/lib/workout_reducer";
import { Card } from "@/components/ui/Card";
import Link from "next/link";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { FocusReveal } from "@/components/ui/FocusReveal";

interface ExerciseCardData {
  name: string;
  category: string;
  equipment: string;
  cue: string;
  photo: string;
  photoAlt: string;
}

const EXERCISES: Record<ValidExerciseKey, ExerciseCardData> = {
  squat: {
    name: "Squat",
    category: "Legs & glutes",
    equipment: "Bodyweight",
    cue: "Sit your hips back as you lower. Keep your feet planted as you stand up.",
    photo: "/images/editorial/exercise-squat.png",
    photoAlt: "A woman sitting her hips back with her hands clasped in front of her.",
  },
  pushup: {
    name: "Push-up",
    category: "Chest & arms",
    equipment: "Bodyweight",
    cue: "Keep your body in a straight line. Lower your chest and press the floor away.",
    photo: "/images/editorial/exercise-pushup.webp",
    photoAlt: "A woman lowering her chest toward a mat with her body in a straight line.",
  },
  situp: {
    name: "Sit-up",
    category: "Core",
    equipment: "Bodyweight",
    cue: "Keep your feet planted and sit up smoothly. Lower yourself slowly for the next rep.",
    photo: "/images/editorial/exercise-situp.webp",
    photoAlt: "A woman lifting her shoulders off a mat with knees bent and arms folded.",
  },
  pullup: {
    name: "Pull-up",
    category: "Back & arms",
    equipment: "Pull-up bar",
    cue: "Pull until your chin clears the bar. Lower yourself with control before the next rep.",
    photo: "/images/editorial/exercise-pullup.webp",
    photoAlt: "A woman pulling herself up until her chin clears the bar.",
  },
  jumpingjack: {
    name: "Jumping Jack",
    category: "Full body",
    equipment: "Bodyweight",
    cue: "Jump your feet apart as your arms reach overhead. Land softly as you bring them back in.",
    photo: "/images/editorial/exercise-jumpingjack.webp",
    photoAlt: "A woman jumping with her feet apart and arms raised overhead.",
  },
  latpulldown: {
    name: "Lat Pulldown",
    category: "Upper back",
    equipment: "Cable machine",
    cue: "Sit tall and draw your elbows down toward your sides. Let the bar rise slowly.",
    photo: "/images/editorial/exercise-latpulldown.webp",
    photoAlt: "A seated woman drawing a wide cable bar down toward her upper chest.",
  },
};

export default function ExercisesSection() {
  return (
    <section
      id="exercises"
      aria-labelledby="exercises-heading"
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pb-24 scroll-mt-20 md:scroll-mt-28"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-8 sm:mb-12 gap-4">
        <div className="space-y-3">
          <SectionLabel>Exercise library</SectionLabel>
          <FocusReveal id="exercises-heading" className="font-display text-3xl sm:text-4xl lg:text-5xl text-white font-black uppercase tracking-tight fv-text-balance">
            Pick a movement
          </FocusReveal>
        </div>
        <p className="text-text-muted max-w-sm">
          Choose an exercise to start a set. Make sure your camera can see you from head to toe.
        </p>
      </div>

      <div className="fv-field-library-grid">
        {VALID_EXERCISE_KEYS.map((key, index) => {
          const exercise = EXERCISES[key];
          return (
            <Card key={key} variant="interactive" padding="none" className="overflow-hidden flex flex-col">
              <div className="fv-movement-art relative aspect-[2/1]">
                <Image
                  src={exercise.photo}
                  alt={exercise.photoAlt}
                  fill
                  sizes="(min-width: 1280px) 395px, (min-width: 1056px) calc((100vw - 96px) / 3), (min-width: 712px) calc((100vw - 72px) / 2), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
                  className={key === "squat" ? "object-cover object-[center_22%]" : "object-cover"}
                />
                <span aria-hidden="true" className="absolute z-10 top-4 left-5 sm:left-6 font-serif text-4xl italic tracking-tight">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="flex flex-col flex-1 px-5 pb-5 sm:px-6 sm:pb-6 pt-2">
                <h3 className="font-display text-2xl font-black uppercase tracking-tight fv-text-balance mb-3">
                  {exercise.name}
                </h3>
                <div className="flex flex-wrap justify-between gap-2 text-sm font-medium mb-3">
                  <span className="text-accent">{exercise.category}</span>
                  <span className="text-text-muted">{exercise.equipment}</span>
                </div>
                <p className="text-text-muted mb-6">{exercise.cue}</p>
                <Link className="fv-field-exercise-link" href={`/workout?exercise=${key}`}>
                  Start {exercise.name}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
