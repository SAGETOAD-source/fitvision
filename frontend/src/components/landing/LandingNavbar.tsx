"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { MenuOverlay } from "@/components/layout/MenuOverlay";
import { usePageTransition } from "@/components/layout/PageTransition";
import { LandingThemeToggle } from "./LandingTheme";
import { useOptionalAuth } from "@/components/auth/AuthProvider";

export default function LandingNavbar({ home = false }: { home?: boolean } = {}) {
  const [pathname, setPathname] = useState("/");
  const { user, logout } = useOptionalAuth();
  const { transitionPush, cancelTransition } = usePageTransition();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const desktopMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const activeTriggerRef = useRef<HTMLButtonElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    let lastY = Math.max(0, window.scrollY);
    let travel = 0;
    let frame = 0;
    const update = () => {
      frame = 0;
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const y = Math.max(0, Math.min(window.scrollY, maxY));
      const delta = y - lastY;
      lastY = y;
      const keyboardFocus = headerRef.current?.contains(document.activeElement)
        && document.activeElement?.matches(":focus-visible");
      if (y <= Math.max(80, headerRef.current?.offsetHeight ?? 0) || menuOpen || keyboardFocus) {
        travel = 0;
        setHeaderHidden(false);
        return;
      }
      if (!delta) return;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (Math.abs(travel) >= 12) {
        setHeaderHidden(travel > 0);
        travel = 0;
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pageshow", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pageshow", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncPath = () => setPathname(window.location.pathname || "/");
    syncPath();
    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) return;

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  const openMenu = (source: "desktop" | "mobile") => {
    setHeaderHidden(false);
    activeTriggerRef.current =
      source === "desktop" ? desktopMenuBtnRef.current : mobileMenuBtnRef.current;
    setMenuOpen(true);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await transitionPush("/", {
        hardReload: true,
        onBeforeSwap: async () => {
          await logout();
        },
      });
    } catch {
      cancelTransition();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        data-testid="site-header"
        data-hidden={headerHidden && !menuOpen}
        onFocusCapture={() => setHeaderHidden(false)}
        className={`sticky top-0 z-40 bg-gradient-to-b from-bg-base via-bg-base/95 to-bg-base/80 backdrop-blur-md border-b border-border-subtle transition-transform duration-200 ease-out motion-reduce:transition-none ${headerHidden && !menuOpen ? "-translate-y-full" : "translate-y-0"}`}
      >
        {home ? (
          <div className="fv-home-header-row">
            <Link href="/" className="fv-home-wordmark" aria-label="FitVision Home">
              FITVISION
            </Link>
            <nav className="fv-home-primary-nav" aria-label="Main Navigation">
              <Link href="#workflow">How it works</Link>
              <Link href="#exercises">Exercises</Link>
              <Link href="/routines">Routines</Link>
            </nav>
            <div className="fv-home-header-actions">
              <Link className="fv-home-header-account" href={user ? "/dashboard" : "/login"} data-testid="navbar-account-slot">
                {user ? "My account" : "Log in"}
              </Link>
              <div className="fv-home-header-theme"><LandingThemeToggle /></div>
              <Button variant="primary" size="sm" href="/routines">
                <span className="fv-home-train-desktop">Start training</span>
                <span className="fv-home-train-mobile">Train</span>
              </Button>
              <button
                ref={desktopMenuBtnRef}
                type="button"
                onClick={() => openMenu("desktop")}
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? "site-menu-overlay" : undefined}
                aria-label="Open navigation menu"
                className="fv-home-menu-button"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" d="M4 8h16M4 16h16" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <>
        {/* Tier 1 (Desktop Utility Bar) */}
        <div className="hidden md:block border-b border-border-subtle bg-bg-base/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-text-muted">
            <span className="text-white/70">Live form coaching</span>
            <div className="flex items-center gap-6">
              <Link
                href="/routines"
                aria-current={pathname === "/routines" ? "page" : undefined}
                className={`transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  pathname === "/routines" ? "text-white font-bold" : "hover:text-white"
                }`}
              >
                Routines
              </Link>
              <Link
                href="/motion-lab"
                className="hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Motion Lab
              </Link>
              <Link
                href="/#privacy"
                className="hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Privacy
              </Link>
              <span aria-hidden="true" className="h-3 w-px bg-border-subtle" />

              {user ? (
                <div
                  data-testid="navbar-account-slot"
                  className="flex items-center gap-4"
                >
                  <Link
                    href="/dashboard"
                    aria-current={pathname === "/dashboard" ? "page" : undefined}
                    className={`transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      pathname === "/dashboard"
                        ? "text-white font-bold underline underline-offset-4 decoration-accent"
                        : "text-accent hover:text-white"
                    }`}
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/history"
                    aria-current={pathname === "/history" ? "page" : undefined}
                    className={`transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      pathname === "/history"
                        ? "text-white font-bold underline underline-offset-4 decoration-accent"
                        : "hover:text-white"
                    }`}
                  >
                    History
                  </Link>
                  <Link
                    href="/profile"
                    aria-current={pathname === "/profile" ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent max-w-[180px] truncate ${
                      pathname === "/profile"
                        ? "text-accent font-bold"
                        : "text-white hover:text-accent"
                    }`}
                    title={user.email}
                  >
                    <svg
                      className="w-3.5 h-3.5 text-accent shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    <span className="truncate normal-case tracking-normal">
                      {user.email}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    data-testid="navbar-logout-button"
                    className="fv-btn-interactive px-2 py-1 text-text-muted hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer disabled:opacity-50"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div
                  data-testid="navbar-account-slot"
                  className="flex items-center gap-4"
                >
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-white/85 hover:text-accent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <svg
                      className="w-3.5 h-3.5 text-accent shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    <span>Log in</span>
                  </Link>
                  <Link
                    href="/signup"
                    className="text-accent hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tier 2 (Main Navigation Bar) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Left: Brand Wordmark */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0"
            aria-label="FitVision Home"
          >
            <span className="font-display text-base sm:text-xl lg:text-2xl font-black text-white tracking-wider uppercase">
              FITVISION
            </span>
          </Link>

          {/* Center: 3 Desktop Links */}
          <nav
            className="hidden md:flex items-center gap-8 text-xs font-display font-bold uppercase tracking-[0.14em] text-text-muted"
            aria-label="Main Navigation"
          >
            <Link
              href="/#experience"
              className="hover:text-white transition-colors duration-150 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Home
            </Link>
            <Link
              href="/#workflow"
              className="hover:text-white transition-colors duration-150 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              How it works
            </Link>
            <Link
              href="/#exercises"
              className="hover:text-white transition-colors duration-150 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Exercises
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Right (Desktop): Signature CTA + Circular Menu Trigger */}
            <div className="hidden md:flex items-center gap-3 shrink-0">
              <Button variant="primary" size="sm" href="/routines">
                START TRAINING
              </Button>
              <button
                ref={desktopMenuBtnRef}
                type="button"
                onClick={() => openMenu("desktop")}
                aria-expanded={menuOpen}
                aria-controls="site-menu-overlay"
                aria-label="Open navigation menu"
                data-testid="navbar-menu-button-desktop"
                className="fv-btn-interactive w-11 h-11 rounded-full bg-surface border border-white/30 hover:border-accent hover:bg-brand text-white inline-flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base cursor-pointer shrink-0"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" d="M4 8h16M4 16h16" />
                </svg>
                <span className="font-display text-[7px] font-bold uppercase tracking-widest leading-none">
                  MENU
                </span>
              </button>
            </div>

            {/* Right (Mobile): Compact Signature CTA + Circular Menu Trigger */}
            <div className="flex md:hidden items-center gap-2 shrink-0">
              <Button variant="primary" size="sm" href="/routines">
                TRAIN
              </Button>
              <button
                ref={mobileMenuBtnRef}
                type="button"
                onClick={() => openMenu("mobile")}
                aria-expanded={menuOpen}
                aria-controls="site-menu-overlay"
                aria-label="Open navigation menu"
                data-testid="navbar-menu-button-mobile"
                className="fv-btn-interactive w-10 h-10 rounded-full bg-surface border border-white/30 hover:border-accent hover:bg-brand text-white inline-flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base cursor-pointer shrink-0"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" d="M4 8h16M4 16h16" />
                </svg>
                <span className="font-display text-[7px] font-bold uppercase tracking-widest leading-none">
                  MENU
                </span>
              </button>
            </div>
          </div>
        </div>
          </>
        )}
        {/* Reading-progress hairline along sticky header edge */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-transparent overflow-hidden motion-reduce:hidden"
        >
          <div
            ref={progressBarRef}
            data-testid="navbar-scroll-progress"
            className="h-full w-full bg-gradient-to-r from-brand via-accent to-accent origin-left will-change-transform"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </header>

      <MenuOverlay
        isOpen={menuOpen}
        onClose={closeMenu}
        triggerRef={activeTriggerRef}
        home={home}
      />
    </>
  );
}
