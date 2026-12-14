import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LandingNavbar from "@/components/landing/LandingNavbar";

let y = 0;
let callbacks: FrameRequestCallback[] = [];

function scrollTo(position: number) {
  y = position;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    const pending = callbacks;
    callbacks = [];
    pending.forEach(callback => callback(0));
  });
}

beforeEach(() => {
  y = 0;
  callbacks = [];
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(4000);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => {
    callbacks.push(callback);
    return callbacks.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("header scroll behavior", () => {
  it("hides down, reveals up and stays visible near the top without reacting to tiny changes", () => {
    render(<LandingNavbar />);
    const header = screen.getByTestId("site-header");
    scrollTo(200);
    expect(header).toHaveAttribute("data-hidden", "true");
    scrollTo(198);
    expect(header).toHaveAttribute("data-hidden", "true");
    scrollTo(180);
    expect(header).toHaveAttribute("data-hidden", "false");
    scrollTo(220);
    expect(header).toHaveAttribute("data-hidden", "true");
    scrollTo(0);
    expect(header).toHaveAttribute("data-hidden", "false");
    scrollTo(-10);
    expect(header).toHaveAttribute("data-hidden", "false");
  });

  it("reveals on keyboard focus, stays visible for an open menu and respects reduced motion", () => {
    render(<LandingNavbar />);
    const header = screen.getByTestId("site-header");
    scrollTo(200);
    expect(header).toHaveAttribute("data-hidden", "true");
    fireEvent.focus(screen.getByRole("link", { name: "FitVision Home" }));
    expect(header).toHaveAttribute("data-hidden", "false");
    fireEvent.click(screen.getByTestId("navbar-menu-button-mobile"));
    scrollTo(300);
    expect(header).toHaveAttribute("data-hidden", "false");
    expect(header.className).toContain("motion-reduce:transition-none");
  });
});
