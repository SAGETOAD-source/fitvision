"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  asChild?: boolean;
  loading?: boolean;
  loadingText?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 py-2 gap-2 text-xs",
  md: "min-h-12 px-5 py-2.5 gap-3 text-sm",
  lg: "min-h-12 px-5 py-3 gap-3 text-sm sm:min-h-14 sm:px-7 sm:gap-4 sm:text-base",
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "rounded-full overflow-hidden border border-white/10 bg-brand text-white motion-reduce:hover:bg-brand-hover motion-reduce:focus-visible:bg-brand-hover",
  secondary:
    "rounded-full overflow-hidden border border-white/40 bg-black/20 text-white hover:border-white/80 focus-visible:border-white motion-reduce:hover:bg-brand motion-reduce:focus-visible:bg-brand",
  ghost:
    "bg-transparent text-white hover:text-accent active:text-accent data-[tap-active=true]:text-accent",
};

function DoubleChevron({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center ${className}`}
      aria-hidden="true"
      data-testid="button-double-chevron"
    >
      {/* First chevron (leads) */}
      <svg
        className="w-3.5 h-3.5 -mr-1.5 transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 group-active:translate-x-1 group-data-[tap-active=true]:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-visible:translate-x-0 motion-reduce:group-data-[tap-active=true]:translate-x-0"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 3.5L10 8L5 12.5" />
      </svg>
      {/* Second chevron (follows the first with a slight delay) */}
      <svg
        className="w-3.5 h-3.5 transition-transform duration-200 delay-75 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 group-active:translate-x-1 group-data-[tap-active=true]:translate-x-1 motion-reduce:transition-none motion-reduce:delay-0 motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-visible:translate-x-0 motion-reduce:group-data-[tap-active=true]:translate-x-0"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 3.5L10 8L5 12.5" />
      </svg>
    </span>
  );
}

// Keep the touch sweep visible while the route transition begins.
export function Button({
  variant = "primary",
  size = "md",
  href,
  asChild = false,
  loading = false,
  loadingText,
  disabled = false,
  className = "",
  children,
  onClick,
  onPointerDown,
  onTouchStart,
  type = "button",
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const [tapActive, setTapActive] = useState(false);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const flashTapFeedback = (targetAnchor: HTMLAnchorElement | null) => {
    if (isDisabled) return;
    if (targetAnchor) {
      targetAnchor.dataset.fvTouchTap = "true";
    }
    setTapActive(true);
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      tapTimerRef.current = null;
      setTapActive(false);
    }, 420);
  };

  const sharedInteractiveClasses = [
    "fv-btn-interactive",
    "group relative isolate inline-flex max-w-full items-center justify-center select-none align-middle",
    "font-sans font-semibold leading-tight text-center tracking-normal",
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    variant === "ghost" ? "!px-0" : "",
    "active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 motion-reduce:active:translate-y-0",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base",
    isDisabled ? "opacity-50 cursor-not-allowed pointer-events-none" : "cursor-pointer",
  ].join(" ");

  const labelContent = loading && loadingText ? loadingText : children;

  const spinnerNode = loading ? (
    <span
      className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-accent animate-spin motion-reduce:animate-none shrink-0"
      aria-hidden="true"
      data-testid="button-loading-spinner"
    />
  ) : null;

  const innerMarkup = (
    <>
      {variant === "ghost" ? (
        <span
          aria-hidden="true"
          data-testid="button-underline-sweep"
          className="pointer-events-none absolute bottom-1 inset-x-0 h-px bg-accent origin-left scale-x-0 transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 group-active:scale-x-100 group-data-[tap-active=true]:scale-x-100 motion-reduce:hidden"
        />
      ) : (
        <span
          aria-hidden="true"
          data-testid="button-fill-sweep"
          className={`pointer-events-none absolute inset-0 -translate-x-full transition-transform duration-200 ease-out group-hover:translate-x-0 group-focus-visible:translate-x-0 group-active:translate-x-0 group-data-[tap-active=true]:translate-x-0 motion-reduce:hidden ${variant === "primary" ? "bg-brand-hover" : "bg-brand"}`}
        />
      )}
      <span className="relative inline-flex min-w-0 items-center gap-2" data-testid="button-text-cell">
        {spinnerNode}
        <span className="[overflow-wrap:anywhere]">{labelContent}</span>
      </span>
      <DoubleChevron className={variant === "ghost" ? "relative shrink-0 text-accent" : "relative shrink-0"} />
    </>
  );

  const combinedClassName = `${sharedInteractiveClasses} ${className}`.trim();

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<Record<string, unknown>>;
    return React.cloneElement(child, {
      className: `${combinedClassName} ${(child.props.className as string) || ""}`.trim(),
      "aria-disabled": isDisabled || undefined,
      "aria-busy": loading || undefined,
    });
  }

  if (href) {
    return (
      <Link
        ref={linkRef}
        href={isDisabled ? "#" : href}
        data-fv-button="true"
        data-tap-active={tapActive ? "true" : undefined}
        className={combinedClassName}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={isDisabled ? -1 : undefined}
        onPointerDown={(e) => {
          if (e.pointerType === "touch" || e.pointerType === "pen") {
            flashTapFeedback(linkRef.current);
          }
        }}
        onTouchStart={() => {
          flashTapFeedback(linkRef.current);
        }}
        onClick={(e) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          const isTouchEnvironment =
            Boolean(
              typeof window !== "undefined" &&
                typeof window.matchMedia === "function" &&
                window.matchMedia("(hover: none)")?.matches
            ) || Boolean(linkRef.current?.dataset.fvTouchTap);
          if (isTouchEnvironment) {
            flashTapFeedback(linkRef.current);
          }
          if (onClick) {
            (onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>)(e);
          }
        }}
      >
        {innerMarkup}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      data-fv-button="true"
      data-tap-active={tapActive ? "true" : undefined}
      className={combinedClassName}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") {
          flashTapFeedback(null);
        }
        onPointerDown?.(e);
      }}
      onTouchStart={(e) => {
        flashTapFeedback(null);
        onTouchStart?.(e);
      }}
      onClick={(e) => {
        if (isDisabled) {
          e.preventDefault();
          return;
        }
        if (
          typeof window !== "undefined" &&
          typeof window.matchMedia === "function" &&
          window.matchMedia("(hover: none)")?.matches
        ) {
          flashTapFeedback(null);
        }
        onClick?.(e);
      }}
      {...rest}
    >
      {innerMarkup}
    </button>
  );
}

export default Button;
