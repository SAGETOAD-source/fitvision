import { FocusReveal } from "@/components/ui/FocusReveal";
import Link from "next/link";

const TRAINING_OPTIONS = [
  {
    title: "Choose your focus",
    description: "Pick a goal and the muscles you want to work. Preview the sets and reps before you start.",
    action: "Browse routines",
    href: "/routines",
    variant: "primary",
  },
  {
    title: "Train for strength",
    description: "Follow a strength routine one exercise at a time. Skip a move or repeat a set at your own pace.",
    action: "Start strength routine",
    href: "/workout?routine=1&goal=muscular",
    variant: "ghost",
  },
  {
    title: "Track your progress",
    description: "Sign in to see your training streak and compare how many reps you completed this week.",
    action: "View dashboard",
    href: "/dashboard",
    variant: "ghost",
  },
] as const;

export default function ReturnLoopSection() {
  return (
    <section
      id="habit-loop"
      aria-labelledby="routine-heading"
      data-testid="return-loop-section"
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-28"
    >
      <p className="fv-field-index">04 / Next session</p>
      <FocusReveal id="routine-heading" className="font-display text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight fv-text-balance">
        Build a routine
      </FocusReveal>
      <div className="fv-field-return-grid">
        {TRAINING_OPTIONS.map(({ title, description, action, href }) => (
          <div key={href}>
            <h3>{title}</h3>
            <p>{description}</p>
            <Link href={href}>{action}<span aria-hidden="true">↗</span></Link>
          </div>
        ))}
      </div>
    </section>
  );
}
