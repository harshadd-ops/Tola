"use client";

import React, { useRef, useState } from "react";
import { CheckCheck, FileCheck2, QrCode } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";

export interface BullionAssayCardStackProps {
  className?: string;
  weightLabel?: string;
  finenessLabel?: string;
  challanSerial?: string;
  passportTotal?: string;
  confirmed?: boolean;
  activeCard?: number;
  onSelectCard?: (index: number) => void;
}

interface DeckCard {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  serialLine: string;
  footerLeft: string;
  footerRight: string;
  accentDot: string;
  surfaceClass: string;
  chipTone: "gold" | "platinum" | "titanium";
}

function EmvAssayChip({ tone }: { tone: "gold" | "platinum" | "titanium" }) {
  const stroke = tone === "gold" ? "#e8c776" : tone === "platinum" ? "#d4d4dc" : "#b8bcc4";
  const fill =
    tone === "gold"
      ? "rgba(232,199,118,0.16)"
      : tone === "platinum"
        ? "rgba(212,212,220,0.12)"
        : "rgba(184,188,196,0.12)";

  return (
    <svg width="40" height="28" viewBox="0 0 44 32" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="0.75" y="0.75" width="42.5" height="30.5" rx="4.5" fill={fill} stroke={stroke} strokeOpacity="0.55" strokeWidth="1" />
      <path d="M14 1v30M30 1v30M1 11h13M30 11h13M1 21h13M30 21h13M14 16h16" stroke={stroke} strokeOpacity="0.45" strokeWidth="0.9" />
      <rect x="17" y="11" width="10" height="10" rx="2" stroke={stroke} strokeOpacity="0.65" strokeWidth="0.9" />
    </svg>
  );
}

function ContactlessWaveIcon({ color = "#b8b8c0" }: { color?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M5.5 13.5a5 5 0 0 0 0-7" stroke={color} strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M8.8 15.2a8 8 0 0 0 0-10.4" stroke={color} strokeOpacity="0.68" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12.2 17a11 11 0 0 0 0-14" stroke={color} strokeOpacity="0.92" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function CardGuillochePattern({ id }: { id: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 340 214"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
      preserveAspectRatio="none"
    >
      <path
        d={
          id === "assay"
            ? "M-20 156 C 65 98, 175 198, 360 112 M-20 176 C 85 118, 195 212, 360 132 M-20 196 C 105 138, 215 224, 360 152"
            : id === "rule55"
              ? "M-10 42 Q 160 120 355 24 M-10 64 Q 165 142 355 46 M-10 86 Q 170 164 355 68"
              : "M-20 130 Q 110 56 210 126 T 360 98 M-20 152 Q 110 78 210 148 T 360 120"
        }
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="0.75"
      />
    </svg>
  );
}

/**
 * Interactive 3-card CRED-style Obsidian & Titanium Deck (ISO 1.586:1 ratio, 10px architectural radius).
 */
export function BullionAssayCardStack({
  className,
  weightLabel = "40.000 g",
  finenessLabel = "916 Hallmark",
  challanSerial = "R55-0014",
  passportTotal = "194.000 g",
  confirmed = true,
  activeCard: controlledActive,
  onSelectCard,
}: BullionAssayCardStackProps) {
  const reduced = useReducedMotion();
  const [internalActive, setInternalActive] = useState(0);
  const active = controlledActive ?? internalActive;
  const frontWrapperRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);

  const select = (idx: number) => {
    setInternalActive(idx);
    onSelectCard?.(idx);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === "touch" || !frontWrapperRef.current) return;
    const rect = frontWrapperRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    frontWrapperRef.current.style.transform = `perspective(900px) rotateX(${(-ny * 5).toFixed(2)}deg) rotateY(${(nx * 6).toFixed(2)}deg)`;
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "1";
      sheenRef.current.style.transform = `translate3d(${(nx * 28).toFixed(1)}px, ${(ny * 18).toFixed(1)}px, 0)`;
    }
  };

  const handlePointerLeave = () => {
    if (frontWrapperRef.current) {
      frontWrapperRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "0";
      sheenRef.current.style.transform = "translate3d(0, 0, 0)";
    }
  };

  const cards: readonly DeckCard[] = [
    {
      id: "assay",
      tag: finenessLabel,
      title: weightLabel,
      subtitle: "Scale-locked · 36.640 g fine",
      serialLine: "ZPLP-1 · 2.5% WASTAGE · ED25519",
      footerLeft: "Tola Counter Lock",
      footerRight: confirmed ? "Jeweller + Karigar" : "Awaiting Karigar",
      accentDot: confirmed ? "#d7ee5c" : "#e8c776",
      surfaceClass:
        "bg-[#0c0c0f] bg-[linear-gradient(148deg,#1c1a15_0%,#0c0c0f_52%,#050507_100%)] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]",
      chipTone: "gold",
    },
    {
      id: "rule55",
      tag: "Rule 55 Pass",
      title: challanSerial,
      subtitle: "Offline QR safe-transit slip",
      serialLine: "R55 · 0014 · SHETTY · ₹4,67,876",
      footerLeft: "Sec 132(1) WIP",
      footerRight: confirmed ? "Ready for road" : "Issues on co-sign",
      accentDot: confirmed ? "#d7ee5c" : "#e8c776",
      surfaceClass:
        "bg-[#0b0c10] bg-[linear-gradient(148deg,#191b22_0%,#0b0c10_54%,#050507_100%)] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]",
      chipTone: "platinum",
    },
    {
      id: "passport",
      tag: "Work Passport",
      title: passportTotal,
      subtitle: "180-day consented karigar record",
      serialLine: "WP · 13 / 14 ON-TIME · ZERO SCORE",
      footerLeft: "Consented proof",
      footerRight: "Bank verifiable",
      accentDot: "#d7ee5c",
      surfaceClass:
        "bg-[#0a0c0b] bg-[linear-gradient(148deg,#141a15_0%,#0a0c0b_54%,#050507_100%)] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]",
      chipTone: "titanium",
    },
  ];

  return (
    <div className={cn("flex w-full max-w-[318px] flex-col gap-3.5 select-none", className)}>
      <div
        ref={frontWrapperRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative h-[216px] w-full transition-transform duration-200 ease-out"
        style={{ transformStyle: "preserve-3d" }}
      >
        {cards.map((card, idx) => {
          const offset = (idx - active + cards.length) % cards.length;
          const isFront = offset === 0;
          const y = offset === 0 ? 14 : offset === 1 ? 7 : 0;
          const scale = offset === 0 ? 1 : offset === 1 ? 0.96 : 0.92;
          const rotate = offset === 0 ? 0 : offset === 1 ? -1.2 : 1.4;
          const zIndex = offset === 0 ? 30 : offset === 1 ? 20 : 10;
          const opacity = offset === 0 ? 1 : offset === 1 ? 0.85 : 0.65;

          const cardBody = (
            <>
              <CardGuillochePattern id={card.id} />

              {isFront ? (
                <span
                  ref={sheenRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-10 opacity-0 transition-opacity duration-200"
                  style={{
                    background:
                      "radial-gradient(240px circle at 50% 35%, rgba(255,255,255,0.10), transparent 65%)",
                  }}
                />
              ) : null}

              {/* Top row */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.04em] text-[#d4d4dc]">
                  {card.tag}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-medium text-[#f4f4f6]">
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: card.accentDot }}
                    aria-hidden="true"
                  />
                  <span>
                    {idx === 0
                      ? confirmed
                        ? "Dual-signed"
                        : "1 of 2 signed"
                      : idx === 1
                        ? confirmed
                          ? "Active QR"
                          : "Pending sign"
                        : "Verified"}
                  </span>
                </span>
              </div>

              {/* Middle */}
              <div className="relative z-10 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <EmvAssayChip tone={card.chipTone} />
                    <ContactlessWaveIcon />
                  </div>
                  <span className="text-white/55" aria-hidden="true">
                    {idx === 1 ? (
                      <QrCode className="size-5" strokeWidth={1.5} />
                    ) : idx === 2 ? (
                      <FileCheck2 className="size-5" strokeWidth={1.5} />
                    ) : (
                      <CheckCheck className="size-5" strokeWidth={1.5} />
                    )}
                  </span>
                </div>

                <div>
                  <p className="num font-mono text-[23px] leading-none font-bold tracking-[-0.02em] text-white">
                    {card.title}
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-[#b8b8c0]">{card.subtitle}</p>
                </div>
              </div>

              {/* Bottom ledger serial & status */}
              <div className="relative z-10 flex flex-col gap-1 border-t border-white/10 pt-2">
                <p className="num truncate font-mono text-[11px] tracking-[0.04em] text-[#84848e]">
                  {card.serialLine}
                </p>
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[#b8b8c0]">{card.footerLeft}</span>
                  <span className="font-semibold text-white">{card.footerRight}</span>
                </div>
              </div>
            </>
          );

          const sharedClassName = cn(
            "group absolute inset-x-0 top-0 flex aspect-[1.586/1] min-h-[196px] w-full flex-col justify-between overflow-hidden rounded-[10px] border border-white/[0.12] p-3.5 text-left text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]",
            card.surfaceClass,
          );

          if (!isFront) {
            return (
              <m.div
                key={card.id}
                aria-hidden="true"
                className={sharedClassName}
                style={{ zIndex, transformOrigin: "center bottom" }}
                initial={false}
                animate={reduced ? { opacity: 0.9 } : { y, scale, rotate, opacity }}
                transition={spring.default}
              >
                {cardBody}
              </m.div>
            );
          }

          return (
            <m.button
              key={card.id}
              type="button"
              onClick={() => select((idx + 1) % cards.length)}
              aria-label={`Inspect ${card.tag}: ${card.title}. Click to cycle cards.`}
              className={sharedClassName}
              style={{ zIndex, transformOrigin: "center bottom" }}
              initial={false}
              animate={reduced ? { opacity: 1 } : { y, scale, rotate, opacity: 1 }}
              whileTap={reduced ? undefined : { scale: 0.985 }}
              transition={spring.default}
            >
              {cardBody}
            </m.button>
          );
        })}
      </div>

      {/* Unified segmented card selector bar */}
      <div
        className="grid grid-cols-3 gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] p-1.5"
        role="tablist"
        aria-label="Inspect Tola counter cards"
      >
        {(
          [
            { idx: 0, label: "Gold Lock" },
            { idx: 1, label: "Rule 55 QR" },
            { idx: 2, label: "Passport" },
          ] as const
        ).map((tab) => {
          const isSelected = active === tab.idx;
          return (
            <button
              key={tab.idx}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => select(tab.idx)}
              className={cn(
                "neopop-press min-h-[44px] whitespace-nowrap rounded-[7px] px-1.5 font-mono text-[11.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]",
                isSelected
                  ? "bg-[var(--card-3)] text-[var(--fg)]"
                  : "bg-transparent text-[var(--ink-3)] hover:text-[var(--fg)]",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface TolaHallmarkSealProps {
  size?: number;
  label?: string;
  className?: string;
}

export function TolaHallmarkSeal({
  size = 48,
  label = "Tola cryptographic hallmark seal",
  className,
}: TolaHallmarkSealProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={cn("shrink-0", className)}
    >
      <rect x="2" y="2" width="60" height="60" rx="10" fill="#0a0a0c" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
      <rect x="7" y="7" width="50" height="50" rx="7" stroke="#e8c776" strokeOpacity="0.28" strokeDasharray="3 3" />
      <path d="M32 14v8" stroke="#e8c776" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 22h32" stroke="#e8c776" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M21 22l-4.5 11.5M21 22l4.5 11.5M43 22l-4.5 11.5M43 22l4.5 11.5"
        stroke="#e8c776"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M15.5 39.5l3.5 3.5 6.5-7.2"
        stroke="#d7ee5c"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38.5 39.5l3.5 3.5 6.5-7.2"
        stroke="#d7ee5c"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M24 50h16" stroke="#e8c776" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
