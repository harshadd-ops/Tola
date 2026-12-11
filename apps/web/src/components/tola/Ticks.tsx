"use client";

import { m, useReducedMotion } from "motion/react";
import { spring } from "@/lib/springs";

// Clean, well-spaced double-check geometry: zero collision, crisp 1.75px precision stroke.
const CHECK_1 = "M2.5 8.6L6.4 12.5L14.2 4.2";
const CHECK_2 = "M10.4 11.3L11.7 12.5L19.8 4.2";
const PATHS = [CHECK_1, CHECK_2] as const;

/**
 * Dual-signature verification ticks: clean, uncrowded, zero glow halos.
 * Draws each signature with an Apple critically damped spring (`spring.snappy`).
 * Colour is never the only cue: the accessible label always announces the exact state.
 */
export function Ticks({
  count,
  showLabel = true,
  size = 16,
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
    return both ? "var(--paccha-text)" : "var(--tola-gold-ink)";
  };

  return (
    <span className="inline-flex items-center gap-2" data-testid="sig-ticks" data-count={count}>
      <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
        <svg
          width={Math.round(size * 1.4)}
          height={size}
          viewBox="0 0 22 16"
          fill="none"
          className="overflow-visible"
        >
          {PATHS.map((d, i) => {
            const signed = i < count;
            return (
              <m.path
                key={`${i}-${signed}-${both}`}
                d={d}
                stroke={strokeColor(signed)}
                strokeWidth={1.75}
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
          className={`text-[12px] font-medium tracking-[0.01em] ${
            both
              ? "text-[var(--fg)]"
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
