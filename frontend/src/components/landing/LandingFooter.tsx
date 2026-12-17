"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useOptionalAuth } from "@/components/auth/AuthProvider";

const linkStyle = "inline-flex items-center min-h-11 rounded-sm text-text-muted hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export default function LandingFooter({ home = false }: { home?: boolean } = {}) {
  const { user } = useOptionalAuth();

  if (home) {
    return (
      <footer className="fv-home-footer">
        <div className="fv-home-footer-inner">
          <div className="fv-home-footer-content">
            <div className="fv-home-footer-brand">
              <Link href="/" className="fv-home-wordmark" aria-label="FitVision Home">FITVISION</Link>
              <p>Your video stays on your device.</p>
            </div>
            <nav aria-label="Footer">
              <div>
                <h2>Training</h2>
                <ul>
                  <li><Link href="#workflow">How it works</Link></li>
                  <li><Link href="#exercises">Exercises</Link></li>
                  <li><Link href="/routines">Browse routines</Link></li>
                </ul>
              </div>
              <div>
                <h2>FitVision</h2>
                <ul>
                  <li><Link href="#privacy">Privacy</Link></li>
                  <li><Link href="/motion-lab">Motion Lab</Link></li>
                  <li><Link href={user ? "/dashboard" : "/login"} data-testid="footer-account-slot">My account</Link></li>
                </ul>
              </div>
            </nav>
          </div>
          <div className="fv-home-footer-bottom">
            <p>© 2026 FitVision</p>
            <a href="#top">
              Back to top
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-surface border-t border-border-subtle">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid gap-7 lg:grid-cols-[1fr_1.25fr_auto] lg:items-center py-10 sm:py-14">
          <div>
            <Link
              href="/"
              aria-label="FitVision Home"
              className="inline-flex items-center min-h-11 font-display text-2xl font-black tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              FITVISION
            </Link>
            <p className="mt-1 text-text-muted">Your video stays on your device.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-5">
            <Link className={linkStyle} href="/#workflow">How it works</Link>
            <Link className={linkStyle} href="/#privacy">Privacy</Link>
            <Link className={linkStyle} href="/#exercises">Exercises</Link>
            <Link className={linkStyle} href="/motion-lab">Motion Lab</Link>
            <Link className={linkStyle} href="/#habit-loop">Build a routine</Link>
            <Link className={linkStyle} href={user ? "/dashboard" : "/login"} data-testid="footer-account-slot">
              My account
            </Link>
          </nav>
          <Button variant="primary" size="md" className="justify-self-start" href="/routines">
            Browse routines
          </Button>
        </div>
        <div className="border-t border-border-subtle py-5 flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
          <p>© 2026 FitVision</p>
          <a href="#top" className={`${linkStyle} gap-2`}>
            Back to top
            <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
