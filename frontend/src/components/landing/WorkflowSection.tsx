import { FocusReveal } from "@/components/ui/FocusReveal";
const steps = [
  { title: "Set Up Your Camera", description: "Prop up your phone or laptop and step back until your full body is in frame." },
  { title: "Move Naturally", description: "Do the exercise at your own pace. Keep the parts of your body doing the work in view." },
  { title: "Read Your Feedback", description: "Watch the rep count. When FitVision has a form cue, it appears beside it." },
] as const;

export default function WorkflowSection() {
  return (
    <section className="fv-field-manual-section max-w-7xl mx-auto px-4 py-12 scroll-mt-24" id="workflow" aria-labelledby="workflow-heading">
      <header className="fv-field-manual-head">
        <p className="fv-field-index">03 / Quick start</p>
        <FocusReveal id="workflow-heading" className="font-display text-3xl">How FitVision works</FocusReveal>
      </header>
      <ol className="fv-field-manual-steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className="fv-field-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
