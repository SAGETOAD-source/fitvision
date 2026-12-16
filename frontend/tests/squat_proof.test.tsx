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
});
