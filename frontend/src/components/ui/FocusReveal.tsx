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

      // Start softly at the viewport edge; never hide content before JavaScript runs.
      animation = heading.animate(
        [
          { opacity: 0.16, transform: "translateY(8px)", filter: "blur(3px)" },
          { opacity: 1, transform: "translateY(0)", filter: "blur(0px)" },
        ],
        { duration: 520, easing: "cubic-bezier(0.25, 0.46, 0.36, 1)", fill: "none" }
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
