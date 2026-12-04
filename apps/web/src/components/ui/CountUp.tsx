"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface CountUpProps {
  value: number;
  decimals?: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  className?: string;
}

/**
 * 900ms ease-out tabular counter triggered once when entering the viewport.
 * Writes directly to DOM `textContent` inside rAF (zero React re-renders per frame)
 * and honors `prefers-reduced-motion` by displaying the final value immediately.
 */
export function CountUp({
  value,
  decimals = 0,
  durationMs = 900,
  prefix = "",
  suffix = "",
  locale = "en-IN",
  className,
}: CountUpProps) {
  const prefersReducedMotion = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);

  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    [locale, decimals],
  );

  const finalText = `${prefix}${formatter.format(value)}${suffix}`;

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      el.textContent = finalText;
      return;
    }

    let rafId = 0;

    const run = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const t0 = performance.now();

      const tick = (now: number) => {
        const elapsed = now - t0;
        const t = Math.min(1, elapsed / durationMs);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - t, 3);
        const current = t < 1 ? value * eased : value;
        if (spanRef.current) {
          spanRef.current.textContent = `${prefix}${formatter.format(current)}${suffix}`;
        }
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };

      el.textContent = `${prefix}${formatter.format(0)}${suffix}`;
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, durationMs, prefix, suffix, formatter, finalText, prefersReducedMotion]);

  return (
    <span ref={spanRef} className={cn("num", className)}>
      {finalText}
    </span>
  );
}
