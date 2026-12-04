"use client";

/**
 * Bespoke Editorial Vector Persona Avatars, Karkhana Seals, Live Acoustic Halos & Scale Chips (`CP-08-2`).
 *
 * Zero stock photography, zero generic emojis, zero raw unicode checkmarks:
 *   - Suresh Shetty (`saraf`): Obsidian & 24K brushed gold assay crest + balance beam motif
 *   - Rafiq Sheikh (`karigar`): Obsidian & goldsmith caliper + ember flame motif
 *   - Lakshmi (`munim`): Obsidian & ruled bahi ledger motif
 *   - Ostagar Rahim (`ostagar`): Concentric karkhana guild ring & hallmark motif
 *   - Meera Rao (`verifier`): Cooperative verifier shield + paccha verification check
 */
import React from "react";
import { m } from "motion/react";
import { Check, KeyRound, Scale, Smartphone, UserCheck } from "lucide-react";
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
    bg: "var(--card-2)",
    stroke: "var(--tola-gold-ink)",
    accent: "var(--paccha-text)",
    roleLabel: "Principal Saraf",
  },
  karigar: {
    bg: "var(--card-2)",
    stroke: "var(--tola-gold-ink)",
    accent: "var(--orange-sunshine)",
    roleLabel: "Bench Karigar",
  },
  munim: {
    bg: "var(--card-2)",
    stroke: "var(--assay-blue)",
    accent: "var(--tola-gold-ink)",
    roleLabel: "Counter Munim",
  },
  ostagar: {
    bg: "var(--card-2)",
    stroke: "var(--orange-sunshine)",
    accent: "var(--tola-gold-ink)",
    roleLabel: "Karkhana Ostagar",
  },
  verifier: {
    bg: "var(--card-2)",
    stroke: "var(--paccha-text)",
    accent: "var(--tola-gold-ink)",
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

        {/* Golden Ed25519 Signature Bloom */}
        {haloState === "signed" ? (
          <m.span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={spring.default}
            style={{
              boxShadow: "0 0 0 1.5px var(--tola-gold-border), 0 0 14px 1px var(--gold-halo)",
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
          <circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--gold-hairline)" strokeWidth="0.75" />
          {renderCrestGlyph(archetype, palette.stroke, palette.accent)}
        </svg>

        {/* Signed Double-Tick Neo Paccha Corner Seal */}
        {haloState === "signed" ? (
          <span
            title="Ed25519 Signature Verified"
            className="absolute -right-1 -bottom-1 inline-flex size-5 items-center justify-center rounded-full border border-[var(--paccha-border)] bg-[var(--neo-paccha)] text-[#0d0d0d]"
          >
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M1.8 7.4 L4.6 10.2 L9.8 4.4 M5.2 7.4 L8.0 10.2 L12.6 4.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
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
            <span className="truncate text-sm font-semibold text-[var(--fg)]">{name}</span>
            {nativeName ? (
              <span className="truncate text-xs text-[var(--ink-3)]">{nativeName}</span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--ink-3)]">
            <span>{palette.roleLabel}</span>
            {keyFingerprint ? (
              <code className="num rounded bg-[var(--card-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--fg-2)]">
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
    toneClass: "border-[var(--paccha-border)]/50 bg-[var(--vault-bg)] text-[var(--paccha-text)]",
  },
  ble: {
    label: "Class II 1 mg · BLE Bridge",
    tierLabel: "Tier A",
    toneClass: "border-[var(--assay-blue)]/45 bg-[var(--assay-bg)] text-[var(--assay-blue)]",
  },
  display_ocr: {
    label: "CameraX + LiteRT 7-Seg OCR",
    tierLabel: "Tier B",
    toneClass: "border-[var(--gold-hairline)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]",
  },
  bench_rig: {
    label: "ESP32 Bench Rig · Not For Trade",
    tierLabel: "Demo",
    toneClass: "border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg-2)]",
  },
  manual_dual: {
    label: "Manual Dual-Blind Entry",
    tierLabel: "Fallback",
    toneClass: "border-[var(--orange-sunshine)]/45 bg-[var(--freeze-bg)] text-[var(--orange-sunshine)]",
  },
  simulated: {
    label: "Stage Simulator · Not For Trade",
    tierLabel: "Sandbox",
    toneClass: "border-dashed border-[var(--gold-hairline)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]",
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
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-[10px] border px-2.5 py-1 text-xs font-semibold ${meta.toneClass}`}
    >
      <Scale size={13} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span>{meta.label}</span>
      {zeroPanVerified ? (
        <span className="num inline-flex items-center gap-0.5 rounded-full border border-current/25 px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold">
          <span>0.000g</span>
          <Check size={10} strokeWidth={2.5} aria-hidden="true" />
        </span>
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
      Icon: KeyRound,
      cls: "border-[var(--paccha-border)]/50 bg-[var(--vault-bg)] text-[var(--paccha-text)]",
    },
    channel_whatsapp_ivr: {
      text: "WhatsApp / IVR PIN",
      Icon: Smartphone,
      cls: "border-[var(--gold-hairline)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]",
    },
    witnessed_in_person: {
      text: "Counter Witnessed PIN",
      Icon: UserCheck,
      cls: "border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg-2)]",
    },
  }[tier];

  const Icon = map.Icon;

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${map.cls}`}>
      <Icon size={11} strokeWidth={1.75} aria-hidden="true" />
      <span>{map.text}</span>
    </span>
  );
}
