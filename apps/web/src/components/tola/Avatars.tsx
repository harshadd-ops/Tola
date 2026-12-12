"use client";

/**
 * Refined Apple / CRED-style Monogram Persona Avatars, Scale Provenance Chips & Assurance Badges.
 * Clean squircle geometry, subtle brushed tonal surface, single crisp 1px hairline, zero cartoon glyphs,
 * zero neon stickers, and zero glow halos.
 */
import React from "react";
import { m } from "motion/react";
import { Check, KeyRound, Scale, Smartphone, UserCheck } from "lucide-react";
import { spring } from "@/lib/springs";

export type PersonaArchetype = "saraf" | "karigar" | "munim" | "ostagar" | "verifier";
export type AvatarHaloState = "idle" | "speaking" | "signed" | "rejected";
export type ScaleSourceKind = "serial" | "ble" | "display_ocr" | "bench_rig" | "manual" | "manual_dual" | "simulated";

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

const ARCHETYPE_META: Record<
  PersonaArchetype,
  { roleLabel: string; accentColor: string }
> = {
  saraf: {
    roleLabel: "Principal Saraf",
    accentColor: "var(--tola-gold-ink)",
  },
  karigar: {
    roleLabel: "Bench Karigar",
    accentColor: "var(--tola-gold-ink)",
  },
  munim: {
    roleLabel: "Counter Munim",
    accentColor: "var(--fg-2)",
  },
  ostagar: {
    roleLabel: "Karkhana Ostagar",
    accentColor: "var(--orange-sunshine)",
  },
  verifier: {
    roleLabel: "Credit Verifier",
    accentColor: "var(--paccha-text)",
  },
};

const SIZE_SPEC: Record<"sm" | "md" | "lg", { px: number; radius: string; text: string; badge: string; icon: number }> = {
  sm: { px: 36, radius: "rounded-[10px]", text: "text-[12.5px]", badge: "size-[15px]", icon: 9 },
  md: { px: 44, radius: "rounded-[12px]", text: "text-[14.5px]", badge: "size-[17px]", icon: 10 },
  lg: { px: 56, radius: "rounded-[14px]", text: "text-[18px]", badge: "size-[20px]", icon: 11 },
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "TL";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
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
  const meta = ARCHETYPE_META[archetype];
  const spec = SIZE_SPEC[size];
  const clampedAudio = Math.max(0.12, Math.min(1, audioLevel));
  const initials = getInitials(name);

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className="relative inline-flex shrink-0 items-center justify-center"
        style={{ width: spec.px, height: spec.px }}
      >
        {/* Subtle acoustic pulse ring only while actively speaking */}
        {haloState === "speaking" ? (
          <m.span
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-1 ${spec.radius} border border-[var(--tola-gold-ink)]`}
            animate={{
              scale: 1 + clampedAudio * 0.12,
              opacity: 0.3 + clampedAudio * 0.4,
            }}
            transition={spring.snappy}
          />
        ) : null}

        {/* Clean architectural monogram tile */}
        <span
          role="img"
          aria-label={`${name} (${meta.roleLabel})`}
          className={`relative inline-flex h-full w-full items-center justify-center ${spec.radius} border bg-[var(--card-2)] font-sans ${spec.text} font-semibold tracking-[0.03em] text-[var(--fg)] shadow-[inset_0_1px_0_var(--top-edge-catch)] select-none ${
            haloState === "rejected"
              ? "border-[var(--danger)]"
              : "border-[var(--hairline-strong)]"
          }`}
        >
          <span style={{ color: archetype === "saraf" || archetype === "karigar" ? "var(--fg)" : undefined }}>
            {initials}
          </span>
          {/* Quiet 4px gold accent bar anchored cleanly at the bottom edge */}
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 h-[2px] w-3 rounded-full opacity-75"
            style={{ backgroundColor: meta.accentColor }}
          />
        </span>

        {/* Crisp verified signature check seal — understated, aligned, zero neon blur */}
        {haloState === "signed" ? (
          <span
            title="Ed25519 Signature Verified"
            className={`absolute -right-1 -bottom-1 inline-flex ${spec.badge} items-center justify-center rounded-full bg-[var(--fg)] text-[var(--bg)] ring-2 ring-[var(--card)]`}
          >
            <Check size={spec.icon} strokeWidth={2.75} aria-hidden="true" />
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
            <span>{meta.roleLabel}</span>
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
  { label: string; dotColor: string }
> = {
  serial: {
    label: "Class II 1 mg · RS-232/USB Verified",
    dotColor: "var(--paccha-text)",
  },
  ble: {
    label: "Class II 1 mg · BLE Bridge",
    dotColor: "var(--tola-gold-ink)",
  },
  display_ocr: {
    label: "CameraX + LiteRT 7-Seg OCR",
    dotColor: "var(--tola-gold-ink)",
  },
  bench_rig: {
    label: "ESP32 Bench Rig · Not For Trade",
    dotColor: "var(--ink-3)",
  },
  manual: {
    label: "Typed by jeweller · karigar confirms",
    dotColor: "var(--tola-gold-ink)",
  },
  manual_dual: {
    label: "Manual Dual-Blind Entry",
    dotColor: "var(--orange-sunshine)",
  },
  simulated: {
    label: "Stage Simulator · Not For Trade",
    dotColor: "var(--tola-gold-ink)",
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
    <span className="inline-flex flex-wrap items-center gap-2 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2.5 py-1 text-xs font-medium text-[var(--fg)]">
      <Scale size={13} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-[var(--tola-gold-ink)]" />
      <span>{meta.label}</span>
      {zeroPanVerified ? (
        <span className="num inline-flex items-center gap-1 border-l border-[var(--hairline-strong)] pl-2 font-mono text-[11px] font-medium text-[var(--fg-2)]">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: meta.dotColor }} aria-hidden="true" />
          <span>0.000 g</span>
          <Check size={11} strokeWidth={2.25} aria-hidden="true" className="text-[var(--paccha-text)]" />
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
      dot: "var(--paccha-text)",
    },
    channel_whatsapp_ivr: {
      text: "WhatsApp / IVR PIN",
      Icon: Smartphone,
      dot: "var(--tola-gold-ink)",
    },
    witnessed_in_person: {
      text: "Counter Witnessed PIN",
      Icon: UserCheck,
      dot: "var(--ink-3)",
    },
  }[tier];

  const Icon = map.Icon;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--fg-2)]">
      <Icon size={12} strokeWidth={1.75} aria-hidden="true" style={{ color: map.dot }} />
      <span>{map.text}</span>
    </span>
  );
}
