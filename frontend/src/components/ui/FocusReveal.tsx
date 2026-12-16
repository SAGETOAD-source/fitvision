"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function FocusReveal(props: ComponentPropsWithoutRef<"h2">) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = ref.current;
    const preference = window.matchMedia?.(MOTION_QUERY);

    // Leave the server-rendered heading untouched when animation is not useful.
    if (
      !heading ||
      !preference ||
      preference.matches ||
      typeof IntersectionObserver !== "function" ||
      typeof heading.animate !== "function" ||
      heading.getBoundingClientRect().top <= window.innerHeight
    ) {
      return;
    }

    let observed = true;
    let animation: Animation | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (!observed || !entries.some((entry) => entry.target === heading && entry.isIntersecting)) {
        return;
      }

      observed = false;
      observer.disconnect();
      if (preference.matches) return;

      // Only this heading moves. No opacity transition, placeholder or fill state.
      animation = heading.animate(
        [
          { transform: "translateY(8px)", filter: "blur(2px)" },
          { transform: "translateY(0)", filter: "blur(0px)" },
        ],
        { duration: 350, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" }
      );
    }, { threshold: 0.01 });

    function stop() {
      if (observed) {
        observed = false;
        observer.disconnect();
      }
      animation?.cancel();
      animation = undefined;
    }

    function onPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) stop();
    }

    preference.addEventListener?.("change", onPreferenceChange);
    observer.observe(heading);
    return () => {
      preference.removeEventListener?.("change", onPreferenceChange);
      stop();
    };
  }, []);

  return <h2 {...props} ref={ref} />;
}
