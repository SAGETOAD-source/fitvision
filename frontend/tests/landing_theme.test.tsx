import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LandingThemeToggle } from "../src/components/landing/LandingTheme";
import { landingThemeKey } from "../src/components/landing/landingThemePreference";

function mount() {
  render(<div className="fv-home"><LandingThemeToggle /></div>);
  return screen.getByRole("button", { name: "Night mode" });
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("homepage theme control", () => {
  it("toggles the visible theme and persists the explicit choice", () => {
    const control = mount();
    expect(control).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-pressed", "true");
    expect(control.closest(".fv-home")).toHaveAttribute("data-fv-theme", "night");
    expect(localStorage.getItem(landingThemeKey)).toBe("night");
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-pressed", "false");
    expect(localStorage.getItem(landingThemeKey)).toBe("day");
  });

  it("applies a saved choice without modifying other routes or the document's setting", () => {
    localStorage.setItem(landingThemeKey, "night");
    expect(mount()).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).not.toHaveAttribute("data-fv-theme");
  });

  it("still switches when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("storage blocked"); });
    const control = mount();
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-pressed", "true");
  });
});
