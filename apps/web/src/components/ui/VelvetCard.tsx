import React from "react";
import { cn } from "@/lib/utils";

export type VelvetCardVariant = "default" | "raised" | "glass" | "gold" | "grid";
export type VelvetCardPadding = "none" | "sm" | "md" | "lg";

export interface VelvetCardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: VelvetCardVariant;
  padding?: VelvetCardPadding;
  as?: "div" | "section" | "article" | "aside";
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<VelvetCardVariant, string> = {
  default:
    "bg-[var(--card)] border border-[var(--hairline)] shadow-[inset_0_1px_0_var(--top-edge-catch)]",
  raised:
    "bg-[var(--card-2)] border border-[var(--hairline-strong)] shadow-[inset_0_1px_0_var(--top-edge-catch)]",
  glass: "velvet-glass",
  gold: "bg-[var(--card-2)] border border-[var(--hairline-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
  grid: "bg-[var(--card)] vault-grid border border-[var(--hairline-strong)] shadow-[inset_0_1px_0_var(--top-edge-catch)]",
};

const PADDING_CLASSES: Record<VelvetCardPadding, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

/**
 * Clean 12px CRED-style architectural container with neutral 1px hairlines (zero colored box borders).
 */
export function VelvetCard({
  variant = "default",
  padding = "md",
  as: Tag = "div",
  className,
  children,
  ...rest
}: VelvetCardProps) {
  return (
    <Tag
      className={cn(
        "relative rounded-[12px] text-[var(--fg)] transition-[border-color,background-color] duration-200",
        VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
