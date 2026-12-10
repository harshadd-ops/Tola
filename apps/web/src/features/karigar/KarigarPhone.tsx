"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Checkbox } from "@heroui/react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  Home,
  QrCode,
  Receipt,
  RotateCcw,
  Scale,
  Share2,
  ShieldCheck,
  Volume2,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { NeoButton, StatusPill, TolaHallmarkSeal, VelvetCard } from "@/components/ui";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { Gram } from "@/components/tola/Gram";
import { Ticks } from "@/components/tola/Ticks";
import { ReadbackPlayer, VoiceNoteButton, audioSourceLabel } from "@/components/tola/Voice";
import { useBeat } from "@/features/console/Scene";
import {
  S03_READBACK,
  S04_VOICE_NOTE,
  S06_FLAG_READBACK,
  S06_VOICE_NOTE,
  S07_PROPOSAL,
} from "@/features/story/steps";
import { reducedFade, spring } from "@/lib/springs";
import { eventById, order14, storyApi } from "@/lib/story";
import { STORY_KEY } from "@/features/story/useStory";
import { formatGrams, formatInr } from "@/lib/units";
import { useStageLocal } from "@/stores/stage";

type PhoneScreen = "issue" | "return" | "week" | "settle" | "passport";

/** Bengali first, English under it (DESIGN §12). Indic strings are drafts pending native review. */
function T({ bn, en, className = "" }: { bn: string; en: string; className?: string }) {
  return (
    <span className={`flex flex-col ${className}`}>
      <span lang="bn">{bn}</span>
      <span className="text-[0.8em] font-normal text-[var(--ink-3)]">{en}</span>
    </span>
  );
}

function VaultActionCard({
  children,
  tone,
  testId,
}: {
  children: React.ReactNode;
  tone?: "flag" | "gold" | "sealed";
  testId?: string;
}) {
  const variant = tone === "gold" ? "gold" : "default";
  const borderOverride =
    tone === "flag"
      ? "border-[var(--orange-sunshine)]/60"
      : tone === "sealed"
        ? "border-[var(--paccha-border)]/50 bg-[var(--vault-bg)]"
        : "";
  return (
    <VelvetCard
      variant={variant}
      padding="sm"
      className={`rounded-[20px] ${borderOverride}`}
      data-testid={testId}
    >
      {children}
    </VelvetCard>
  );
}

/** Haan / Na: 56px grease-proof NeoPOP touch target, single-click responsive, preserves data-disabled contract. */
function HaanNa({
  onHaan,
  onNa,
  cue,
  testId,
  pending,
}: {
  onHaan: () => void;
  onNa?: () => void;
  cue: boolean;
  testId: string;
  pending: boolean;
}) {
  const [said, setSaid] = useState<"na" | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <NeoButton
        fullWidth
        size="lg"
        variant="paccha"
        onClick={onHaan}
        disabled={pending}
        className={`min-h-[56px] text-sm ${cue ? "cue" : ""}`}
        iconLeft={<CheckCircle2 size={18} strokeWidth={2} />}
        data-testid={testId}
      >
        <span lang="bn">হ্যাঁ, ঠিক আছে</span>
        <span className="ml-1 font-normal opacity-80">· Haan</span>
      </NeoButton>
      <NeoButton
        fullWidth
        size="md"
        variant="ghost"
        className="min-h-[52px]"
        onClick={() => {
          setSaid("na");
          onNa?.();
        }}
        data-testid={`${testId}-na`}
      >
        <span lang="bn">না, ভুল আছে</span>
        <span className="ml-1 font-normal opacity-75">· Na</span>
      </NeoButton>
      {said === "na" && (
        <p className="text-center text-xs text-[var(--orange-sunshine)]" data-testid={`${testId}-na-msg`}>
          <span lang="bn">অস্বীকৃত · সুরেশকে জানানো হয়েছে।</span>{" "}
          <span className="text-[var(--ink-3)]">Left waiting; nothing signed until he confirms.</span>
        </p>
      )}
    </div>
  );
}

const BOTTOM_TABS: ReadonlyArray<{
  id: PhoneScreen;
  label: string;
  Icon: typeof Home;
}> = [
  { id: "issue", label: "home", Icon: Home },
  { id: "return", label: "return", Icon: Scale },
  { id: "week", label: "week", Icon: ShieldCheck },
  { id: "settle", label: "settle", Icon: Receipt },
  { id: "passport", label: "passport", Icon: Award },
];

export function KarigarPhone({ followServer = false }: { followServer?: boolean }) {
  const { state, step, done, cue, perform, pending } = useBeat(followServer);
  const local = useStageLocal();
  const reduced = useReducedMotion();
  const [tabOverride, setTabOverride] = useState<{ forStep: number; tab: PhoneScreen } | null>(null);
  const [showQrDrawer, setShowQrDrawer] = useState(false);
  const [listenFallback, setListenFallback] = useState<{
    forStep: number;
    screen: PhoneScreen;
    speaking: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const audioReady = state?.audio_source !== "placeholder";
  const audioLabel = audioSourceLabel(state?.audio_source);
  const o14 = order14(state);
  const o09 = state?.orders.find((o) => o.code === "#09");
  const flag14 = state?.reconcile?.rows.find((r) => r.order === "#14");
  const r5 = eventById(state, "R5");
  const pv = state?.passport?.summary ?? state?.passport_preview;

  const beatScreen: PhoneScreen = (() => {
    const at = step.index;
    if (at >= 9) return "passport";
    if (at >= 7) return "settle";
    if (at >= 4) return "week";
    if (at === 3) return "return";
    return "issue";
  })();

  const screen: PhoneScreen =
    tabOverride && tabOverride.forStep === step.index ? tabOverride.tab : beatScreen;

  const showListenSummary =
    listenFallback !== null &&
    listenFallback.forStep === step.index &&
    listenFallback.screen === screen;

  const fallbackSummary = (() => {
    if (screen === "return") {
      if (done("S04")) {
        const ret = formatGrams(o14?.returned_total_mg ?? 38_620);
        return {
          bn: `অর্ডার ১৪ জমা নেওয়া হয়েছে: ${ret}।`,
          en: `Order #14 return recorded: ${ret} from the scale.`,
        };
      }
      const iss = formatGrams(o14?.issued_mg ?? 40_000);
      return {
        bn: `অর্ডার ১৪ জমা দিন। ইস্যু হয়েছিল ${iss}।`,
        en: `Hand in Order #14. Issued ${iss} on Monday.`,
      };
    }
    if (screen === "week") {
      if (!state?.reconcile) {
        return {
          bn: "এই সপ্তাহের হিসাব শনিবার হবে।",
          en: "This week's check runs on Saturday.",
        };
      }
      if (state.dispute?.status === "RESOLVED") {
        const res = formatGrams(state.dispute.resolved_mg ?? 0);
        return {
          bn: `অর্ডার ১৪ মীমাংসা হয়েছে। খাতায় আছে ${res}।`,
          en: `Order #14 dispute resolved. ${res} stays on your account.`,
        };
      }
      const vStr = formatGrams(Math.abs(flag14?.variance_mg ?? 0));
      return {
        bn: `অর্ডার ১৪: সীমার চেয়ে ${vStr} বেশি ঘাটতি।`,
        en: `Order #14: ${vStr} more wastage than agreed.`,
      };
    }
    if (screen === "settle") {
      if (state?.settlement) {
        const pay = formatInr(state.settlement.summary.payable_paise);
        const car = formatGrams(state.settlement.summary.carried_shortfall_mg);
        return {
          bn: `সপ্তাহ ৪২ হিসাব: মজুরি ${pay} এবং বাকি সোনা ${car}।`,
          en: `Week 42 statement: ${pay} payable and ${car} carried.`,
        };
      }
      return {
        bn: "সপ্তাহ ৪২ হিসাব তৈরি হচ্ছে।",
        en: "Week 42 statement is being prepared.",
      };
    }
    if (screen === "passport") {
      const handled = formatGrams(pv?.grams_handled_mg ?? 0);
      return {
        bn: `আপনার ১৮০ দিনের কাজের পাসপোর্ট: ${handled} সোনা, ${pv?.on_time ?? 0} বার সময়মতো জমা।`,
        en: `180-day Work Passport: ${handled} gold handled, ${pv?.on_time ?? 0} of ${pv?.returned ?? 0} on time.`,
      };
    }
    if (r5?.sealed) {
      const iss = formatGrams(o14?.issued_mg ?? 40_000);
      return {
        bn: `অর্ডার ১৪, ${iss} সোনা, দুজনেই সই করেছেন।`,
        en: `Order #14, ${iss}, signed by both.`,
      };
    }
    const open = formatGrams(o09?.issued_mg ?? 0);
    return {
      bn: "নতুন কোনো চালান নেই। অর্ডার ০৯ খোলা আছে।",
      en: `No new challans. Order #09 (${open}) is open with you.`,
    };
  })();

  const closeListenFallback = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setListenFallback(null);
  };

  const handleQuickListen = () => {
    const el = document.querySelector<HTMLButtonElement>('[data-testid="readback-play"]');
    if (el) {
      closeListenFallback();
      el.click();
      return;
    }
    if (showListenSummary) {
      closeListenFallback();
      return;
    }
    setShowQrDrawer(false);
    let speaking = false;
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance !== "undefined"
    ) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(`${fallbackSummary.bn} ${fallbackSummary.en}`);
        utter.lang = "bn-IN";
        utter.onend = () =>
          setListenFallback((prev) => (prev ? { ...prev, speaking: false } : null));
        utter.onerror = () =>
          setListenFallback((prev) => (prev ? { ...prev, speaking: false } : null));
        window.speechSynthesis.speak(utter);
        speaking = true;
      } catch {
        speaking = false;
      }
    }
    setListenFallback({ forStep: step.index, screen, speaking });
  };

  const selectTab = (tab: PhoneScreen) => {
    setShowQrDrawer(false);
    closeListenFallback();
    setTabOverride(tab === beatScreen ? null : { forStep: step.index, tab });
  };

  // Hero metric figure synced to active beat
  const heroMg =
    screen === "return" && done("S04")
      ? o14?.returned_total_mg ?? 38_620
      : screen === "issue" && r5
        ? o14?.issued_mg ?? 40_000
        : screen === "passport"
          ? (state?.passport?.summary ?? state?.passport_preview)?.grams_handled_mg ?? 194_000
          : (o14?.issued_mg ?? 0) + (o09?.issued_mg ?? 0);

  const heroSubLabel =
    screen === "settle" && state?.settlement
      ? `Week 42 · ${formatInr(state.settlement.summary.payable_paise)} payable`
      : screen === "passport"
        ? "180-day verified gold handled"
        : screen === "return" && done("S04")
          ? "Returned · scale-locked 916 ppt"
          : r5
            ? "Order #14 · 22K (916 ppt)"
            : "Open balance · Order #09";

  const statusTone =
    screen === "week" && state?.reconcile && state.dispute?.status !== "RESOLVED"
      ? ("live" as const)
      : r5?.sealed || done("S04") || state?.dispute?.status === "RESOLVED"
        ? ("sealed" as const)
        : ("gold" as const);

  const statusText =
    statusTone === "live" ? "REVIEW" : statusTone === "sealed" ? "SEALED" : "LIVE VAULT";

  return (
    <div className="flex min-h-full flex-col bg-[var(--pop-black)] text-[var(--fg)]" data-testid="karigar-phone">
      {/* Top Compact Vault Bar */}
      <header className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] px-4 pt-2.5 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <PersonaAvatar archetype="karigar" name="Rafiq Sheikh" size="sm" haloState="signed" />
          <div className="min-w-0">
            <p lang="bn" className="truncate text-[14px] leading-tight font-bold text-[var(--fg)]">
              রফিক শেখ
            </p>
            <p className="truncate text-[11px] text-[var(--ink-3)]">Free Passbook · Shetty Jewellers</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            lang="bn"
            className="inline-flex h-6 items-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2 text-[11px] font-semibold text-[var(--fg-2)]"
          >
            বাংলা
          </span>
          <StatusPill tone={statusTone}>{statusText}</StatusPill>
        </div>
      </header>

      {/* Centered Hero Metric Block + 4 Tactile Quick Actions */}
      <div className="border-b border-[var(--hairline)] bg-[var(--card)]/55 px-4 py-3.5">
        <div className="flex flex-col items-center text-center">
          <p className="eyebrow">
            <span lang="bn" className="mr-1.5 font-sans tracking-normal normal-case text-[var(--tola-gold-ink)]">
              হাতে সোনা
            </span>
            · GOLD IN HAND
          </p>
          <div className="mt-1.5">
            {screen === "settle" && state?.settlement ? (
              <p className="num font-mono text-[2rem] leading-none font-extrabold tracking-[-0.03em] text-[var(--fg)]">
                {formatInr(state.settlement.summary.payable_paise)}
              </p>
            ) : (
              <Gram mg={heroMg} size="lg" fine={screen === "passport" ? undefined : 916} />
            )}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-3)]">{heroSubLabel}</p>
        </div>

        {/* 4 Circular Tactile Quick Actions (44px compact tiles — zero horizontal overflow at 320px/390px) */}
        <div className="mt-3.5 grid grid-cols-4 gap-1.5">
          {[
            {
              key: "listen",
              label: "listen",
              Icon: Volume2,
              active: showListenSummary,
              testId: "phone-quick-listen",
              onClick: handleQuickListen,
            },
            {
              key: "cosign",
              label: "co-sign",
              Icon: ShieldCheck,
              active: screen === "issue" || screen === "week" || screen === "settle",
              testId: "phone-quick-cosign",
              onClick: () => selectTab(beatScreen),
            },
            {
              key: "qr",
              label: "qr pass",
              Icon: QrCode,
              active: showQrDrawer,
              testId: "phone-quick-qr",
              onClick: () => {
                closeListenFallback();
                setShowQrDrawer((v) => !v);
              },
            },
            {
              key: "passport",
              label: "passport",
              Icon: Award,
              active: screen === "passport",
              testId: "phone-quick-passport",
              onClick: () => selectTab("passport"),
            },
          ].map(({ key, label, Icon, active, testId, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              data-testid={testId}
              aria-pressed={active || undefined}
              className="group flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center transition-[background-color,color,border-color,scale] duration-150 active:scale-[0.95]"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-full border transition-colors ${
                  active
                    ? "border-[var(--paccha-border)] bg-[var(--vault-bg)] text-[var(--paccha-text)]"
                    : "border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg)] group-hover:border-[var(--tola-gold-border)]"
                }`}
              >
                <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="text-[10px] leading-none font-semibold text-[var(--fg-2)] lowercase">{label}</span>
            </button>
          ))}
        </div>

        {/* Spoken-summary fallback card when current screen has no ReadbackPlayer */}
        {showListenSummary && (
          <div
            role="status"
            aria-live="polite"
            data-testid="phone-listen-summary"
            className="mt-3 flex items-start justify-between gap-2 rounded-[16px] border border-[var(--paccha-border)]/45 bg-[var(--vault-bg)] px-3 py-2.5 text-xs"
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--paccha-text)] uppercase">
                {listenFallback?.speaking ? "SPEAKING SUMMARY · BENGALI" : "SUMMARY READ-BACK · CAPTIONS"}
              </p>
              <p lang="bn" className="mt-1 leading-snug font-medium text-[var(--fg)]">
                {fallbackSummary.bn}
              </p>
              <p className="mt-0.5 leading-snug text-[var(--ink-3)]">{fallbackSummary.en}</p>
            </div>
            <button
              type="button"
              aria-label="Close spoken summary"
              data-testid="phone-listen-summary-close"
              onClick={closeListenFallback}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg-2)]"
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Compact inline Rule 55 Safe-Transit QR preview drawer */}
        {showQrDrawer && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-[16px] border border-[var(--gold-hairline)] bg-[var(--card-2)] px-3 py-2.5 text-xs">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--tola-gold-ink)] uppercase">
                RULE 55 SAFE-TRANSIT
              </p>
              <p className="num truncate font-mono text-xs font-bold text-[var(--fg)]">
                R55-0014-SHETTY · 40.000 g
              </p>
            </div>
            <button
              type="button"
              aria-label="Close transit pass preview"
              onClick={() => setShowQrDrawer(false)}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg-2)]"
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Main Screen Content */}
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={screen}
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -20 }}
          transition={reduced ? reducedFade : spring.default}
          className="flex flex-1 flex-col gap-3 px-4 py-3.5"
        >
          {screen === "issue" && (
            <>
              {!r5 ? (
                <VaultActionCard>
                  <T bn="নতুন কোনো চালান নেই" en="No new challans" className="text-sm font-semibold text-[var(--fg)]" />
                  <p className="mt-2.5 text-xs text-[var(--ink-3)]">Open with you: order #09, chain</p>
                  <div className="mt-1">
                    <Gram mg={o09?.issued_mg ?? 0} size="md" />
                  </div>
                </VaultActionCard>
              ) : (
                <VaultActionCard tone="gold" testId="phone-issue">
                  <div className="flex items-center justify-between gap-2">
                    <T
                      bn="নতুন চালান · অর্ডার 14"
                      en="New challan · order #14"
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                    <Ticks count={r5.sealed ? 2 : 1} showLabel={false} />
                  </div>
                  <div className="mt-3">
                    <Gram mg={o14?.issued_mg ?? 40000} size="phone" fine={916} />
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-[var(--ink-3)]">
                    22K · wastage limit 2.50% = {formatGrams(o14?.allowed_mg ?? 1000)}
                  </p>
                </VaultActionCard>
              )}
              {r5 && !r5.sealed && (
                <>
                  <ReadbackPlayer
                    audioReady={audioReady}
                    audioLabel={audioLabel}
                    text={S03_READBACK.text}
                    en={S03_READBACK.en}
                    audioFile={S03_READBACK.audio}
                    cue={cue("S03") && !local.readbackHeard}
                    onEnded={() => local.set({ readbackHeard: true })}
                  />
                  <HaanNa
                    testId="phone-haan-issue"
                    cue={cue("S03") && local.readbackHeard}
                    pending={pending}
                    onHaan={() => {
                      local.set({ issueRejectedReason: null });
                      void perform("S03");
                    }}
                    onNa={() => {
                      local.set({ issueRejectedReason: "Karigar tapped Na (mismatch flagged)" });
                      if (r5?.id) {
                        void fetch(`/v1/events/${r5.id}/signatures`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            signer_id: "p-rafiq",
                            decision: "reject",
                            reason: "Karigar flagged weight/norm mismatch on phone",
                          }),
                        }).catch(() => undefined);
                      }
                    }}
                  />
                </>
              )}
              {r5?.sealed && (
                <VaultActionCard tone="sealed" testId="phone-issue-sealed">
                  <div className="flex items-center gap-2.5 text-[var(--paccha-text)]">
                    <Ticks count={2} showLabel={false} />
                    <T
                      bn="দুজনেই নিশ্চিত করেছেন · ট্রানজিট পাস সেভ"
                      en="Confirmed by both · QR Rule 55 Transit Pass saved offline"
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                  </div>
                </VaultActionCard>
              )}
            </>
          )}

          {screen === "return" && (
            <>
              <VaultActionCard>
                <T bn="অর্ডার 14 জমা দিন" en="Hand in order #14" className="text-sm font-semibold text-[var(--fg)]" />
                <p className="mt-2 text-xs text-[var(--ink-3)]">Issued Monday</p>
                <div className="mt-1">
                  <Gram mg={o14?.issued_mg ?? 0} size="md" />
                </div>
              </VaultActionCard>
              {done("S04") ? (
                <VaultActionCard tone="sealed" testId="phone-return-sealed">
                  <T bn="জমা নেওয়া হয়েছে" en="Return recorded" className="text-sm font-semibold text-[var(--fg)]" />
                  <div className="mt-2 flex items-end justify-between">
                    <Gram mg={o14?.returned_total_mg ?? 0} size="lg" tone="ok" />
                    <Ticks count={2} showLabel={false} />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-3)]">
                    {formatGrams(o14?.piece_mg ?? 0)} piece + {formatGrams(o14?.scrap_mg ?? 0)} scrap, from the scale
                  </p>
                </VaultActionCard>
              ) : local.returnVoiceSent ? (
                <VaultActionCard tone="gold">
                  <p className="eyebrow">YOUR VOICE NOTE · BENGALI</p>
                  <p lang="bn" className="mt-1.5 leading-relaxed text-[var(--fg)]">
                    {S04_VOICE_NOTE.transcript}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-[var(--ink-3)]">
                    “{S04_VOICE_NOTE.en}”
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ink-3)]">
                    <Clock size={12} strokeWidth={1.75} aria-hidden="true" /> Sent to Lakshmi&apos;s counter — weighing now
                  </p>
                </VaultActionCard>
              ) : (
                <VoiceNoteButton
                  audioReady={audioReady}
                  label="ভয়েস নোট পাঠান · Send voice note"
                  audioFile={S04_VOICE_NOTE.audio}
                  cue={cue("S04")}
                  onSent={() => local.set({ returnVoiceSent: true })}
                  testId="phone-voice-return"
                />
              )}
            </>
          )}

          {screen === "week" && (
            <>
              {!state?.reconcile ? (
                <VaultActionCard>
                  <T
                    bn="এই সপ্তাহের হিসাব শনিবার"
                    en="This week's check runs on Saturday"
                    className="text-sm font-semibold text-[var(--fg)]"
                  />
                </VaultActionCard>
              ) : (
                <VaultActionCard
                  tone={state.dispute?.status === "RESOLVED" ? "sealed" : "flag"}
                  testId="phone-flag"
                >
                  <div className="flex items-center gap-2 text-[var(--orange-sunshine)]">
                    <AlertTriangle size={16} strokeWidth={1.75} aria-hidden="true" />
                    <T
                      bn="অর্ডার 14: সীমার চেয়ে বেশি ঘাটতি"
                      en="Order #14: more wastage than agreed"
                      className="text-sm font-semibold"
                    />
                  </div>
                  <div className="mt-2">
                    <Gram
                      mg={flag14?.variance_mg ?? 0}
                      signed
                      size="lg"
                      tone="flag"
                      strike={state.dispute?.status === "RESOLVED"}
                    />
                  </div>
                </VaultActionCard>
              )}
              {state?.reconcile && !state.dispute && (
                <>
                  <ReadbackPlayer
                    audioReady={audioReady}
                    audioLabel={audioLabel}
                    text={S06_FLAG_READBACK.text}
                    en={S06_FLAG_READBACK.en}
                    audioFile="S06_flag_bn.mp3"
                  />
                  <VoiceNoteButton
                    audioReady={audioReady}
                    label="ভয়েসে উত্তর দিন · Reply by voice"
                    audioFile={S06_VOICE_NOTE.audio}
                    cue={cue("S06")}
                    onSent={() => void perform("S06")}
                    testId="phone-voice-dispute"
                  />
                </>
              )}
              {state?.dispute && state.dispute.status !== "RESOLVED" && (
                <>
                  <VaultActionCard>
                    <p className="eyebrow">YOUR REWORK NOTE · BENGALI</p>
                    <p lang="bn" className="mt-1.5 leading-relaxed text-[var(--fg)]">
                      {S06_VOICE_NOTE.transcript}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[var(--ink-3)]">
                      “{S06_VOICE_NOTE.en}”
                    </p>
                  </VaultActionCard>
                  {local.proposalSent ? (
                    <>
                      <ReadbackPlayer
                        audioReady={audioReady}
                        audioLabel={audioLabel}
                        text={S07_PROPOSAL.text}
                        en={S07_PROPOSAL.en}
                        audioFile="S07_proposal_bn.mp3"
                      />
                      <HaanNa
                        testId="phone-haan-proposal"
                        cue={cue("S07")}
                        pending={pending}
                        onHaan={() => void perform("S07")}
                      />
                    </>
                  ) : (
                    <p className="flex items-center gap-1.5 px-1 text-xs text-[var(--ink-3)]">
                      <Clock size={12} strokeWidth={1.75} aria-hidden="true" /> Waiting for Suresh&apos;s reply
                    </p>
                  )}
                </>
              )}
              {state?.dispute?.status === "RESOLVED" && (
                <VaultActionCard tone="sealed" testId="phone-resolved">
                  <T bn="মীমাংসা হয়েছে" en="Agreed by both" className="text-sm font-semibold text-[var(--fg)]" />
                  <p className="mt-2 text-xs text-[var(--ink-3)]">Stays on your account</p>
                  <div className="mt-1">
                    <Gram mg={state.dispute.resolved_mg ?? 0} size="lg" fine={916} />
                  </div>
                  <div className="mt-2">
                    <Ticks count={2} />
                  </div>
                </VaultActionCard>
              )}
            </>
          )}

          {screen === "settle" && (
            <>
              <VaultActionCard tone="gold" testId="phone-statement">
                <T bn="সপ্তাহ 42 · হিসাব" en="Week 42 statement" className="text-sm font-semibold text-[var(--fg)]" />
                {state?.settlement ? (
                  <>
                    <div className="mt-3 flex items-baseline justify-between gap-2">
                      <span className="text-xs text-[var(--ink-3)]">Labour + GST</span>
                      <span className="t-metric text-[1.6rem] font-bold text-[var(--fg)]">
                        {formatInr(state.settlement.summary.payable_paise)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-xs text-[var(--ink-3)]">Gold on your account</span>
                      <Gram mg={state.settlement.summary.carried_shortfall_mg} size="sm" />
                    </div>
                    <div className="mt-3">
                      <Ticks
                        count={
                          (Number(state.settlement.jeweller_approved) +
                            Number(state.settlement.karigar_approved)) as 0 | 1 | 2
                        }
                        waitingFor={
                          state.settlement.jeweller_approved && !state.settlement.karigar_approved ? "you" : undefined
                        }
                      />
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-[var(--ink-3)]">Being prepared</p>
                )}
              </VaultActionCard>
              {state?.settlement && !state.settlement.karigar_approved && (
                <>
                  <ReadbackPlayer
                    audioReady={audioReady}
                    audioLabel={audioLabel}
                    text={`সপ্তাহ ৪২ হিসাব: মজুরি ${formatInr(state.settlement.summary.payable_paise)} এবং বাকি সোনা ${formatGrams(state.settlement.summary.carried_shortfall_mg)}।`}
                    en={`Week 42 statement: ${formatInr(state.settlement.summary.payable_paise)} payable and ${formatGrams(state.settlement.summary.carried_shortfall_mg)} carried.`}
                    audioFile="S08_settle_bn.mp3"
                  />
                  <NeoButton
                    fullWidth
                    size="lg"
                    variant="paccha"
                    className={`min-h-[56px] text-base ${cue("S08") && state.settlement.jeweller_approved ? "cue" : ""}`}
                    disabled={pending}
                    onClick={() => void perform("S08", "karigar")}
                    iconLeft={<CheckCircle2 size={18} strokeWidth={2} />}
                    data-testid="phone-approve"
                  >
                    <span lang="bn">অনুমোদন</span>
                    <span className="ml-1 text-sm font-normal opacity-80">· Approve</span>
                  </NeoButton>
                </>
              )}
              {state?.payment && (
                <VaultActionCard tone="sealed" testId="phone-paid">
                  <T
                    bn="টাকা এসেছে (নমুনা)"
                    en="Payment received (simulated)"
                    className="text-sm font-semibold text-[var(--fg)]"
                  />
                  <p className="t-metric mt-2 text-[1.6rem] font-bold text-[var(--paccha-text)]">
                    {formatInr(state.payment.amount_paise)}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--ink-3)]">Simulated: no money moves in this demo</p>
                </VaultActionCard>
              )}
            </>
          )}

          {screen === "passport" && <PassportPhone followServer={followServer} />}
        </m.div>
      </AnimatePresence>

      {/* 5-Item Bottom Navigation Bar (top spotlight halo pattern) */}
      <nav
        aria-label="Karigar phone sections"
        className="mt-auto grid grid-cols-5 border-t border-[var(--hairline)] bg-[var(--card)]/90 px-1 pt-1 pb-1.5"
      >
        {BOTTOM_TABS.map(({ id, label, Icon }) => {
          const active = screen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectTab(id)}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors ${
                active ? "text-[var(--fg)]" : "text-[var(--ink-3)] hover:text-[var(--fg-2)]"
              }`}
              style={
                active
                  ? {
                      background:
                        "radial-gradient(ellipse at 50% 0%, color-mix(in oklab, var(--tola-gold) 22%, transparent), transparent 72%)",
                    }
                  : undefined
              }
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 h-[2px] w-7 -translate-x-1/2 bg-[var(--tola-gold)]"
                />
              )}
              <Icon size={17} strokeWidth={active ? 2 : 1.5} aria-hidden="true" />
              <span className="text-[10px] leading-none font-semibold lowercase">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/** S10 on the phone: Rafiq's own record and the share sheet (F-08). */
function PassportPhone({ followServer }: { followServer: boolean }) {
  const { state, cue, perform, pending } = useBeat(followServer);
  const reduced = useReducedMotion();
  const [sheet, setSheet] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const queryClient = useQueryClient();

  const toggleShare = async (token: string, revoked: boolean) => {
    setRevoking(true);
    try {
      await (revoked ? storyApi.reshare() : storyApi.revokeShare(token));
      await queryClient.invalidateQueries({ queryKey: STORY_KEY });
    } finally {
      setRevoking(false);
    }
  };

  const p = state?.passport;
  const pv = p?.summary ?? state?.passport_preview;

  return (
    <div className="relative flex flex-1 flex-col gap-3">
      <VaultActionCard tone="gold" testId="phone-passport">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TolaHallmarkSeal size={28} label="Work Passport seal" />
            <T bn="আমার কাজের পাসপোর্ট" en="My Work Passport" className="text-sm font-semibold text-[var(--fg)]" />
          </div>
          <StatusPill tone="gold">180D</StatusPill>
        </div>
        <p className="mt-3 text-xs text-[var(--ink-3)]">Gold handled, 180 days</p>
        <div className="mt-1">
          <Gram mg={pv?.grams_handled_mg ?? 0} size="lg" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--card-2)] p-2.5">
            <p className="text-[11px] text-[var(--ink-3)]">On time</p>
            <p className="t-metric mt-0.5 text-base font-bold text-[var(--fg)]">
              {pv?.on_time} of {pv?.returned}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--card-2)] p-2.5">
            <p className="text-[11px] text-[var(--ink-3)]">Wastage used</p>
            <p className="t-metric mt-0.5 text-base font-bold text-[var(--paccha-text)]">
              {pv?.allowance_used_pct_str}
            </p>
          </div>
        </div>
      </VaultActionCard>

      {p ? (
        <VaultActionCard tone={p.revoked ? undefined : "sealed"} testId="phone-shared">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
            <CheckCircle2 size={16} strokeWidth={2} className="text-[var(--paccha-text)]" aria-hidden="true" />
            Shared with {p.recipient}
          </div>
          {p.revoked ? (
            <p className="mt-1 text-xs text-[var(--ink-3)]" data-testid="phone-share-revoked">
              Taken back. Meera&apos;s link no longer opens.
            </p>
          ) : (
            <p className="mt-1 text-xs text-[var(--ink-3)]">Until 25 Oct · you can take it back any time</p>
          )}
          {p.views > 0 && !p.revoked && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--fg-2)]">
              <Eye size={12} strokeWidth={1.75} aria-hidden="true" /> Opened {p.views} time{p.views > 1 ? "s" : ""}
            </p>
          )}
          {(p.views > 0 || p.revoked) && (
            <div className="mt-3">
              <NeoButton
                size="sm"
                variant={p.revoked ? "paccha" : "ghost"}
                disabled={revoking}
                onClick={() => void toggleShare(p.token, p.revoked)}
                iconLeft={
                  p.revoked ? (
                    <Share2 size={14} strokeWidth={1.75} />
                  ) : (
                    <RotateCcw size={14} strokeWidth={1.75} />
                  )
                }
                data-testid={p.revoked ? "phone-share-again" : "phone-share-revoke"}
              >
                <span lang="bn">{p.revoked ? "আবার শেয়ার" : "ফিরিয়ে নিন"}</span>
                <span className="ml-1 font-normal opacity-80">· {p.revoked ? "Share again" : "Take it back"}</span>
              </NeoButton>
            </div>
          )}
        </VaultActionCard>
      ) : (
        <NeoButton
          fullWidth
          size="lg"
          variant="paccha"
          className={`min-h-[56px] ${cue("S10") && !sheet ? "cue" : ""}`}
          onClick={() => setSheet(true)}
          iconLeft={<Share2 size={17} strokeWidth={1.75} />}
          data-testid="phone-share-open"
        >
          <span lang="bn">শেয়ার করুন</span>
          <span className="ml-1 text-sm font-normal opacity-80">· Share</span>
        </NeoButton>
      )}

      <AnimatePresence>
        {sheet && !p && (
          <>
            <m.div
              className="absolute -inset-x-4 -top-24 bottom-[-1rem] z-30 bg-[var(--scrim)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheet(false)}
            />
            <m.div
              role="dialog"
              aria-label="Share your Work Passport"
              className="absolute -inset-x-4 bottom-[-1rem] z-40 rounded-t-[26px] border-t border-[var(--gold-hairline)] bg-[var(--card)] p-5 shadow-[var(--shadow-sheet)]"
              initial={reduced ? { opacity: 0 } : { y: "100%" }}
              animate={reduced ? { opacity: 1 } : { y: 0 }}
              exit={reduced ? { opacity: 0 } : { y: "100%" }}
              transition={reduced ? reducedFade : spring.default}
              data-testid="share-sheet"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--hairline-strong)]" />
              <p className="text-sm font-semibold text-[var(--fg)]">
                <span lang="bn">কার সাথে শেয়ার করবেন</span> · Share with
              </p>
              <div className="mt-2 flex items-center gap-3 rounded-2xl border border-[var(--gold-hairline)] bg-[var(--card-2)] p-3">
                <PersonaAvatar archetype="verifier" name="Meera Rao" size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--fg)]">Meera Rao</p>
                  <p className="truncate text-[11px] text-[var(--ink-3)]">
                    Sahyadri Co-op Credit Society (fictional)
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--fg)]">
                <span lang="bn">তিনি যা দেখতে পাবেন</span> · What she can see
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                {[
                  ["মোট সোনা · Gold handled"],
                  ["সময়মতো জমা · On-time returns"],
                  ["ঘাটতির হিসাব · Wastage vs norm"],
                  ["বিবাদ · Disputes"],
                ].map(([s]) => (
                  <Checkbox key={s} defaultSelected isReadOnly variant="secondary">
                    <Checkbox.Content className="text-xs text-[var(--fg)]">
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                      {s}
                    </Checkbox.Content>
                  </Checkbox>
                ))}
              </div>
              <p className="mt-3 text-xs text-[var(--ink-3)]">
                <span lang="bn">৭ দিনের জন্য। যেকোনো সময় ফিরিয়ে নিতে পারেন।</span> · For 7 days, revocable anytime.
              </p>
              <NeoButton
                fullWidth
                size="lg"
                variant="paccha"
                className={`mt-3 min-h-[52px] ${cue("S10") ? "cue" : ""}`}
                disabled={pending}
                onClick={() => void perform("S10").then(() => setSheet(false))}
                data-testid="phone-share-confirm"
              >
                <span lang="bn">৭ দিনের জন্য শেয়ার করুন</span>
                <span className="ml-1 font-normal opacity-80">· Share for 7 days</span>
              </NeoButton>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
