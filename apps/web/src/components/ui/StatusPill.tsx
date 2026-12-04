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
  sealed: "bg-[var(--vault-bg)] text-[var(--paccha-text)] border-[var(--paccha-border)]/45",
  gold: "bg-[var(--gold-bg)] text-[var(--tola-gold-ink)] border-[var(--tola-gold-border)]/45",
  live: "bg-[var(--freeze-bg)] text-[var(--orange-sunshine)] border-[var(--orange-sunshine)]/40",
  danger: "bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger)]/40",
  assay: "bg-[var(--assay-bg)] text-[var(--assay-blue)] border-[var(--assay-blue)]/40",
  neutral: "bg-[var(--card-3)] text-[var(--fg-2)] border-[var(--hairline-strong)]",
};

/**
 * High-contrast semantic badge pill.
 * Live pulse dot is rendered ONLY when `pulse` is explicitly true (live hardware telemetry).
 * Use `multiline` for longer verification/status explanations that need clean wrapping.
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
        "inline-flex gap-1.5 border font-sans text-[11px] font-bold",
        multiline
          ? "h-auto min-h-[32px] items-start rounded-[10px] px-3 py-1.5 text-left leading-snug tracking-normal normal-case whitespace-normal"
          : "h-6 items-center rounded-full px-2.5 leading-none tracking-[0.12em] uppercase whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
      {...rest}
    >
      {pulse ? (
        <span
          className={cn(
            "animate-pulse-dot inline-block size-1.5 shrink-0 rounded-full bg-current",
            multiline && "mt-1.5",
          )}
          aria-hidden="true"
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}
