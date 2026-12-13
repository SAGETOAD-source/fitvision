import React from "react";
import { Button } from "@/components/ui/Button";

export default function CtaSection() {
  return (
    <section className="bg-brand py-16 md:py-24 text-center px-5">
      <h2 className="font-display uppercase text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-8">
        Ready for your first set?
      </h2>
      <Button variant="secondary" size="lg" href="/routines">START TRAINING</Button>
    </section>
  );
}
