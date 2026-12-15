"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TolaSelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface TolaSelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly TolaSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  size?: "md" | "sm";
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  "data-testid"?: string;
}

/**
 * Custom CRED-NeoPOP / Velvet dropdown with native <select> parity for labels, forms & tests.
 * - Closed trigger: sharp NeoPOP border + tactile gold hover shadow + guaranteed non-overlapping ellipsis text.
 * - Open listbox: Obsidian / Alabaster card with 5px NeoPOP gold shadow, mono optgroup headers & gold active check.
 */
export function TolaSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  ariaLabel,
  size = "md",
  fullWidth = true,
  disabled = false,
  className,
  buttonClassName,
  menuClassName,
  "data-testid": testId,
}: TolaSelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const groupedSections = useMemo(() => {
    const sections: Array<{ group: string | null; items: Array<{ opt: TolaSelectOption; index: number }> }> = [];
    const byGroup = new Map<string | null, Array<{ opt: TolaSelectOption; index: number }>>();
    options.forEach((opt, index) => {
      const key = opt.group ?? null;
      let bucket = byGroup.get(key);
      if (!bucket) {
        bucket = [];
        byGroup.set(key, bucket);
        sections.push({ group: key, items: bucket });
      }
      bucket.push({ opt, index });
    });
    return sections;
  }, [options]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggleOpen = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const curIdx = options.findIndex((o) => o.value === value && !o.disabled);
        setHighlightedIdx(curIdx >= 0 ? curIdx : options.findIndex((o) => !o.disabled));
      }
      return next;
    });
  };

  const commitValue = (nextVal: string) => {
    onChange(nextVal);
    setOpen(false);
  };

  const handleButtonKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const curIdx = options.findIndex((o) => o.value === value && !o.disabled);
        setHighlightedIdx(curIdx >= 0 ? curIdx : 0);
        return;
      }
      const delta = e.key === "ArrowDown" ? 1 : -1;
      if (options.length === 0) return;
      let nextIdx = highlightedIdx;
      for (let i = 0; i < options.length; i++) {
        nextIdx = (nextIdx + delta + options.length) % options.length;
        if (!options[nextIdx]?.disabled) {
          setHighlightedIdx(nextIdx);
          break;
        }
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (open && highlightedIdx >= 0 && options[highlightedIdx] && !options[highlightedIdx].disabled) {
        e.preventDefault();
        commitValue(options[highlightedIdx].value);
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className={cn("relative min-w-0", fullWidth ? "w-full" : "w-auto", className)}
      data-testid={testId ? `${testId}-root` : undefined}
    >
      {/* sr-only native <select> preserves <label htmlFor>, form semantics & Testing Library fireEvent.change */}
      <select
        id={id}
        value={value}
        disabled={disabled}
        tabIndex={-1}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
      >
        {groupedSections.map((sec) =>
          sec.group ? (
            <optgroup key={sec.group} label={sec.group}>
              {sec.items.map(({ opt }) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
          ) : (
            sec.items.map(({ opt }) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          ),
        )}
      </select>

      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        disabled={disabled}
        onClick={toggleOpen}
        onKeyDown={handleButtonKeyDown}
        data-testid={testId ?? `${id}-trigger`}
        data-open={open ? "true" : "false"}
        className={cn(
          "tola-select-trigger num flex min-w-0 items-center justify-between gap-2.5 rounded-[12px] border-[1.5px] border-[var(--pop-border)] bg-[var(--card-2)] px-3.5 text-left font-sans font-semibold text-[var(--fg)] shadow-[inset_0_1px_0_var(--top-edge-catch)] transition-[border-color,background-color,box-shadow,transform] duration-150 focus-visible:border-[var(--tola-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-45",
          size === "sm" ? "h-11 text-base sm:text-sm" : "h-12 text-base sm:text-sm",
          fullWidth ? "w-full" : "w-full sm:w-auto sm:min-w-[260px]",
          open &&
            "border-[var(--tola-gold)] bg-[var(--card-3)] shadow-[3px_3px_0_0_var(--tola-gold-shadow)]",
          buttonClassName,
        )}
      >
        <span className="min-w-0 flex-1 truncate text-left">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          strokeWidth={2.25}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-[var(--tola-gold-ink)] transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ?? "Options"}
          className={cn(
            "tola-select-menu absolute right-0 left-0 z-50 mt-2 max-h-72 overflow-y-auto rounded-[12px] border-[1.5px] border-[var(--pop-border)] bg-[var(--card)] p-1.5 shadow-[5px_5px_0_0_var(--tola-gold-shadow),0_20px_44px_-12px_rgba(0,0,0,0.55)]",
            menuClassName,
          )}
        >
          {groupedSections.map((sec, sIdx) => (
            <div key={sec.group ?? `sec-${sIdx}`} className={cn(sIdx > 0 && "mt-1 border-t border-[var(--hairline)] pt-1")}>
              {sec.group && (
                <div className="px-2.5 pt-1.5 pb-1 font-mono text-[10px] font-bold tracking-[0.1em] text-[var(--tola-gold-ink)] uppercase">
                  {sec.group}
                </div>
              )}
              {sec.items.map(({ opt, index }) => {
                const isSelected = opt.value === value;
                const isHighlighted = index === highlightedIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightedIdx(index)}
                    onClick={() => !opt.disabled && commitValue(opt.value)}
                    className={cn(
                      "num flex w-full items-center justify-between gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-sm font-semibold transition-colors",
                      isSelected
                        ? "bg-[var(--tola-gold)] font-bold text-[var(--text-on-gold)]"
                        : isHighlighted
                          ? "bg-[var(--card-3)] text-[var(--fg)]"
                          : "text-[var(--fg)] hover:bg-[var(--card-2)]",
                      opt.disabled && "cursor-not-allowed opacity-45",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {isSelected && (
                      <Check
                        size={14}
                        strokeWidth={2.75}
                        aria-hidden="true"
                        className="shrink-0 text-[var(--text-on-gold)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
