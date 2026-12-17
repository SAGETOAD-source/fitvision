export default function PrivacySection() {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-16 sm:pb-24 scroll-mt-28 md:scroll-mt-36"
    >
      <div className="grid lg:grid-cols-2 items-center gap-5 lg:gap-16 border-t border-border-subtle pt-12 sm:pt-16">
        <div className="flex items-start gap-4 sm:gap-6">
          <svg
            aria-hidden="true"
            viewBox="0 0 32 36"
            className="mt-1 w-8 sm:w-10 shrink-0 text-accent"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M3 6 16 2l13 4v10c0 9-6 14-13 18C9 30 3 25 3 16Z" />
            <path d="m10 17 4 4 8-9" />
          </svg>
          <h2 id="privacy-heading" className="font-display font-bold text-xl sm:text-3xl tracking-tight leading-tight fv-text-balance">
            Your video never leaves your device.
          </h2>
        </div>
        <p className="text-text-muted">
          FitVision checks your form in your browser. Train as a guest, or sign in
          to save your exercises and rep counts to your workout history.
        </p>
      </div>
    </section>
  );
}
