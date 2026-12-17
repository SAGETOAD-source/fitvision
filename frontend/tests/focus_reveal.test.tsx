import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FocusReveal } from "@/components/ui/FocusReveal";

const animate = vi.fn();
const cancel = vi.fn();
const observers: Observer[] = [];
let preference: {
  matches: boolean;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
};
const originalAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");

class Observer {
  readonly observe = vi.fn();
  readonly disconnect = vi.fn();

  constructor(private readonly callback: IntersectionObserverCallback) {
    observers.push(this);
  }

  notify(target: Element, isIntersecting: boolean) {
    this.callback(
      [{ target, isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
}

function setup() {
  const result = render(<FocusReveal id="chapter">Chapter heading</FocusReveal>);
  return { ...result, heading: screen.getByRole("heading", { level: 2, name: "Chapter heading" }) };
}

beforeEach(() => {
  observers.length = 0;
  cancel.mockReset();
  animate.mockReset().mockReturnValue({ cancel });
  preference = {
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal("matchMedia", vi.fn(() => preference));
  vi.stubGlobal("IntersectionObserver", Observer);
  Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value: animate });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, window.innerHeight + 50, 400, 60)
  );
});

afterEach(() => {
  cleanup();
  if (originalAnimate) {
    Object.defineProperty(HTMLElement.prototype, "animate", originalAnimate);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("FocusReveal", () => {
  it("ships its semantic heading visible without JavaScript", () => {
    expect(renderToStaticMarkup(<FocusReveal id="chapter" className="heading">Chapter heading</FocusReveal>))
      .toBe('<h2 id="chapter" class="heading">Chapter heading</h2>');
  });

  it("observes a heading below the fold and applies one restrained reveal", () => {
    const { heading } = setup();
    expect(heading).not.toHaveAttribute("style");
    const [observer] = observers;
    expect(observer.observe).toHaveBeenCalledWith(heading);
    observer.notify(heading, false);
    expect(animate).not.toHaveBeenCalled();
    observer.notify(heading, true);
    observer.notify(heading, true);
    expect(animate).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledWith(
      [
        { opacity: 0.16, transform: "translateY(8px)", filter: "blur(3px)" },
        { opacity: 1, transform: "translateY(0)", filter: "blur(0px)" },
      ],
      expect.objectContaining({ duration: 520, fill: "none" })
    );
    expect(observer.disconnect).toHaveBeenCalledOnce();
  });

  it("does not animate content already in or above the viewport", () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(new DOMRect(0, 100, 400, 60));
    setup();
    expect(observers).toHaveLength(0);
    expect(animate).not.toHaveBeenCalled();
  });

  it("keeps the text steady under reduced-motion preferences", () => {
    preference.matches = true;
    const { heading } = setup();
    expect(heading).toBeVisible();
    expect(observers).toHaveLength(0);
    expect(animate).not.toHaveBeenCalled();
  });

  it.each(["observer", "animation"] as const)("keeps the text steady without browser %s support", (missing) => {
    if (missing === "observer") vi.stubGlobal("IntersectionObserver", undefined);
    else Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value: undefined });
    expect(setup().heading).toBeVisible();
    expect(observers).toHaveLength(0);
    expect(animate).not.toHaveBeenCalled();
  });

  it("cancels an active animation if reduced motion is enabled, without replaying it", () => {
    const { heading } = setup();
    const [observer] = observers;
    observer.notify(heading, true);
    const onChange = preference.addEventListener.mock.calls[0][1];
    preference.matches = true;
    onChange({ matches: true });
    observer.notify(heading, true);
    expect(cancel).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledOnce();
  });

  it("unsubscribes and ignores pending observer callbacks after unmount", () => {
    const { heading, unmount } = setup();
    const [observer] = observers;
    const onChange = preference.addEventListener.mock.calls[0][1];
    unmount();
    observer.notify(heading, true);
    expect(observer.disconnect).toHaveBeenCalledOnce();
    expect(preference.removeEventListener).toHaveBeenCalledWith("change", onChange);
    expect(animate).not.toHaveBeenCalled();
  });
});
