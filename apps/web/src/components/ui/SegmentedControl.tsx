"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  ariaLabel?: string;
}

export interface SegmentedControlProps<T extends string = string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
  "data-testid"?: string;
}

/**
 * High-contrast dark track segmented control (`999 / 916 / 750`, locale, or view filter).
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel = "Filter options",
  size = "md",
  fullWidth = false,
  className,
  "data-testid": testId,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      data-testid={testId}
      className={cn(
        "inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--card-3)] p-1",
        fullWidth && "flex w-full",
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={opt.ariaLabel}
            onClick={() => onChange(opt.value)}
            className={cn(
              "num relative inline-flex items-center justify-center rounded-full font-sans font-bold whitespace-nowrap select-none transition-[background-color,color,border-color,scale] duration-150 ease-out active:scale-[0.97]",
              size === "sm"
                ? "min-h-[44px] px-3 text-[12px] sm:min-h-[34px]"
                : "min-h-[44px] px-4 text-[13px] sm:min-h-[40px]",
              fullWidth && "flex-1",
              selected
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-xs"
                : "text-[var(--fg-2)] hover:text-[var(--fg)]",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
