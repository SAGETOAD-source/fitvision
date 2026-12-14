import Image from "next/image";
import { Button } from "@/components/ui/Button";

export default function CtaSection() {
  return (
    <section aria-labelledby="start-heading" className="bg-black overflow-hidden">
      <div className="relative max-w-7xl mx-auto">
        <div className="relative sm:absolute sm:inset-y-0 sm:right-0 sm:w-2/3">
          <Image
            src="/images/editorial/cta-athlete.png"
            alt=""
            width={1200}
            height={896}
            sizes="(max-width: 639px) 100vw, (max-width: 1280px) 67vw, 854px"
            className="w-full h-auto sm:h-full sm:object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent sm:bg-gradient-to-r sm:via-black/20 sm:to-black/20" />
        </div>
        <div className="relative -mt-8 sm:mt-0 px-4 sm:px-6 pb-16 sm:py-24 lg:py-32">
          <h2 id="start-heading" className="max-w-[7em] font-display text-4xl sm:text-5xl lg:text-7xl font-black uppercase tracking-tight leading-none">
            Ready to train?
          </h2>
          <p className="text-white/90 mt-4 sm:max-w-[45%] mb-7 text-lg">Choose a routine and start your first set.</p>
          <Button variant="secondary" size="lg" href="/routines">
            Start training
          </Button>
        </div>
      </div>
    </section>
  );
}
