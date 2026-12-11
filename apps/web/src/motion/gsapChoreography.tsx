"use client";

/**
 * Unified GSAP (`useGSAP` + `ScrollTrigger` + `gsap.matchMedia`) & Interactive Flow Step Cards.
 * Automatically disabled under `prefers-reduced-motion: reduce`.
 */
import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, CheckCheck } from "lucide-react";
import { m } from "motion/react";
import { StatusPill, VelvetCard } from "@/components/ui";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface PipelineStepCard {
  index: string;
  step: string;
  title: string;
  metric: string;
  detail: string;
  stageStep: string;
  sampleLine: string;
  tone?: "gold" | "sealed";
}

const DEFAULT_STEPS: readonly PipelineStepCard[] = [
  {
    index: "01",
    step: "Issue (10 sec)",
    title: "Weigh on the scale, never type a gram",
    metric: "40.000 g + QR",
    detail:
      "Put gold on your existing shop balance. Tola auto-fills the weight, prints a QR GST Rule 55 transit slip, and sends a voice receipt to your karigar.",
    stageStep: "S01",
    sampleLine: "R55-0014-SHETTY issued on counter lock",
    tone: "gold",
  },
  {
    index: "02",
    step: "Work & Return (10 sec)",
    title: "Spoken in his language, auto-calculated back",
    metric: "Voice + Scale",
    detail:
      "Rafiq hears the receipt in Bengali, Hindi, or Kannada and taps Haan. On return, weighing the piece and scrap calculates fine gold and wastage instantly.",
    stageStep: "S03",
    sampleLine: "38.120 g piece + 0.500 g scrap verified",
    tone: "sealed",
  },
  {
    index: "03",
    step: "Weekly Check (99% / 1%)",
    title: "Normal orders auto-clear; rare rework stays calm",
    metric: "Zero AI Math",
    detail:
      "99% of orders within norm clear in one tap. On the rare 1% rework exception, a neutral voice note lets both sides agree in 15 seconds — no month-end fights.",
    stageStep: "S05",
    sampleLine: "2 of 3 clear · Order #14 (+0.380 g) reviewed",
    tone: "gold",
  },
  {
    index: "04",
    step: "Settle, CA & Passport",
    title: "1-click UPI pay, CA GST draft, and a free credit file",
    metric: "Free Passport",
    detail:
      "Both approve one weekly statement for instant UPI labour pay and CA-ready ITC-04 drafts, while daily history builds the karigar's Work Passport for 5% bank loans.",
    stageStep: "S08",
    sampleLine: "₹5,040 UPI settled · 194.000 g passport",
    tone: "sealed",
  },
];

export function LedgerPipelineScrollSection({
  steps = DEFAULT_STEPS,
}: {
  steps?: readonly PipelineStepCard[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);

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

  const activeStep = steps[selected] ?? steps[0]!;

  return (
    <div ref={containerRef} className="relative flex flex-col gap-5">
      <div
        aria-hidden="true"
        className="h-[2px] w-full overflow-clip bg-[var(--hairline)]"
      >
        <div className="pipeline-progress-line h-full w-full bg-[var(--tola-gold)]" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((item, idx) => {
          const isSelected = selected === idx;
          return (
            <button
              key={item.index}
              type="button"
              onClick={() => setSelected(idx)}
              aria-pressed={isSelected}
              className="pipeline-step-card group min-w-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
            >
              <VelvetCard
                as="article"
                variant={isSelected ? "raised" : "default"}
                padding="md"
                className={cn(
                  "flex h-full min-w-0 flex-col justify-between gap-4 transition-[border-color,background-color,transform] duration-150 group-active:scale-[0.99]",
                  isSelected
                    ? "border-[var(--fg)]/30 bg-[var(--card-2)]"
                    : "hover:border-[var(--hairline-strong)] hover:bg-[var(--card-2)]/60",
                )}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-3)]">
                      <span className="num font-mono font-bold text-[var(--tola-gold-ink)]">
                        {item.index}
                      </span>
                      <span>{item.step}</span>
                    </span>
                    <StatusPill tone={item.tone ?? "gold"}>{item.metric}</StatusPill>
                  </div>
                  <h3 className="text-[16px] leading-[1.35] font-semibold tracking-[-0.01em] text-[var(--fg)]">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] leading-[1.6] text-[var(--fg-2)]">{item.detail}</p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3 font-mono text-[11.5px]">
                  <span className="truncate text-[var(--ink-3)]">{item.sampleLine}</span>
                  <span className="shrink-0 font-semibold text-[var(--tola-gold-ink)]">
                    {item.stageStep}
                  </span>
                </div>
              </VelvetCard>
            </button>
          );
        })}
      </div>

      {/* Live interactive step jump bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5 text-[13px] text-[var(--fg-2)]">
          <span className="num font-mono text-xs font-bold text-[var(--tola-gold-ink)]">
            {activeStep.index}
          </span>
          <span className="truncate">{activeStep.sampleLine}</span>
        </div>
        <Link
          href={`/stage?step=${activeStep.stageStep}`}
          className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-[12px] font-semibold text-[var(--tola-gold-ink)] no-underline transition-colors hover:text-[var(--fg)]"
        >
          <span>Jump to {activeStep.stageStep} in live demo</span>
          <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/** Shared-element flying gram pill linking scale reading to ledger row. */
export function GramFlightChip({
  layoutId = "gram-flight-ord14",
  grams = "40.000 g",
  sealed = false,
}: {
  layoutId?: string;
  grams?: string;
  sealed?: boolean;
}) {
  return (
    <m.span
      layoutId={layoutId}
      transition={spring.default}
      className="num inline-flex items-center gap-1.5 rounded-full border border-[var(--tola-gold-border)] bg-[var(--gold-bg)] px-3 py-1 font-mono text-xs font-bold text-[var(--tola-gold-ink)]"
    >
      {sealed && <CheckCheck className="size-3.5 text-[var(--paccha-text)]" strokeWidth={2} />}
      <span>{grams}</span>
    </m.span>
  );
}
