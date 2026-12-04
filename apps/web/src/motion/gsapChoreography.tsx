"use client";

/**
 * Unified GSAP (`useGSAP` + `ScrollTrigger` + `gsap.matchMedia`) & Shared-Element Gram Flight (`CP-08-4`).
 *
 * Strict Separation of Duties:
 *   - `LedgerPipelineScrollSection`: Runs ONLY on Persuade landing (`/`), scoped to `containerRef`,
 *     using `autoAlpha` & `y` transforms only (`gsap-performance`), automatically disabled under
 *     `prefers-reduced-motion: reduce` via `gsap.matchMedia()` (`accessible-animation`).
 *   - `GramFlightChip`: Shared-layout `layoutId` + 600ms gold halo + optional 12ms haptic tap (`apple-design` §13).
 */
import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { m } from "motion/react";
import { spring } from "@/lib/springs";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface PipelineStepCard {
  step: string;
  title: string;
  metric: string;
  detail: string;
}

const DEFAULT_STEPS: readonly PipelineStepCard[] = [
  {
    step: "1 · Scale & Zero-Pan Lock",
    title: "Weighed in integer milligrams, never typed",
    metric: "40.000 g · ST,GS",
    detail: "Stamped Class II (d = 1 mg) RS-232, USB-OTG, BLE, or 5-frame LiteRT 7-segment optical lock.",
  },
  {
    step: "2 · Vernacular Voice & Dual Ed25519",
    title: "Spoken in Bengali, signed by both hands",
    metric: "2 / 2 Ed25519",
    detail: "Sarvam Bulbul reads every gram aloud; Instant QR Rule 55 Safe-Transit Pass shields outbound gold.",
  },
  {
    step: "3 · Rust Hash Chain & ADK Mediation",
    title: "Append-only proof, neutral variance audit",
    metric: "SHA-256 · JCS",
    detail: "Unicode NFC + RFC 8785 canonical chain verified in 39.6 KB browser WASM; AI never touches math.",
  },
  {
    step: "4 · UPI Settlement & Work Passport",
    title: "Dispute insurance for the shop, credit for the artisan",
    metric: "5% PM Vishwakarma",
    detail: "Dual-approved SAC 9988 / unregistered settlement + consented Tier-A Work Passport for co-op banks.",
  },
];

export function LedgerPipelineScrollSection({
  steps = DEFAULT_STEPS,
}: {
  steps?: readonly PipelineStepCard[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          allowMotion: "(prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          if (!ctx.conditions?.allowMotion) return;

          gsap.from(".pipeline-step-card", {
            y: 22,
            autoAlpha: 0,
            duration: 0.55,
            stagger: 0.1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 82%",
              toggleActions: "play none none none",
            },
          });

          gsap.fromTo(
            ".pipeline-progress-line",
            { scaleX: 0, transformOrigin: "left center" },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: containerRef.current,
                start: "top 75%",
                end: "bottom 55%",
                scrub: 0.4,
              },
            },
          );
        },
      );
      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div ref={containerRef} className="relative flex flex-col gap-6">
      <div
        aria-hidden="true"
        className="h-[2px] w-full overflow-hidden rounded-full bg-[var(--hairline)]"
      >
        <div className="pipeline-progress-line h-full w-full bg-[var(--gold-line)] will-change-transform" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((item) => (
          <article
            key={item.step}
            className="pipeline-step-card flex flex-col justify-between gap-4 rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--card)] p-5"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--ink-3)]">{item.step}</span>
                <span className="tabular-gram rounded-full border border-[var(--gold-200)] bg-[var(--gold-50)] px-2 py-0.5 text-[11px] font-medium text-[var(--gold-deep)]">
                  {item.metric}
                </span>
              </div>
              <h3 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--ink-3)]">{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function GramFlightChip({
  weightGramsText,
  finenessPpt = 916,
  sealed = false,
  layoutId = "gram-flight",
}: {
  weightGramsText: string;
  finenessPpt?: number;
  sealed?: boolean;
  layoutId?: string;
}) {
  return (
    <m.div
      layoutId={layoutId}
      transition={spring.default}
      onLayoutAnimationComplete={() => {
        if (sealed && typeof navigator !== "undefined" && "vibrate" in navigator) {
          try {
            navigator.vibrate?.(12);
          } catch {
            // Ignore unsupported desktop browsers
          }
        }
      }}
      className="inline-flex items-center gap-2 rounded-full border border-[var(--border-gold)] bg-[var(--gold-50)] px-3.5 py-1.5 text-sm font-medium text-[var(--gold-deep)]"
      style={
        sealed
          ? { boxShadow: "0 0 0 1px var(--gold-line), 0 0 18px 1px var(--gold-halo)" }
          : undefined
      }
    >
      <span className="tabular-gram font-semibold">{weightGramsText}</span>
      <span className="tabular-gram text-xs opacity-80">{finenessPpt} ‰</span>
      {sealed ? (
        <span aria-label="Dual signed" className="text-xs font-semibold text-[var(--tick-sealed)]">
          ✓✓
        </span>
      ) : null}
    </m.div>
  );
}
