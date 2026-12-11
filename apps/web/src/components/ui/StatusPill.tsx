import React from "react";
import { cn } from "@/lib/utils";

export type StatusPillTone = "sealed" | "gold" | "live" | "danger" | "assay" | "neutral";

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: StatusPillTone;
  pulse?: boolean;
  multiline?: boolean;
  children: React.ReactNode;
}

const TONE_CLASSES: Record<StatusPillTone, string> = {
  sealed: "bg-[var(--card-2)] text-[var(--fg)] border-[var(--hairline-strong)]",
  gold: "bg-[var(--card-2)] text-[var(--tola-gold-ink)] border-[var(--hairline-strong)]",
  live: "bg-[var(--card-2)] text-[var(--fg)] border-[var(--hairline-strong)]",
  danger: "bg-[var(--card-2)] text-[var(--danger-text)] border-[var(--hairline-strong)]",
  assay: "bg-[var(--card-2)] text-[var(--fg-2)] border-[var(--hairline-strong)]",
  neutral: "bg-[var(--card-2)] text-[var(--fg-2)] border-[var(--hairline-strong)]",
};

const DOT_CLASSES: Record<StatusPillTone, string> = {
  sealed: "bg-[var(--paccha-text)]",
  gold: "bg-[var(--tola-gold-ink)]",
  live: "bg-[var(--orange-sunshine)]",
  danger: "bg-[var(--danger-text)]",
  assay: "bg-[var(--fg-2)]",
  neutral: "bg-[var(--ink-3)]",
};

/**
 * Clean CRED-minimalist status label: neutral surface, 1px neutral hairline,
 * zero colored pill backgrounds on text. Semantic state is carried by a crisp 5px dot & text tone.
 */
export function StatusPill({
  tone = "neutral",
  pulse = false,
  multiline = false,
  className,
  children,
  ...rest
}: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex gap-1.5 border font-sans text-[11.5px] font-medium tracking-[0.015em]",
        multiline
          ? "h-auto min-h-[32px] items-start rounded-[8px] px-3 py-1.5 text-left leading-snug whitespace-normal"
          : "h-6 items-center rounded-[6px] px-2.5 leading-none whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
      {...rest}
    >
      {tone !== "neutral" || pulse ? (
        <span
          className={cn(
            "inline-block size-1.5 shrink-0 rounded-full",
            DOT_CLASSES[tone],
            pulse && "animate-pulse-dot",
            multiline && "mt-1.5",
          )}
          aria-hidden="true"
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}
