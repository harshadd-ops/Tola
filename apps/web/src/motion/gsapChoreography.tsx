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
    step: "scale lock",
    title: "weighed in integer milligrams, never typed",
    metric: "40.000 g ST,GS",
    detail: "Stamped Class II (d = 1 mg) RS-232, USB-OTG, BLE, or 5-frame LiteRT 7-segment optical lock.",
    tone: "gold",
  },
  {
    index: "02",
    step: "voice and co-sign",
    title: "spoken in bengali, signed by both hands",
    metric: "2 / 2 ED25519",
    detail: "Sarvam Bulbul reads every gram aloud; an instant QR Rule 55 Safe-Transit Pass shields outbound gold.",
    tone: "sealed",
  },
  {
    index: "03",
    step: "hash chain and audit",
    title: "append-only proof, neutral variance review",
    metric: "SHA-256 JCS",
    detail: "Unicode NFC and RFC 8785 canonical chain verified in 39.6 KB browser WASM; AI never touches math.",
    tone: "gold",
  },
  {
    index: "04",
    step: "settlement and passport",
    title: "dispute shield for shop, work proof for bench",
    metric: "CONSENTED PROOF",
    detail: "Dual-approved SAC 9988 or unregistered job-work voucher plus a revocable Work Passport with zero credit score.",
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
