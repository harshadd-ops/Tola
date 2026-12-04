"use client";

import { m, useReducedMotion } from "motion/react";
import { spring } from "@/lib/springs";

const PATHS = ["M2 10.5l4.2 4.2L15 5.5", "M10.6 14.1L19.3 5.5"] as const;

/**
 * Dual-signature cryptographic ticks: draws each signature with a crisp spring.
 * Turns Neo Paccha (`--tick-sealed`) when both signatures seal, with brushed 24K gold for 1-of-2.
 * Colour is never the only cue: the text label announces the state too.
 */
export function Ticks({
  count,
  showLabel = true,
  size = 18,
  waitingFor,
}: {
  count: 0 | 1 | 2;
  showLabel?: boolean;
  size?: number;
  waitingFor?: string;
}) {
  const reduced = useReducedMotion();
  const both = count === 2;
  const label = both
    ? "Both signed"
    : count === 1
      ? waitingFor
        ? `Waiting for ${waitingFor}`
        : "1 of 2 signed"
      : "Not signed";

  const strokeColor = (signed: boolean) => {
    if (!signed) return "var(--hairline-strong)";
    return both ? "var(--tick-sealed)" : "var(--tola-gold-ink)";
  };

  return (
    <span className="inline-flex items-center gap-1.5" data-testid="sig-ticks" data-count={count}>
      <span
        className="inline-flex rounded-full transition-shadow duration-300"
        style={{
          boxShadow: both
            ? "0 0 12px 2px color-mix(in oklab, var(--tick-sealed) 38%, transparent)"
            : "none",
        }}
        aria-hidden="true"
      >
        <svg width={size * 1.35} height={size} viewBox="0 0 22 20" fill="none">
          {PATHS.map((d, i) => {
            const signed = i < count;
            return (
              <m.path
                key={`${i}-${signed}-${both}`}
                d={d}
                stroke={strokeColor(signed)}
                strokeWidth={2.15}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: signed && !reduced ? 0 : 1 }}
                animate={{ pathLength: 1 }}
                transition={spring.snappy}
              />
            );
          })}
        </svg>
      </span>
      <span className={showLabel ? "" : "sr-only"}>
        <span
          className={`text-xs font-semibold ${
            both
              ? "text-[var(--paccha-text)]"
              : count === 1
                ? "text-[var(--tola-gold-ink)]"
                : "text-[var(--ink-3)]"
          }`}
        >
          {label}
        </span>
      </span>
    </span>
  );
}
