"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleDashed, Copy } from "lucide-react";

/** Dashed "Simulated" chip: every mocked surface carries one (DEMO_SPEC SC-7, DESIGN §4.2). */
export function SimChip({ children = "Simulated", testId }: { children?: React.ReactNode; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className="inline-flex h-6 items-center gap-1.5 rounded-full border border-dashed border-[var(--orange-sunshine)]/60 bg-[var(--freeze-bg)] px-2.5 font-mono text-[11px] leading-none font-semibold tracking-[0.06em] text-[var(--orange-sunshine)] uppercase whitespace-nowrap"
    >
      <CircleDashed size={12} strokeWidth={1.75} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

/** Short hash with native hover title + click-to-copy full SHA-256 digest (no nested-interactive). */
export function HashChip({ hash, label }: { hash: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const short = `#${hash.slice(0, 4)}…${hash.slice(-3)}`;
  const idleText = label ? `${label} ${short}` : short;
  const copiedText = `Copied ${short}`;

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(hash);
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setCopied(true);
    timerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={copy}
      title={`SHA-256: ${hash} (click to copy)`}
      aria-label={`Copy SHA-256 hash ${label ? `${label} ` : ""}${short}`}
      className={`num inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-[background-color,border-color,scale] duration-120 ease-out active:scale-[0.97] sm:min-h-[32px] sm:px-2.5 ${
        copied
          ? "border-[var(--paccha-border)] bg-[var(--vault-bg)] text-[var(--paccha-text)]"
          : "border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg-2)] hover:border-[var(--tola-gold-border)] hover:text-[var(--fg)]"
      }`}
    >
      {copied ? (
        <Check size={12} strokeWidth={2.25} aria-hidden="true" className="shrink-0" />
      ) : (
        <Copy size={11} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-[var(--tola-gold-ink)]" />
      )}
      <span className="inline-grid text-left">
        <span className={`col-start-1 row-start-1 ${copied ? "invisible" : "visible"}`} aria-hidden={copied || undefined}>
          {idleText}
        </span>
        <span className={`col-start-1 row-start-1 ${copied ? "visible" : "invisible"}`} aria-hidden={!copied || undefined}>
          {copiedText}
        </span>
      </span>
    </button>
  );
}

/** "cached" / "live" / "template" pill for AI and voice surfaces served from the seed (DEMO_SPEC §7). */
export function SourcePill({ source }: { source: "cached" | "live" | "template" }) {
  const isLive = source === "live";
  return (
    <span
      className={`inline-flex h-5 items-center rounded-full border px-2 font-mono text-[10px] leading-none font-bold tracking-[0.1em] uppercase ${
        isLive
          ? "border-[var(--paccha-border)]/50 bg-[var(--vault-bg)] text-[var(--paccha-text)]"
          : "border-dashed border-[var(--pop-border)] bg-[var(--card-3)] text-[var(--ink-3)]"
      }`}
    >
      {source}
    </span>
  );
}
