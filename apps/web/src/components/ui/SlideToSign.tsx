"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { project, rubberband } from "@/lib/springs";

export interface SlideToSignProps {
  label?: string;
  signedLabel?: string;
  signed?: boolean;
  disabled?: boolean;
  onSign: () => void;
  className?: string;
  "data-testid"?: string;
  "aria-label"?: string;
}

const THUMB_WIDTH = 52;
const TRACK_PADDING = 2;
const LOCK_THRESHOLD = 0.78;
const SPRING_SETTLE_TRANSITION = "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)";

interface DragMeta {
  startClientX: number;
  startOffset: number;
  moved: boolean;
  lastX: number;
  lastT: number;
  velocity: number;
}

/**
 * 0px NeoPOP tactile horizontal slide-to-sign track (56px height).
 * 100% ref-driven compositor drag (`translate3d` + `scaleX`) with zero React re-renders per frame,
 * Apple rubber-band over-travel, release velocity projection,
 * AND single-tap / Enter / Space keyboard confirmation (WCAG 2.2 AA 2.5.7 Dragging Movements).
 */
export function SlideToSign({
  label = "slide to co-sign",
  signedLabel = "co-signed · sealed",
  signed = false,
  disabled = false,
  onSign,
  className,
  "data-testid": testId,
  "aria-label": ariaLabel,
}: SlideToSignProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLButtonElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const maxTravelRef = useRef(0);
  const offsetXRef = useRef(0);
  const draggingRef = useRef(false);
  const dragMetaRef = useRef<DragMeta | null>(null);

  const measureTravel = useCallback((): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const travel = Math.max(0, el.clientWidth - THUMB_WIDTH - TRACK_PADDING * 2);
    maxTravelRef.current = travel;
    return travel;
  }, []);

  const applyCompositorState = useCallback(
    (x: number, travel: number, animate: boolean, isSigned: boolean, isDragging: boolean) => {
      offsetXRef.current = x;
      const progress = travel > 0 ? Math.min(1, Math.max(0, x / travel)) : isSigned ? 1 : 0;

      const thumb = thumbRef.current;
      if (thumb) {
        thumb.style.willChange = isDragging ? "transform" : "auto";
        thumb.style.transition = animate
          ? `${SPRING_SETTLE_TRANSITION}, box-shadow 120ms ease-out`
          : "none";
        thumb.style.transform = `translate3d(${x}px, 0, 0)`;
        thumb.style.boxShadow =
          isDragging || isSigned
            ? "0 0 0 0 var(--paccha-shadow)"
            : "3px 3px 0 0 var(--paccha-shadow)";
      }

      const fill = fillRef.current;
      if (fill) {
        fill.style.willChange = isDragging ? "transform" : "auto";
        fill.style.transition = animate ? SPRING_SETTLE_TRANSITION : "none";
        fill.style.transform = `scaleX(${progress})`;
      }

      const lbl = labelRef.current;
      if (lbl) {
        lbl.style.opacity = isSigned ? "1" : String(Math.max(0.25, 1 - progress * 0.9));
      }
    },
    [],
  );

  // Sync visual position when `signed` changes or container resizes
  useEffect(() => {
    const sync = () => {
      const travel = measureTravel();
      if (draggingRef.current) return;
      applyCompositorState(signed ? travel : 0, travel, true, signed, false);
    };

    sync();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [signed, measureTravel, applyCompositorState]);

  const commitSign = useCallback(() => {
    if (disabled || signed) return;
    const travel = maxTravelRef.current || measureTravel();
    draggingRef.current = false;
    dragMetaRef.current = null;
    applyCompositorState(travel, travel, true, true, false);
    onSign();
  }, [disabled, signed, measureTravel, applyCompositorState, onSign]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || signed) return;
    const travel = measureTravel();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    const now = performance.now();
    dragMetaRef.current = {
      startClientX: e.clientX,
      startOffset: offsetXRef.current,
      moved: false,
      lastX: e.clientX,
      lastT: now,
      velocity: 0,
    };
    applyCompositorState(offsetXRef.current, travel, false, false, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || !dragMetaRef.current || disabled || signed) return;
    const meta = dragMetaRef.current;
    const travel = maxTravelRef.current;
    const delta = e.clientX - meta.startClientX;
    if (Math.abs(delta) > 6) {
      meta.moved = true;
    }

    const now = performance.now();
    const dt = now - meta.lastT;
    if (dt > 0) {
      const instantVelocity = ((e.clientX - meta.lastX) / dt) * 1000;
      meta.velocity = meta.velocity * 0.4 + instantVelocity * 0.6;
      meta.lastX = e.clientX;
      meta.lastT = now;
    }

    const raw = meta.startOffset + delta;
    let clamped = raw;
    if (raw < 0) {
      clamped = rubberband(raw, 48, 0.35);
    } else if (raw > travel) {
      clamped = travel + rubberband(raw - travel, 48, 0.35);
    }

    applyCompositorState(clamped, travel, false, false, true);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || !dragMetaRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const meta = dragMetaRef.current;
    const travel = maxTravelRef.current;
    const currentX = offsetXRef.current;
    const projectedX = currentX + project(meta.velocity, 0.99);
    const wasTap = !meta.moved;
    const reachedLock =
      travel > 0 &&
      (currentX / travel >= LOCK_THRESHOLD ||
        (meta.velocity > 180 && projectedX / travel >= LOCK_THRESHOLD));

    draggingRef.current = false;
    dragMetaRef.current = null;

    if (wasTap || reachedLock) {
      commitSign();
    } else {
      applyCompositorState(0, travel, true, false, false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || signed) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      commitSign();
    }
  };

  return (
    <div
      ref={trackRef}
      data-testid={testId}
      data-signed={signed ? "true" : "false"}
      className={cn(
        "relative flex h-14 min-h-[56px] w-full items-center overflow-clip rounded-none border-[1.5px] border-[var(--pop-border)] bg-[var(--card-2)] select-none",
        signed && "border-[var(--paccha-border)] bg-[var(--vault-bg)]",
        disabled && "opacity-45",
        className,
      )}
    >
      {/* Compositor-only progress fill sweep (scaleX from left, zero width reflow) */}
      <div
        ref={fillRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-left bg-[var(--vault-bg)]"
        style={{
          transform: signed ? "scaleX(1)" : "scaleX(0)",
        }}
      />

      {/* Centered track label */}
      <span
        ref={labelRef}
        className={cn(
          "pointer-events-none relative z-10 w-full px-16 text-center font-sans text-[13px] font-bold tracking-[0.06em] uppercase transition-opacity duration-150",
          signed ? "text-[var(--paccha-text)]" : "text-[var(--fg-2)]",
        )}
      >
        {signed ? signedLabel : label}
      </span>

      {/* 0px NeoPOP extruded draggable / single-tap thumb */}
      <button
        ref={thumbRef}
        type="button"
        disabled={disabled || signed}
        aria-label={ariaLabel ?? (signed ? signedLabel : `${label} (slide or tap to confirm)`)}
        data-neopop-variant="paccha"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        style={{
          width: THUMB_WIDTH,
          boxShadow: signed ? "0 0 0 0 var(--paccha-shadow)" : "3px 3px 0 0 var(--paccha-shadow)",
        }}
        className={cn(
          "absolute top-[2px] left-[2px] z-20 flex h-[48px] items-center justify-center rounded-none border-[1.5px] border-[var(--paccha-border)] bg-[var(--neo-paccha)] text-[var(--paccha-ink)] touch-none",
          !disabled && !signed && "cursor-grab active:cursor-grabbing",
        )}
      >
        {signed ? (
          <Check size={20} strokeWidth={2.25} aria-hidden="true" />
        ) : (
          <ChevronRight size={20} strokeWidth={2.25} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
