import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SquatProof from "@/components/landing/SquatProof";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Recorded squat demo", () => {
  it("keeps playback opt-in, pauses offscreen or on a hidden tab, and restores focus when closed", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    let onIntersect: IntersectionObserverCallback | undefined;
    const observer = { observe: vi.fn(), disconnect: vi.fn() };
    vi.stubGlobal("IntersectionObserver", class {
      observe = observer.observe;
      disconnect = observer.disconnect;
      constructor(callback: IntersectionObserverCallback) { onIntersect = callback; }
    });

    const { container } = render(<SquatProof />);
    expect(container.querySelector("video")).toBeNull();
    expect(play).not.toHaveBeenCalled();
    const button = screen.getByRole("button", { name: "Watch one rep" });
    expect(button).toHaveAccessibleDescription(/recorded demo.*camera off/i);
    fireEvent.click(button);
    expect(play).toHaveBeenCalledOnce();
    const monitor = container.querySelector("#squat-recording")!;
    expect(observer.observe).toHaveBeenCalledWith(monitor);
    function intersect(isIntersecting: boolean) {
      act(() => onIntersect?.([{ target: monitor, isIntersecting } as IntersectionObserverEntry], observer as unknown as IntersectionObserver));
    }

    intersect(false);
    expect(pause).toHaveBeenCalledOnce();
    intersect(true);
    expect(play).toHaveBeenCalledOnce();
    hidden.mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(pause).toHaveBeenCalledTimes(2);
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    expect(play).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Close squat replay" }));
    expect(observer.disconnect).toHaveBeenCalledOnce();
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByRole("button", { name: "Watch one rep" })).toHaveFocus();
  });

  it("makes explicit phase inspection a paused seek and keeps observations in sync with the replay", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<SquatProof />);
    container.querySelector("details")!.open = true;
    const lower = screen.getByRole("button", { name: "Lower" });
    const counted = screen.getByRole("button", { name: "Rep counted" });
    const inside = screen.getByRole("button", { name: "In frame" });
    const note = container.querySelector("#squat-replay-note");
    expect(counted).toHaveAttribute("aria-current", "step");
    expect(note).toHaveTextContent("Back upright. One rep.");
    expect(note).toHaveTextContent("Tracking briefly drops.");
    expect(screen.queryByRole("status")).toBeNull();

    lower.focus();
    fireEvent.click(lower);
    expect(lower).toHaveFocus();
    expect(lower).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("status")).toHaveTextContent("0 reps");
    expect(play).not.toHaveBeenCalled();
    const active = container.querySelector("video")!;
    Object.defineProperty(active, "readyState", { configurable: true, value: 1 });
    fireEvent.loadedMetadata(active);
    expect(active.currentTime).toBe(2.42);

    active.currentTime = 3.8; // The recorded frame is reacquiring; it does not yet show 01.
    fireEvent.timeUpdate(active);
    expect(lower).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("status")).toHaveTextContent("0 reps");
    active.currentTime = 3.94;
    fireEvent.timeUpdate(active);
    expect(counted).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("status")).toHaveTextContent("1 rep");

    active.currentTime = 0.1;
    fireEvent.seeked(active); // Native controls are also supported.
    expect(inside).toHaveAttribute("aria-current", "step");
    expect(note).toHaveTextContent("Pose found");
    fireEvent.click(counted);
    expect(pause).toHaveBeenCalledOnce();
    expect(active.currentTime).toBe(4.3);
    expect(play).not.toHaveBeenCalled();
  });

  it("keeps the observations available if the recording fails and permits a fresh explicit try", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const { container } = render(<SquatProof />);
    fireEvent.click(screen.getByRole("button", { name: "Watch one rep" }));
    fireEvent.error(container.querySelector("video")!);
    expect(screen.getByRole("status")).toHaveTextContent("Replay unavailable.");
    container.querySelector("details")!.open = true;
    const close = screen.getByRole("button", { name: "Close squat replay" });
    expect(close).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Lower" }));
    expect(screen.getByText("The rep is underway")).toBeVisible();
    expect(container.querySelector("video")).toBeNull();
    expect(play).toHaveBeenCalledOnce();

    fireEvent.click(close);
    expect(screen.getByRole("button", { name: "Watch one rep" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Lower" }));
    expect(container.querySelector("video")).toBeInTheDocument();
    expect(play).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Close squat replay" }));
    fireEvent.click(screen.getByRole("button", { name: "Watch one rep" }));
    expect(container.querySelector("video")).toBeInTheDocument();
    expect(play).toHaveBeenCalledTimes(2);
  });
});
