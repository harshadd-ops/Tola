import React from "react";
import { cn } from "@/lib/utils";

export interface BullionAssayCardStackProps {
  className?: string;
  weightLabel?: string;
  finenessLabel?: string;
  challanSerial?: string;
  passportTotal?: string;
}

/**
 * Bespoke pure-SVG 3-card fanned sovereign bullion stack:
 *   - Left fanned card: CGST Rule 55 Safe-Transit Pass (`R55-0014`)
 *   - Right fanned card: Karigar Work Passport (`194.000 g VERIFIED`)
 *   - Front hero card: Brushed Obsidian-Gold 24K Assay Card (`916 HALLMARK · 40.000 g · ED25519 SEALED`)
 */
export function BullionAssayCardStack({
  className,
  weightLabel = "40.000 g",
  finenessLabel = "916 HALLMARK",
  challanSerial = "R55-0014",
  passportTotal = "194.000 g VERIFIED",
}: BullionAssayCardStackProps) {
  return (
    <div className={cn("relative w-full max-w-[460px] select-none", className)}>
      <svg
        viewBox="0 0 460 310"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Tola sovereign assay stack showing ${finenessLabel}, ${weightLabel} sealed, transit pass ${challanSerial}, and work passport ${passportTotal}`}
        className="h-auto w-full overflow-visible"
      >
        <defs>
          <linearGradient id="tola-obsidian-card" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1f1c14" />
            <stop offset="48%" stopColor="#121212" />
            <stop offset="100%" stopColor="#0a0a0a" />
          </linearGradient>
          <linearGradient id="tola-gold-sheen" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#f5d888" />
            <stop offset="50%" stopColor="#e8c05a" />
            <stop offset="100%" stopColor="#b58e2a" />
          </linearGradient>
          <linearGradient id="tola-card-left" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1c1c1c" />
            <stop offset="100%" stopColor="#0e0e0e" />
          </linearGradient>
          <linearGradient id="tola-card-right" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#171f10" />
            <stop offset="100%" stopColor="#0d110a" />
          </linearGradient>
          <pattern id="tola-assay-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path
              d="M 16 0 L 0 0 0 16"
              fill="none"
              stroke="#e8c05a"
              strokeOpacity="0.08"
              strokeWidth="0.75"
            />
          </pattern>
        </defs>

        {/* Left Fanned Card — CGST Rule 55 Safe-Transit Pass */}
        <g transform="translate(22 52) rotate(-8 130 90)">
          <rect
            x="0"
            y="0"
            width="248"
            height="156"
            rx="18"
            fill="url(#tola-card-left)"
            stroke="#3d3d3d"
            strokeWidth="1.2"
          />
          <rect x="16" y="18" width="76" height="18" fill="rgba(232,192,90,0.14)" stroke="#b58e2a" strokeWidth="0.8" />
          <text
            x="24"
            y="30"
            fill="#e8c05a"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="1.4"
            fontFamily="var(--font-mono)"
          >
            RULE 55 PASS
          </text>
          <text
            x="16"
            y="64"
            fill="#ffffff"
            fontSize="16"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {challanSerial}
          </text>
          <text
            x="16"
            y="84"
            fill="#9e9e9e"
            fontSize="9.5"
            fontFamily="var(--font-sans)"
          >
            OFFLINE QR SAFE-TRANSIT
          </text>
          {/* Micro QR glyph */}
          <g transform="translate(184 20)" fill="#e8c05a" fillOpacity="0.85">
            <rect x="0" y="0" width="14" height="14" fill="none" stroke="#e8c05a" strokeWidth="2" />
            <rect x="4" y="4" width="6" height="6" />
            <rect x="26" y="0" width="14" height="14" fill="none" stroke="#e8c05a" strokeWidth="2" />
            <rect x="30" y="4" width="6" height="6" />
            <rect x="0" y="26" width="14" height="14" fill="none" stroke="#e8c05a" strokeWidth="2" />
            <rect x="4" y="30" width="6" height="6" />
            <rect x="19" y="19" width="5" height="5" />
            <rect x="27" y="24" width="6" height="6" />
            <rect x="35" y="32" width="5" height="8" />
          </g>
        </g>

        {/* Right Fanned Card — Karigar Work Passport */}
        <g transform="translate(186 58) rotate(8 130 90)">
          <rect
            x="0"
            y="0"
            width="248"
            height="156"
            rx="18"
            fill="url(#tola-card-right)"
            stroke="rgba(229,254,64,0.34)"
            strokeWidth="1.2"
          />
          <rect x="16" y="18" width="106" height="18" fill="rgba(229,254,64,0.12)" stroke="#9fb21f" strokeWidth="0.8" />
          <text
            x="24"
            y="30"
            fill="#e5fe40"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="1.3"
            fontFamily="var(--font-mono)"
          >
            WORK PASSPORT
          </text>
          <text
            x="16"
            y="66"
            fill="#ffffff"
            fontSize="14.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {passportTotal}
          </text>
          <text
            x="16"
            y="86"
            fill="#c7c7c7"
            fontSize="9.5"
            fontFamily="var(--font-sans)"
          >
            180-DAY CONSENTED LEDGER
          </text>
          <line x1="16" y1="118" x2="232" y2="118" stroke="rgba(229,254,64,0.18)" strokeWidth="1" />
          <text
            x="16"
            y="138"
            fill="#e5fe40"
            fontSize="9"
            fontWeight="700"
            letterSpacing="1.2"
            fontFamily="var(--font-mono)"
          >
            98% ON-TIME · ZERO CREDIT SCORE
          </text>
        </g>

        {/* Front Hero Card — Brushed Obsidian-Gold 24K Assay Card */}
        <g transform="translate(76 92)">
          <rect
            x="5"
            y="5"
            width="308"
            height="194"
            rx="22"
            fill="#000000"
            fillOpacity="0.65"
          />
          <rect
            x="0"
            y="0"
            width="308"
            height="194"
            rx="22"
            fill="url(#tola-obsidian-card)"
            stroke="url(#tola-gold-sheen)"
            strokeWidth="1.4"
          />
          <rect x="1" y="1" width="306" height="192" rx="21" fill="url(#tola-assay-grid)" />

          {/* Top hallmark row */}
          <text
            x="22"
            y="31"
            fill="#e8c05a"
            fontSize="10"
            fontWeight="700"
            letterSpacing="2"
            fontFamily="var(--font-mono)"
          >
            {finenessLabel}
          </text>

          {/* Sealed paccha badge */}
          <rect
            x="194"
            y="16"
            width="92"
            height="22"
            rx="11"
            fill="rgba(229,254,64,0.12)"
            stroke="#9fb21f"
            strokeWidth="0.9"
          />
          <circle cx="206" cy="27" r="3" fill="#e5fe40" />
          <text
            x="215"
            y="30.5"
            fill="#e5fe40"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="1.1"
            fontFamily="var(--font-mono)"
          >
            ED25519 SEAL
          </text>

          {/* Bullion EMV assay chip */}
          <g transform="translate(22 52)">
            <rect
              x="0"
              y="0"
              width="38"
              height="28"
              rx="5"
              fill="url(#tola-gold-sheen)"
              fillOpacity="0.24"
              stroke="#e8c05a"
              strokeWidth="1"
            />
            <line x1="13" y1="0" x2="13" y2="28" stroke="#e8c05a" strokeOpacity="0.65" strokeWidth="0.8" />
            <line x1="25" y1="0" x2="25" y2="28" stroke="#e8c05a" strokeOpacity="0.65" strokeWidth="0.8" />
            <line x1="0" y1="14" x2="38" y2="14" stroke="#e8c05a" strokeOpacity="0.65" strokeWidth="0.8" />
          </g>

          {/* Hero scale weight */}
          <text
            x="22"
            y="124"
            fill="#ffffff"
            fontSize="32"
            fontWeight="800"
            letterSpacing="-0.8"
            fontFamily="var(--font-mono)"
          >
            {weightLabel}
          </text>
          <text
            x="22"
            y="144"
            fill="#c7c7c7"
            fontSize="10.5"
            letterSpacing="0.8"
            fontFamily="var(--font-mono)"
          >
            ZPLP-1 ZERO-PAN LOCK · 36.640 g FINE
          </text>

          {/* Bottom dual-signature bar */}
          <line x1="22" y1="160" x2="286" y2="160" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
          <text
            x="22"
            y="179"
            fill="#e8c05a"
            fontSize="9"
            fontWeight="700"
            letterSpacing="1.4"
            fontFamily="var(--font-mono)"
          >
            TOLA LEDGER
          </text>
          <text
            x="286"
            y="179"
            textAnchor="end"
            fill="#e5fe40"
            fontSize="9"
            fontWeight="700"
            letterSpacing="1.1"
            fontFamily="var(--font-mono)"
          >
            ✓ JEWELLER · ✓ KARIGAR
          </text>
        </g>
      </svg>
    </div>
  );
}

export interface TolaHallmarkSealProps {
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Geometric stamped gold hallmark SVG emblem for trust anchors and sealed states.
 */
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
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#121212" stroke="#e8c05a" strokeWidth="1.5" />
      <rect x="7" y="7" width="50" height="50" rx="10" stroke="#e8c05a" strokeOpacity="0.32" strokeDasharray="3 3" />
      <path d="M32 14v8" stroke="#e8c05a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 22h32" stroke="#e8c05a" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M21 22l-4.5 11.5M21 22l4.5 11.5M43 22l-4.5 11.5M43 22l4.5 11.5"
        stroke="#e8c05a"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M15.5 39.5l3.5 3.5 6.5-7.2"
        stroke="#e5fe40"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38.5 39.5l3.5 3.5 6.5-7.2"
        stroke="#e5fe40"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M24 50h16" stroke="#e8c05a" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
