"use client";

import { useEffect, useSyncExternalStore } from "react";
import { landingThemeKey as KEY } from "./landingThemePreference";

type Theme = "day" | "night";
const CHANGE = "fitvision:landing-theme";
const MEDIA = "(prefers-color-scheme: dark)";

function preference(): Theme | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "day" || value === "night" ? value : null;
  } catch {
    return null;
  }
}

function currentTheme(): Theme {
  const value = document.querySelector<HTMLElement>(".fv-home")?.dataset.fvTheme;
  return value === "day" || value === "night" ? value : window.matchMedia(MEDIA).matches ? "night" : "day";
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(MEDIA);
  media.addEventListener("change", listener);
  window.addEventListener(CHANGE, listener);
  return () => {
    media.removeEventListener("change", listener);
    window.removeEventListener(CHANGE, listener);
  };
}

function serverTheme(): Theme {
  return "day";
}

export function LandingThemeToggle() {
  const mode = useSyncExternalStore(subscribe, currentTheme, serverTheme);

  useEffect(() => {
    function syncSaved() {
      const home = document.querySelector<HTMLElement>(".fv-home");
      if (!home) return;
      const saved = preference();
      if (saved) home.dataset.fvTheme = saved;
      else delete home.dataset.fvTheme;
      window.dispatchEvent(new Event(CHANGE));
    }

    function syncStorage(event: StorageEvent) {
      if (event.key === KEY || event.key === null) syncSaved();
    }

    syncSaved();
    window.addEventListener("storage", syncStorage);
    return () => window.removeEventListener("storage", syncStorage);
  }, []);

  function toggle() {
    const home = document.querySelector<HTMLElement>(".fv-home");
    if (!home) return;
    const next = currentTheme() === "night" ? "day" : "night";
    home.dataset.fvTheme = next;
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // The choice still works during this visit if storage is unavailable.
    }
    window.dispatchEvent(new Event(CHANGE));
  }

  return (
    <button className="fv-theme-toggle" type="button" aria-label="Night mode"
      aria-pressed={mode === "night"} title={mode === "night" ? "Switch to day mode" : "Switch to night mode"} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {mode === "night"
          ? <path d="M20.7 15.1A8.9 8.9 0 0 1 8.9 3.3 9 9 0 1 0 20.7 15.1Z" />
          : <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></>}
      </svg>
    </button>
  );
}
