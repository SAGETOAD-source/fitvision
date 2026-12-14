import React from "react";

export type SectionLabelVariant = "accent" | "white";

export interface SectionLabelProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: SectionLabelVariant;
}

export function SectionLabel({
  children,
  variant = "accent",
  className = "",
  ...rest
}: SectionLabelProps) {
  const colorClasses = variant === "white" ? "text-white" : "text-accent";

  return (
    <span
      className={`inline-flex items-center gap-2 font-sans text-xs uppercase font-semibold leading-snug tracking-widest ${colorClasses} ${className}`.trim()}
      {...rest}
    >
      <span aria-hidden="true" className="font-mono text-base font-normal">[</span>
      <span>{children}</span>
      <span aria-hidden="true" className="font-mono text-base font-normal">]</span>
    </span>
  );
}

export default SectionLabel;
