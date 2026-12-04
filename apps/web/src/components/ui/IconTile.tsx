"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface IconTileProps {
  icon: React.ReactNode;
  label: string;
  badge?: string | number;
  active?: boolean;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  "data-testid"?: string;
  "aria-label"?: string;
}

/**
 * Circular 64x64px tactile dark vault app tile with optional Neo Paccha count badge.
 */
export function IconTile({
  icon,
  label,
  badge,
  active = false,
  href,
  onClick,
  disabled = false,
  className,
  "data-testid": testId,
  "aria-label": ariaLabel,
}: IconTileProps) {
  const circleClasses = cn(
    "relative flex size-16 items-center justify-center rounded-full transition-[background-color,color,border-color,scale] duration-120 ease-out",
    "bg-[var(--card-3)] text-[var(--fg)] border border-[var(--hairline-strong)]",
    "shadow-[inset_0_1px_0_var(--top-edge-catch)]",
    "group-hover:border-[var(--tola-gold-border)] group-active:scale-[0.94]",
    active && "border-[var(--neo-paccha)] bg-[var(--vault-bg)] text-[var(--paccha-text)]",
    disabled && "opacity-45",
  );

  const inner = (
    <>
      <span className={circleClasses}>
        <span className="inline-flex size-6 items-center justify-center" aria-hidden="true">
          {icon}
        </span>
        {badge !== undefined && badge !== null && badge !== "" ? (
          <span
            className="num absolute -top-1 -right-1 inline-flex min-w-[20px] items-center justify-center rounded-full border border-[var(--paccha-border)] bg-[var(--neo-paccha)] px-1.5 py-0.5 text-[10px] leading-none font-extrabold text-[var(--paccha-ink)]"
            aria-label={`${badge} pending`}
          >
            {badge}
          </span>
        ) : null}
      </span>
      <span className="max-w-[84px] text-center text-[12px] leading-tight font-medium text-[var(--fg-2)] lowercase transition-colors duration-150 group-hover:text-[var(--fg)]">
        {label}
      </span>
    </>
  );

  const rootClasses = cn(
    "group inline-flex min-h-[56px] min-w-[64px] flex-col items-center gap-2 select-none no-underline",
    disabled && "pointer-events-none",
    className,
  );

  if (href) {
    return (
      <Link
        href={href}
        className={rootClasses}
        aria-label={ariaLabel ?? label}
        aria-disabled={disabled || undefined}
        data-testid={testId}
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      aria-pressed={active || undefined}
      data-testid={testId}
      className={rootClasses}
    >
      {inner}
    </button>
  );
}
