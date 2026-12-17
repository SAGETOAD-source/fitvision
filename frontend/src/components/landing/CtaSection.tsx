import { FocusReveal } from "@/components/ui/FocusReveal";
import Link from "next/link";

export default function CtaSection() {
  return (
    <section aria-labelledby="start-heading" className="fv-field-finish bg-black">
      <div className="fv-field-finish-inner max-w-7xl mx-auto">
        <div>
          <p className="fv-field-index">05 / Start a set</p>
          <FocusReveal id="start-heading">Ready to train?</FocusReveal>
          <p>Pick a routine or start with one exercise.</p>
        </div>
        <Link className="fv-field-start" href="/routines">
          Start training
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      </div>
    </section>
  );
}
