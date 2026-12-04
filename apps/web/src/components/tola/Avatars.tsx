"use client";

/**
 * Bespoke Editorial Vector Persona Avatars, Karkhana Seals, Live Acoustic Halos & Scale Chips (`CP-08-2`).
 *
 * Zero stock photography, zero generic emojis:
 *   - Suresh Shetty (`saraf`): Indigo-gold assay crest & balance beam motif
 *   - Rafiq Sheikh (`karigar`): Terracotta-amber artisan caliper & flame motif
 *   - Lakshmi (`munim`): Slate-periwinkle ruled bahi ledger motif
 *   - Ostagar Rahim (`ostagar`): Concentric karkhana guild ring & hallmark motif
 *   - Meera Rao (`verifier`): Emerald cooperative bank verification shield motif
 */
import React from "react";
import { m } from "motion/react";
import { spring } from "@/lib/springs";

export type PersonaArchetype = "saraf" | "karigar" | "munim" | "ostagar" | "verifier";
export type AvatarHaloState = "idle" | "speaking" | "signed" | "rejected";
export type ScaleSourceKind = "serial" | "ble" | "display_ocr" | "bench_rig" | "manual_dual" | "simulated";

export interface PersonaAvatarProps {
  archetype: PersonaArchetype;
  name: string;
  nativeName?: string;
  keyFingerprint?: string;
  haloState?: AvatarHaloState;
  audioLevel?: number; // 0..1 live Web Audio RMS envelope
  size?: "sm" | "md" | "lg";
  showMeta?: boolean;
}

const ARCHETYPE_PALETTE: Record<
  PersonaArchetype,
  { bg: string; stroke: string; accent: string; roleLabel: string }
> = {
  saraf: {
    bg: "var(--indigo-50)",
    stroke: "var(--indigo-600)",
    accent: "var(--gold-deep)",
    roleLabel: "Principal Saraf",
  },
  karigar: {
    bg: "var(--gold-50)",
    stroke: "var(--gold-deep)",
    accent: "var(--ember)",
    roleLabel: "Bench Karigar",
  },
  munim: {
    bg: "var(--bg-2)",
    stroke: "var(--indigo-700)",
    accent: "var(--indigo-500)",
    roleLabel: "Counter Munim",
  },
  ostagar: {
    bg: "var(--orange-50)",
    stroke: "var(--orange-700)",
    accent: "var(--gold-deep)",
    roleLabel: "Karkhana Ostagar",
  },
  verifier: {
    bg: "var(--green-50)",
    stroke: "var(--green-600)",
    accent: "var(--indigo-700)",
    roleLabel: "Credit Verifier",
  },
};

const SIZE_PX: Record<"sm" | "md" | "lg", number> = {
  sm: 36,
  md: 48,
  lg: 64,
};

function renderCrestGlyph(archetype: PersonaArchetype, stroke: string, accent: string) {
  switch (archetype) {
    case "saraf":
      // Precision assay balance beam + 22K diamond lozenge
      return (
        <>
          <line x1="20" y1="12" x2="20" y2="29" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="11" y1="16" x2="29" y2="16" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11 16 L8.5 23.5 H13.5 Z" fill="none" stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M29 16 L26.5 23.5 H31.5 Z" fill="none" stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="20,9 22.4,12 20,15 17.6,12" fill={accent} />
        </>
      );
    case "karigar":
      // Artisan dividers/caliper + goldsmith blowpipe flame
      return (
        <>
          <path
            d="M14 28 L20 11 L26 28"
            fill="none"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M15.5 22.5 Q20 25 24.5 22.5" fill="none" stroke={stroke} strokeWidth="1.3" />
          <path
            d="M20 15.5 C21.8 18 22.2 20.2 20 21.6 C17.8 20.2 18.2 18 20 15.5 Z"
            fill={accent}
          />
        </>
      );
    case "munim":
      // Ruled jama-kharcha bahi columns + tabular dot
      return (
        <>
          <rect x="12" y="11" width="16" height="18" rx="2.5" fill="none" stroke={stroke} strokeWidth="1.6" />
          <line x1="16.5" y1="11" x2="16.5" y2="29" stroke={accent} strokeWidth="1.3" />
          <line x1="19" y1="16" x2="25" y2="16" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
          <line x1="19" y1="20" x2="25" y2="20" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
          <line x1="19" y1="24" x2="23" y2="24" stroke={accent} strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case "ostagar":
      // Concentric karkhana guild ring + 3 bench nodes
      return (
        <>
          <circle cx="20" cy="20" r="8.5" fill="none" stroke={stroke} strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="20" cy="20" r="4" fill="none" stroke={accent} strokeWidth="1.6" />
          <circle cx="20" cy="11.5" r="1.7" fill={stroke} />
          <circle cx="12.6" cy="24.2" r="1.7" fill={stroke} />
          <circle cx="27.4" cy="24.2" r="1.7" fill={stroke} />
        </>
      );
    case "verifier":
      // Cooperative bank shield + verified hash check
      return (
        <>
          <path
            d="M20 10.5 L28 14 V20.2 C28 24.8 24.5 28.2 20 29.8 C15.5 28.2 12 24.8 12 20.2 V14 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 20.2 L19 22.8 L24 17.5"
            fill="none"
            stroke={accent}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
  }
}

export function PersonaAvatar({
  archetype,
  name,
  nativeName,
  keyFingerprint,
  haloState = "idle",
  audioLevel = 0.45,
  size = "md",
  showMeta = false,
}: PersonaAvatarProps) {
  const palette = ARCHETYPE_PALETTE[archetype];
  const px = SIZE_PX[size];
  const clampedAudio = Math.max(0.12, Math.min(1, audioLevel));

  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: px, height: px }}>
        {/* Live Acoustic Ring when Sarvam Saaras / Bulbul is active */}
        {haloState === "speaking" ? (
          <m.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2"
            style={{ borderColor: palette.stroke }}
            animate={{
              scale: 1 + clampedAudio * 0.24,
              opacity: 0.35 + clampedAudio * 0.4,
            }}
            transition={spring.snappy}
          />
        ) : null}

        {/* 600ms Golden Ed25519 Signature Bloom */}
        {haloState === "signed" ? (
          <m.span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full"
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={spring.default}
            style={{
              boxShadow: "0 0 0 1.5px var(--gold-line), 0 0 18px 2px var(--gold-halo)",
            }}
          />
        ) : null}

        {/* Rejected Alert Ring */}
        {haloState === "rejected" ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full border-2 border-[var(--danger)]"
          />
        ) : null}

        <svg
          width={px}
          height={px}
          viewBox="0 0 40 40"
          role="img"
          aria-label={`${name} (${palette.roleLabel})`}
          className="rounded-full border border-[var(--hairline-strong)]"
          style={{ background: palette.bg }}
        >
          <circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--hairline)" strokeWidth="0.75" />
          {renderCrestGlyph(archetype, palette.stroke, palette.accent)}
        </svg>

        {/* Signed Double-Tick Corner Seal */}
        {haloState === "signed" ? (
          <span
            title="Ed25519 Signature Verified"
            className="absolute -right-1 -bottom-1 inline-flex size-5 items-center justify-center rounded-full border border-[var(--card)] bg-[var(--tick-sealed)] text-[10px] font-semibold text-white"
          >
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M1.8 7.4 L4.6 10.2 L9.8 4.4 M5.2 7.4 L8.0 10.2 L12.6 4.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        ) : null}
      </div>

      {showMeta ? (
        <div className="flex min-w-0 flex-col">
          <div className="flex items-baseline gap-1.5">
            <span className="truncate text-sm font-medium text-[var(--ink)]">{name}</span>
            {nativeName ? (
              <span className="truncate text-xs text-[var(--ink-3)]">{nativeName}</span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--ink-3)]">
            <span>{palette.roleLabel}</span>
            {keyFingerprint ? (
              <code className="tabular-gram rounded bg-[var(--bg-2)] px-1.5 py-0.5 text-[11px] text-[var(--ink-2)]">
                ed25519:{keyFingerprint}
              </code>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

const SCALE_SOURCE_META: Record<
  ScaleSourceKind,
  { label: string; tierLabel: string; toneClass: string }
> = {
  serial: {
    label: "Class II 1 mg · RS-232/USB Verified",
    tierLabel: "Tier A",
    toneClass: "border-[var(--green-200)] bg-[var(--green-50)] text-[var(--green-600)]",
  },
  ble: {
    label: "Class II 1 mg · BLE Bridge",
    tierLabel: "Tier A",
    toneClass: "border-[var(--indigo-200)] bg-[var(--indigo-50)] text-[var(--indigo-700)]",
  },
  display_ocr: {
    label: "CameraX + LiteRT 7-Seg OCR",
    tierLabel: "Tier B",
    toneClass: "border-[var(--gold-200)] bg-[var(--gold-50)] text-[var(--gold-deep)]",
  },
  bench_rig: {
    label: "ESP32 Bench Rig · Not For Trade",
    tierLabel: "Demo",
    toneClass: "border-[var(--hairline-strong)] bg-[var(--bg-2)] text-[var(--ink-3)]",
  },
  manual_dual: {
    label: "Manual Dual-Blind Entry",
    tierLabel: "Fallback",
    toneClass: "border-[var(--orange-200)] bg-[var(--orange-50)] text-[var(--orange-700)]",
  },
  simulated: {
    label: "Stage Simulator · Not For Trade",
    tierLabel: "Sandbox",
    toneClass: "border-[var(--yellow-200)] bg-[var(--simulated-bg)] text-[var(--simulated)]",
  },
};

export function ScaleSourceChip({
  source,
  zeroPanVerified = true,
}: {
  source: ScaleSourceKind;
  zeroPanVerified?: boolean;
}) {
  const meta = SCALE_SOURCE_META[source];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.toneClass}`}
    >
      <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
        <path
          d="M8 2.5 V12.5 M4 5.5 H12 M4 5.5 L2.5 9.5 H5.5 Z M12 5.5 L10.5 9.5 H13.5 Z M5.5 13 H10.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{meta.label}</span>
      {zeroPanVerified ? (
        <span className="tabular-gram rounded bg-black/5 px-1 text-[10px] dark:bg-white/10">0.000g✓</span>
      ) : null}
    </span>
  );
}

export function AssuranceBadge({
  tier,
}: {
  tier: "device_key" | "channel_whatsapp_ivr" | "witnessed_in_person";
}) {
  const map = {
    device_key: {
      text: "Hardware Keystore",
      cls: "border-[var(--indigo-200)] bg-[var(--indigo-50)] text-[var(--indigo-700)]",
    },
    channel_whatsapp_ivr: {
      text: "WhatsApp / IVR PIN",
      cls: "border-[var(--gold-200)] bg-[var(--gold-50)] text-[var(--gold-deep)]",
    },
    witnessed_in_person: {
      text: "Counter Witnessed PIN",
      cls: "border-[var(--hairline-strong)] bg-[var(--bg-2)] text-[var(--ink-2)]",
    },
  }[tier];

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${map.cls}`}>
      {map.text}
    </span>
  );
}
