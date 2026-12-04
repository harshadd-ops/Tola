"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ListGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * 20px Velvet grouped ledger list container with crisp hairline dividers.
 */
export function ListGroup({ className, children, ...rest }: ListGroupProps) {
  return (
    <div
      className={cn(
        "overflow-clip rounded-[20px] border border-[var(--hairline)] bg-[var(--card)] divide-y divide-[var(--hairline)] shadow-[inset_0_1px_0_var(--top-edge-catch)]",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface ListRowProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  value?: React.ReactNode;
  delta?: React.ReactNode;
  deltaTone?: "paccha" | "gold" | "warn" | "danger" | "neutral";
  status?: React.ReactNode;
  showChevron?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
  "data-testid"?: string;
}

const DELTA_TONES = {
  paccha: "text-[var(--paccha-text)]",
  gold: "text-[var(--tola-gold-ink)]",
  warn: "text-[var(--orange-sunshine)]",
  danger: "text-[var(--danger-text)]",
  neutral: "text-[var(--ink-3)]",
} as const;

/**
 * 56px minimum-height ledger row with icon slot, title/subtitle, tabular value, and chevron.
 */
export function ListRow({
  icon,
  title,
  subtitle,
  value,
  delta,
  deltaTone = "paccha",
  status,
  showChevron,
  href,
  onClick,
  className,
  "data-testid": testId,
}: ListRowProps) {
  const isInteractive = Boolean(href || onClick);
  const shouldShowChevron = showChevron ?? isInteractive;

  const rowClasses = cn(
    "flex min-h-[56px] w-full items-center gap-3.5 px-4 py-3 text-left transition-[background-color] duration-150",
    isInteractive && "hover:bg-[var(--card-2)] active:bg-[var(--card-3)] no-underline",
    className,
  );

  const inner = (
    <>
      {icon ? (
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--card-2)] text-[var(--fg-2)]"
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-[var(--fg)]">{title}</span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-[12px] text-[var(--ink-3)]">{subtitle}</span>
        ) : null}
      </span>
      <span className="flex shrink-0 items-center gap-2.5">
        {status ? <span className="shrink-0">{status}</span> : null}
        {value !== undefined || delta !== undefined ? (
          <span className="flex flex-col items-end">
            {value !== undefined ? (
              <span className="num font-mono text-[14px] font-bold text-[var(--fg)]">{value}</span>
            ) : null}
            {delta !== undefined ? (
              <span className={cn("num text-[11px] font-semibold", DELTA_TONES[deltaTone])}>
                {delta}
              </span>
            ) : null}
          </span>
        ) : null}
        {shouldShowChevron ? (
          <ChevronRight
            size={16}
            strokeWidth={1.5}
            className="shrink-0 text-[var(--ink-3)]"
            aria-hidden="true"
          />
        ) : null}
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={rowClasses} data-testid={testId}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={rowClasses} data-testid={testId}>
        {inner}
      </button>
    );
  }

  return (
    <div className={rowClasses} data-testid={testId}>
      {inner}
    </div>
  );
}
