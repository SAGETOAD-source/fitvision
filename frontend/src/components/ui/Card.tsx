import React from "react";

export type CardVariant = "default" | "elevated" | "interactive";
export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: "bg-surface border border-border-subtle text-white",
  elevated: "bg-surface-elevated border border-border-subtle text-white shadow-lg shadow-black/20",
  interactive:
    "bg-surface-elevated border border-border-subtle text-white hover:border-accent/60 focus-within:border-accent transition-colors duration-200 motion-reduce:transition-none",
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-10",
};

export function Card({
  variant = "default",
  padding = "md",
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`fv-card min-w-0 rounded-panel ${VARIANT_CLASSES[variant]} ${PADDING_CLASSES[padding]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}

export default Card;
