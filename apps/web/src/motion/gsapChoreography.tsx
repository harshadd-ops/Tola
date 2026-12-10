"use client";

/**
 * Unified GSAP (`useGSAP` + `ScrollTrigger` + `gsap.matchMedia`) & Shared-Element Gram Flight.
 * Automatically disabled under `prefers-reduced-motion: reduce`.
 */
import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CheckCheck } from "lucide-react";
import { m } from "motion/react";
import { StatusPill, VelvetCard } from "@/components/ui";
import { spring } from "@/lib/springs";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface PipelineStepCard {
  index: string;
  step: string;
  title: string;
  metric: string;
  detail: string;
  tone?: "gold" | "sealed";
}

const DEFAULT_STEPS: readonly PipelineStepCard[] = [
  {
    index: "01",
    step: "issue · 10 sec",
    title: "weigh on the scale, never type a gram",
    metric: "40.000 g + QR",
    detail:
      "Put gold on your existing shop balance. Tola auto-fills the weight, prints a QR GST Rule 55 transit slip, and sends a voice receipt to your karigar.",
    tone: "gold",
  },
  {
    index: "02",
    step: "work & return · 10 sec",
    title: "spoken in his language, auto-calculated back",
    metric: "VOICE + SCALE",
    detail:
      "Rafiq hears the receipt in Bengali, Hindi, or Kannada and taps Haan. On return, weighing the piece and scrap calculates fine gold and wastage instantly.",
    tone: "sealed",
  },
  {
    index: "03",
    step: "weekly check · 99% / 1%",
    title: "normal orders auto-clear; rare rework stays calm",
    metric: "ZERO AI MATH",
    detail:
      "99% of orders within norm clear in one tap. On the rare 1% rework exception, a neutral voice note lets both sides agree in 15 seconds — no month-end fights.",
    tone: "gold",
  },
  {
    index: "04",
    step: "settle, ca & passport",
    title: "1-click upi pay, ca gst draft, and a free credit file",
    metric: "FREE PASSPORT",
    detail:
      "Both approve one weekly statement for instant UPI labour pay and CA-ready ITC-04 drafts, while daily history builds the karigar's Work Passport for 5% bank loans.",
    tone: "sealed",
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
        className="h-[2px] w-full overflow-clip bg-[var(--hairline)]"
      >
        <div className="pipeline-progress-line h-full w-full bg-[var(--tola-gold)]" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((item) => (
          <VelvetCard
            key={item.index}
            as="article"
            variant="default"
            padding="md"
            className="pipeline-step-card flex min-w-0 flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-3)]">
                  <span className="num font-mono font-bold text-[var(--tola-gold-ink)]">{item.index}</span>
                  <span>{item.step}</span>
                </span>
                <StatusPill tone={item.tone ?? "gold"}>{item.metric}</StatusPill>
              </div>
              <h3 className="text-[16px] leading-snug font-semibold tracking-tight text-[var(--fg)]">
                {item.title}
              </h3>
              <p className="text-[13.5px] leading-relaxed text-[var(--fg-2)]">{item.detail}</p>
            </div>
          </VelvetCard>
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
      className="inline-flex items-center gap-2 rounded-full border border-[var(--gold-hairline)] bg-[var(--gold-bg)] px-3.5 py-1.5 text-sm font-medium text-[var(--tola-gold-ink)]"
      style={
        sealed
          ? { boxShadow: "0 0 0 1px var(--tola-gold-border), 0 0 18px 1px var(--gold-halo)" }
          : undefined
      }
    >
      <span className="num font-mono font-semibold">{weightGramsText}</span>
      <span className="num font-mono text-xs opacity-80">{finenessPpt} ppt</span>
      {sealed ? (
        <span className="inline-flex items-center text-[var(--paccha-text)]">
          <CheckCheck className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
          <span className="sr-only">Dual signed</span>
        </span>
      ) : null}
    </m.div>
  );
}
