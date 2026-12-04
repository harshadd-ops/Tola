"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface SlantedTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

export interface SlantedTabsProps<T extends string = string> {
  items: readonly SlantedTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  "data-testid"?: string;
}

/**
 * Architectural 45-degree beveled folder-tab switcher with full WAI-ARIA keyboard navigation.
 */
export function SlantedTabs<T extends string = string>({
  items,
  value,
  onChange,
  ariaLabel = "Ledger views",
  className,
  "data-testid": testId,
}: SlantedTabsProps<T>) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) return;
    let nextIndex = index;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % items.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = items.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextItem = items[nextIndex];
    if (nextItem) {
      onChange(nextItem.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-testid={testId}
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1 border-b border-[var(--hairline-strong)] pb-0",
        className,
      )}
    >
      {items.map((item, idx) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              "slanted-tab inline-flex min-h-[44px] items-center gap-2 px-5 py-2 text-[11px] font-bold tracking-[0.14em] uppercase select-none transition-[background-color,color,border-color,scale] duration-150 ease-out active:scale-[0.98] sm:min-h-[40px]",
              selected
                ? "bg-[var(--tola-gold)] text-[#0d0d0f]"
                : "bg-[var(--card-2)] text-[var(--fg-2)] hover:bg-[var(--card-3)] hover:text-[var(--fg)]",
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span
                className={cn(
                  "num inline-flex min-w-[18px] items-center justify-center px-1 py-0.5 font-mono text-[10px] leading-none font-bold",
                  selected
                    ? "bg-[#0d0d0d]/15 text-[#0d0d0d]"
                    : "bg-[var(--card-3)] text-[var(--ink-3)]",
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
