"use client";

import { useState } from "react";
import { Chip } from "@heroui/react";
import { Check, CircleDashed, Link } from "@gravity-ui/icons";

/** Dashed "Simulated" chip: every mocked surface carries one (DEMO_SPEC SC-7, DESIGN §4.2). */
export function SimChip({ children = "Simulated", testId }: { children?: React.ReactNode; testId?: string }) {
  return (
    <Chip size="sm" variant="tertiary" className="chip--sim" data-testid={testId}>
      <CircleDashed width={12} height={12} />
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}

/** Short hash with native hover title + click-to-copy / expand full SHA-256 digest (no nested-interactive). */
export function HashChip({ hash, label }: { hash: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const short = `#${hash.slice(0, 4)}…${hash.slice(-3)}`;

  const copy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(hash);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={copy}
      title={`SHA-256: ${hash} (click to copy)`}
      aria-label={`Copy SHA-256 hash ${label ? `${label} ` : ""}${short}`}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-2)] px-2.5 py-1 font-mono text-xs text-[var(--ink-2)] transition-colors hover:bg-[var(--bg-3)] hover:text-[var(--ink)]"
    >
      {copied ? <Check width={12} height={12} className="text-[var(--variance-ok)]" /> : <Link width={12} height={12} />}
      <span>{copied ? `Copied ${short}` : label ? `${label} ${short}` : short}</span>
    </button>
  );
}

/** "cached" / "template" pill for AI and voice surfaces served from the seed (DEMO_SPEC §7). */
export function SourcePill({ source }: { source: "cached" | "live" | "template" }) {
  return (
    <Chip size="sm" variant="tertiary" className="chip--sim font-mono">
      <Chip.Label>{source}</Chip.Label>
    </Chip>
  );
}
