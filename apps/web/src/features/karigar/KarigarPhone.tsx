"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Checkbox } from "@heroui/react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  Globe,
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
import { fineMg, formatGrams, formatInr } from "@/lib/units";
import { useSessionStore } from "@/stores/session";
import { useStageLocal } from "@/stores/stage";
import {
  PHONE_LANG_OPTIONS,
  getPhoneLangOption,
  useStoryStore,
  type PhoneLang,
} from "@/stores/story";

type PhoneScreen = "issue" | "return" | "week" | "settle" | "passport";

type LocalizedText = Record<PhoneLang, string>;

const PHONE_COPY: Record<
  PhoneLang,
  {
    passbookSub: string;
    goldInHand: string;
    quickActions: { listen: string; cosign: string; qr: string; passport: string };
    tabs: Record<PhoneScreen, string>;
    haan: string;
    na: string;
    naNotice: string;
    approve: string;
    share: string;
    shareAgain: string;
    takeBack: string;
    sendVoiceNote: string;
    replyByVoice: string;
    voiceNoteEyebrow: string;
    reworkNoteEyebrow: string;
    speakingLabel: string;
    summaryCaptionsLabel: string;
    shareWithHeading: string;
    whatSheSeesHeading: string;
    shareDurationNote: string;
    shareConfirmCta: string;
    shareChecks: readonly string[];
  }
> = {
  hi: {
    passbookSub: "मुफ़्त पासबुक · Shetty Jewellers",
    goldInHand: "हाथ में सोना",
    quickActions: { listen: "सुनें", cosign: "सहमति", qr: "QR पास", passport: "पासपोर्ट" },
    tabs: {
      issue: "होम",
      return: "वापसी",
      week: "हफ़्ता",
      settle: "हिसाब",
      passport: "पासपोर्ट",
    },
    haan: "हाँ, ठीक है",
    na: "नहीं, गड़बड़ है",
    naNotice: "अस्वीकृत · सुरेश को सूचना भेजी गई।",
    approve: "मंज़ूर करें",
    share: "शेयर करें",
    shareAgain: "फिर से शेयर",
    takeBack: "वापस लें",
    sendVoiceNote: "वॉइस नोट भेजें · Send voice note",
    replyByVoice: "आवाज़ में जवाब दें · Reply by voice",
    voiceNoteEyebrow: "आपका वॉइस नोट · HINDI",
    reworkNoteEyebrow: "आपका मरम्मत नोट · HINDI",
    speakingLabel: "बोल रहा है · HINDI",
    summaryCaptionsLabel: "सारांश रीड-बैक · CAPTIONS",
    shareWithHeading: "किसके साथ शेयर करें",
    whatSheSeesHeading: "वे क्या देख पाएँगी",
    shareDurationNote: "7 दिन के लिए। कभी भी वापस ले सकते हैं।",
    shareConfirmCta: "7 दिन के लिए शेयर करें",
    shareChecks: [
      "कुल सोना · Gold handled",
      "समय पर वापसी · On-time returns",
      "घटत का हिसाब · Wastage vs norm",
      "विवाद · Disputes",
    ],
  },
  en: {
    passbookSub: "Free Passbook · Shetty Jewellers",
    goldInHand: "Gold in hand",
    quickActions: { listen: "Listen", cosign: "Co-sign", qr: "QR pass", passport: "Passport" },
    tabs: {
      issue: "Home",
      return: "Return",
      week: "Week",
      settle: "Settle",
      passport: "Passport",
    },
    haan: "Yes, looks right",
    na: "No, flag mismatch",
    naNotice: "Flagged · Suresh notified; nothing signed.",
    approve: "Approve",
    share: "Share passport",
    shareAgain: "Share again",
    takeBack: "Take it back",
    sendVoiceNote: "Send voice note",
    replyByVoice: "Reply by voice",
    voiceNoteEyebrow: "YOUR VOICE NOTE · ENGLISH",
    reworkNoteEyebrow: "YOUR REWORK NOTE · ENGLISH",
    speakingLabel: "SPEAKING SUMMARY · ENGLISH",
    summaryCaptionsLabel: "SUMMARY READ-BACK · CAPTIONS",
    shareWithHeading: "Share with",
    whatSheSeesHeading: "What she can see",
    shareDurationNote: "For 7 days, revocable anytime.",
    shareConfirmCta: "Share for 7 days",
    shareChecks: [
      "Gold handled",
      "On-time returns",
      "Wastage vs norm",
      "Disputes",
    ],
  },
  kn: {
    passbookSub: "ಉಚಿತ ಪಾಸ್‌ಬುಕ್ · Shetty Jewellers",
    goldInHand: "ಕೈಯಲ್ಲಿರುವ ಚಿನ್ನ",
    quickActions: { listen: "ಕೇಳಿ", cosign: "ಸಹಿ", qr: "QR ಪಾಸ್", passport: "ಪಾಸ್‌ಪೋರ್ಟ್" },
    tabs: {
      issue: "ಹೋಮ್",
      return: "ವಾಪಸು",
      week: "ವಾರ",
      settle: "ಲೆಕ್ಕ",
      passport: "ಪಾಸ್‌ಪೋರ್ಟ್",
    },
    haan: "ಹೌದು, ಸರಿ ಇದೆ",
    na: "ಇಲ್ಲ, ತಪ್ಪಿದೆ",
    naNotice: "ನಿರಾಕರಿಸಲಾಗಿದೆ · ಸುರೇಶ್ ಅವರಿಗೆ ತಿಳಿಸಲಾಗಿದೆ.",
    approve: "ಅನುಮೋದಿಸಿ",
    share: "ಹಂಚಿಕೊಳ್ಳಿ",
    shareAgain: "ಮತ್ತೆ ಹಂಚಿ",
    takeBack: "ಹಿಂಪಡೆಯಿರಿ",
    sendVoiceNote: "ಧ್ವನಿ ಸಂದೇಶ ಕಳುಹಿಸಿ · Send voice note",
    replyByVoice: "ಧ್ವನಿಯಲ್ಲಿ ಉತ್ತರಿಸಿ · Reply by voice",
    voiceNoteEyebrow: "ನಿಮ್ಮ ಧ್ವನಿ ಸಂದೇಶ · KANNADA",
    reworkNoteEyebrow: "ನಿಮ್ಮ ರಿವರ್ಕ್ ಟಿಪ್ಪಣಿ · KANNADA",
    speakingLabel: "ಹೇಳುತ್ತಿದೆ · KANNADA",
    summaryCaptionsLabel: "ಸಾರಾಂಶ ಓದುವಿಕೆ · CAPTIONS",
    shareWithHeading: "ಯಾರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಬೇಕು",
    whatSheSeesHeading: "ಅವರು ನೋಡಬಹುದಾದ ಮಾಹಿತಿ",
    shareDurationNote: "7 ದಿನಗಳಿಗೆ. ಯಾವಾಗ ಬೇಕಾದರೂ ಹಿಂಪಡೆಯಬಹುದು.",
    shareConfirmCta: "7 ದಿನಗಳಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ",
    shareChecks: [
      "ಒಟ್ಟು ಚಿನ್ನ · Gold handled",
      "ಸಮಯಕ್ಕೆ ವಾಪಸು · On-time returns",
      "ವೇಸ್ಟೇಜ್ ಲೆಕ್ಕ · Wastage vs norm",
      "ವಿವಾದಗಳು · Disputes",
    ],
  },
};

/** Primary script first, concise English subtitle underneath when in Hindi or Kannada. */
function T({
  text,
  lang,
  className = "",
}: {
  text: LocalizedText;
  lang: PhoneLang;
  className?: string;
}) {
  if (lang === "en") {
    return (
      <span lang="en" className={`flex flex-col ${className}`}>
        <span>{text.en}</span>
      </span>
    );
  }
  return (
    <span className={`flex flex-col gap-0.5 ${className}`}>
      <span lang={lang}>{text[lang]}</span>
      <span className="text-[0.8em] font-normal text-[var(--ink-3)]">{text.en}</span>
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
  const variant = tone === "gold" || tone === "sealed" ? "raised" : "default";
  return (
    <VelvetCard
      variant={variant}
      padding="sm"
      className="rounded-[14px]"
      data-testid={testId}
    >
      {children}
    </VelvetCard>
  );
}

/** Haan / Na: 54px grease-proof NeoPOP touch target, single-click responsive, preserves data-disabled contract. */
function HaanNa({
  lang,
  onHaan,
  onNa,
  cue,
  testId,
  pending,
}: {
  lang: PhoneLang;
  onHaan: () => void;
  onNa?: () => void;
  cue: boolean;
  testId: string;
  pending: boolean;
}) {
  const [said, setSaid] = useState<"na" | null>(null);
  const copy = PHONE_COPY[lang];

  return (
    <div className="flex flex-col gap-2.5">
      <NeoButton
        fullWidth
        size="lg"
        variant="paccha"
        onClick={onHaan}
        disabled={pending}
        className={`min-h-[54px] text-sm ${cue ? "cue" : ""}`}
        iconLeft={<CheckCircle2 size={18} strokeWidth={2} />}
        data-testid={testId}
      >
        <span lang={lang}>{copy.haan}</span>
        {lang !== "en" && <span className="ml-1 font-normal opacity-80">· Haan</span>}
      </NeoButton>
      <NeoButton
        fullWidth
        size="md"
        variant="ghost"
        className="min-h-[48px]"
        onClick={() => {
          setSaid("na");
          onNa?.();
        }}
        data-testid={`${testId}-na`}
      >
        <span lang={lang}>{copy.na}</span>
        {lang !== "en" && <span className="ml-1 font-normal opacity-75">· Na</span>}
      </NeoButton>
      {said === "na" && (
        <p className="text-center text-xs leading-relaxed text-[var(--orange-sunshine)]" data-testid={`${testId}-na-msg`}>
          <span lang={lang}>{copy.naNotice}</span>{" "}
          {lang !== "en" && (
            <span className="text-[var(--ink-3)]">Left waiting; nothing signed until he confirms.</span>
          )}
        </p>
      )}
    </div>
  );
}

const BOTTOM_TABS: ReadonlyArray<{
  id: PhoneScreen;
  englishLabel: string;
  Icon: typeof Home;
}> = [
  { id: "issue", englishLabel: "Home", Icon: Home },
  { id: "return", englishLabel: "Return", Icon: Scale },
  { id: "week", englishLabel: "Week", Icon: ShieldCheck },
  { id: "settle", englishLabel: "Settle", Icon: Receipt },
  { id: "passport", englishLabel: "Passport", Icon: Award },
];

export function KarigarPhone({ followServer = false }: { followServer?: boolean }) {
  const { state, step, done, cue, perform, pending } = useBeat(followServer);
  const local = useStageLocal();
  const phoneLang = useStoryStore((s) => s.phoneLang);
  const setPhoneLang = useStoryStore((s) => s.setPhoneLang);
  const localePinned = useSessionStore((s) => s.localePinned);
  const reduced = useReducedMotion();
  const queryClient = useQueryClient();

  const [tabOverride, setTabOverride] = useState<{ forStep: number; tab: PhoneScreen } | null>(null);
  const [showQrDrawer, setShowQrDrawer] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [listenFallback, setListenFallback] = useState<{
    forStep: number;
    screen: PhoneScreen;
    speaking: boolean;
  } | null>(null);

  const langMenuRef = useRef<HTMLDivElement>(null);

  // Sync with SiteNav language selector when pinned to Hindi, English, or Kannada
  useEffect(() => {
    if (localePinned === "hi" || localePinned === "en" || localePinned === "kn") {
      setPhoneLang(localePinned);
    }
  }, [localePinned, setPhoneLang]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [langMenuOpen]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const langMeta = getPhoneLangOption(phoneLang);
  const copy = PHONE_COPY[phoneLang];
  const audioReady = state?.audio_source !== "placeholder";
  const audioLabel = audioSourceLabel(state?.audio_source);
  const o14 = order14(state);
  const o09 = state?.orders.find((o) => o.code === "#09");
  const flag14 = state?.reconcile?.rows.find((r) => r.order === "#14");
  const r5 = eventById(state, "R5");
  const p = state?.passport;
  const pv = p?.summary ?? state?.passport_preview;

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

  const fallbackSummary: LocalizedText = (() => {
    if (screen === "return") {
      if (done("S04")) {
        const ret = formatGrams(o14?.returned_total_mg ?? 38_620);
        return {
          hi: `ऑर्डर 14 की वापसी दर्ज हुई: ${ret}।`,
          kn: `ಆರ್ಡರ್ 14 ವಾಪಸು ದಾಖಲಾಗಿದೆ: ${ret}.`,
          en: `Order #14 return recorded: ${ret} from the scale.`,
        };
      }
      const iss = formatGrams(o14?.issued_mg ?? 40_000);
      return {
        hi: `ऑर्डर 14 जमा करें। सोमवार को ${iss} जारी हुआ था।`,
        kn: `ಆರ್ಡರ್ 14 ಮರಳಿಸಿ. ಸೋಮವಾರ ${iss} ನೀಡಲಾಗಿತ್ತು.`,
        en: `Hand in Order #14. Issued ${iss} on Monday.`,
      };
    }
    if (screen === "week") {
      if (!state?.reconcile) {
        return {
          hi: "इस हफ़्ते का मिलान शनिवार को होगा।",
          kn: "ಈ ವಾರದ ಲೆಕ್ಕ ಶನಿವಾರ ನಡೆಯುತ್ತದೆ.",
          en: "This week's check runs on Saturday.",
        };
      }
      if (state.dispute?.status === "RESOLVED") {
        const res = formatGrams(state.dispute.resolved_mg ?? 0);
        return {
          hi: `ऑर्डर 14 का निपटारा हो गया। आपके खाते में ${res} है।`,
          kn: `ಆರ್ಡರ್ 14 ವಿವಾದ ಬಗೆಹರಿದಿದೆ. ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ${res} ಉಳಿದಿದೆ.`,
          en: `Order #14 dispute resolved. ${res} stays on your account.`,
        };
      }
      const vStr = formatGrams(Math.abs(flag14?.variance_mg ?? 0));
      return {
        hi: `ऑर्डर 14: तय सीमा से ${vStr} अधिक घटत है।`,
        kn: `ಆರ್ಡರ್ 14: ಒಪ್ಪಿದ ಮಿತಿಗಿಂತ ${vStr} ಹೆಚ್ಚು ವೇಸ್ಟೇಜ್ ಆಗಿದೆ.`,
        en: `Order #14: ${vStr} more wastage than agreed.`,
      };
    }
    if (screen === "settle") {
      if (state?.settlement) {
        const pay = formatInr(state.settlement.summary.payable_paise);
        const car = formatGrams(state.settlement.summary.carried_shortfall_mg);
        return {
          hi: `हफ़्ता 42 हिसाब: मज़दूरी ${pay} और बाकी सोना ${car}।`,
          kn: `ವಾರ 42 ಲೆಕ್ಕ: ಮಜೂರಿ ${pay} ಮತ್ತು ಬಾಕಿ ಚಿನ್ನ ${car}.`,
          en: `Week 42 statement: ${pay} payable and ${car} carried.`,
        };
      }
      return {
        hi: "हफ़्ता 42 का हिसाब तैयार हो रहा है।",
        kn: "ವಾರ 42 ಲೆಕ್ಕ ಸಿದ್ಧವಾಗುತ್ತಿದೆ.",
        en: "Week 42 statement is being prepared.",
      };
    }
    if (screen === "passport") {
      const handled = formatGrams(pv?.grams_handled_mg ?? 0);
      return {
        hi: `आपका 180 दिन का वर्क पासपोर्ट: ${handled} सोना, ${pv?.on_time ?? 0} बार समय पर वापसी।`,
        kn: `ನಿಮ್ಮ 180 ದಿನಗಳ ವರ್ಕ್ ಪಾಸ್‌ಪೋರ್ಟ್: ${handled} ಚಿನ್ನ, ${pv?.on_time ?? 0} ಬಾರಿ ಸಮಯಕ್ಕೆ ವಾಪಸು.`,
        en: `180-day Work Passport: ${handled} gold handled, ${pv?.on_time ?? 0} of ${pv?.returned ?? 0} on time.`,
      };
    }
    if (r5?.sealed) {
      const iss = formatGrams(o14?.issued_mg ?? 40_000);
      return {
        hi: `ऑर्डर 14, ${iss} सोना, दोनों ने हस्ताक्षर किए हैं।`,
        kn: `ಆರ್ಡರ್ 14, ${iss} ಚಿನ್ನ, ಇಬ್ಬರೂ ಸಹಿ ಮಾಡಿದ್ದಾರೆ.`,
        en: `Order #14, ${iss}, signed by both.`,
      };
    }
    const open = formatGrams(o09?.issued_mg ?? 0);
    return {
      hi: `कोई नया चालान नहीं है। ऑर्डर 09 (${open}) खुला है।`,
      kn: `ಹೊಸ ಚಲನ್ ಇಲ್ಲ. ಆರ್ಡರ್ 09 (${open}) ಬಾಕಿ ಇದೆ.`,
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
        const spokenText = phoneLang === "en" ? fallbackSummary.en : fallbackSummary[phoneLang];
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.lang = langMeta.bcp47;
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
    setLangMenuOpen(false);
    setShareSheetOpen(false);
    closeListenFallback();
    setTabOverride(tab === beatScreen ? null : { forStep: step.index, tab });
  };

  const toggleShare = async (token: string, revoked: boolean) => {
    setRevoking(true);
    try {
      await (revoked ? storyApi.reshare() : storyApi.revokeShare(token));
      await queryClient.invalidateQueries({ queryKey: STORY_KEY });
    } finally {
      setRevoking(false);
    }
  };

  // Hero metric figure synced to active beat
  const heroMg =
    screen === "return" && done("S04")
      ? o14?.returned_total_mg ?? 38_620
      : screen === "issue" && r5
        ? o14?.issued_mg ?? 40_000
        : screen === "passport"
          ? pv?.grams_handled_mg ?? 194_000
          : (o14?.issued_mg ?? 0) + (o09?.issued_mg ?? 0);

  const heroSubLabel =
    screen === "settle" && state?.settlement
      ? `Week 42 · ${formatInr(state.settlement.summary.payable_paise)} payable`
      : screen === "passport"
        ? "180-day verified gold handled"
        : screen === "return" && done("S04")
          ? "Returned · scale-locked 916 ppt"
          : r5
            ? `${formatGrams(fineMg(heroMg, 916), false)} g fine · Order #14 · 22K`
            : `${formatGrams(fineMg(heroMg, 916), false)} g fine · Order #09`;

  const statusTone =
    screen === "week" && state?.reconcile && state.dispute?.status !== "RESOLVED"
      ? ("live" as const)
      : r5?.sealed || done("S04") || state?.dispute?.status === "RESOLVED"
        ? ("sealed" as const)
        : ("gold" as const);

  const statusText =
    statusTone === "live" ? "REVIEW" : statusTone === "sealed" ? "SEALED" : "LIVE VAULT";

  const issuedMg = o14?.issued_mg ?? 40_000;
  const issuedFineStr = formatGrams(fineMg(issuedMg, 916), false);

  return (
    <div
      className="relative flex h-full min-h-0 flex-col bg-[var(--pop-black)] text-[var(--fg)]"
      data-testid="karigar-phone"
    >
      {/* Static Top Header — roomy, zero truncation, interactive language switcher */}
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2.5 border-b border-[var(--hairline)] bg-[var(--pop-black)] px-4 pt-2.5 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <PersonaAvatar archetype="karigar" name="Rafiq Sheikh" size="sm" haloState="signed" />
          <div className="min-w-0">
            <p lang={phoneLang} className="truncate text-[14.5px] leading-tight font-bold text-[var(--fg)]">
              {langMeta.karigarName}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--ink-3)]">{copy.passbookSub}</p>
          </div>
        </div>

        {/* Interactive Phone Language Switcher */}
        <div ref={langMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={langMenuOpen}
            aria-label={`Change phone language (current: ${langMeta.englishName})`}
            data-testid="phone-lang-trigger"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--tola-gold-border)]/70 bg-[var(--card-2)] px-2.5 text-[11.5px] font-semibold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] hover:bg-[var(--card-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
          >
            <Globe size={12} strokeWidth={1.8} className="text-[var(--tola-gold-ink)]" aria-hidden="true" />
            <span lang={phoneLang}>{langMeta.shortLabel}</span>
            <ChevronDown
              size={12}
              strokeWidth={2}
              className={`text-[var(--ink-3)] transition-transform duration-150 ${langMenuOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {langMenuOpen && (
            <div
              role="menu"
              aria-label="Choose phone language"
              data-testid="phone-lang-menu"
              className="absolute right-0 top-[calc(100%+6px)] z-50 w-44 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-card)]"
            >
              {PHONE_LANG_OPTIONS.map((opt) => {
                const selected = phoneLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    data-testid={`phone-lang-${opt.code}`}
                    onClick={() => {
                      setPhoneLang(opt.code);
                      setLangMenuOpen(false);
                    }}
                    className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[var(--tola-gold)] text-[var(--text-on-gold)]"
                        : "text-[var(--fg)] hover:bg-[var(--card-2)]"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span lang={opt.code}>{opt.nativeLabel}</span>
                      {opt.code !== "en" && (
                        <span className={`font-mono text-[10.5px] font-normal ${selected ? "opacity-85" : "text-[var(--ink-3)]"}`}>
                          {opt.englishName}
                        </span>
                      )}
                    </span>
                    {selected ? <Check size={13} strokeWidth={2.5} aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* Scrollable Middle Viewport (Summary Strip + Active Screen Content) */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--hairline-strong)_transparent]">
        {/* Compact, Airy Vault Balance Strip + 4 Tactile Quick Actions */}
        <section className="border-b border-[var(--hairline)] bg-[var(--card)]/45 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">
                <span lang={phoneLang} className="font-sans tracking-normal normal-case text-[var(--tola-gold-ink)]">
                  {copy.goldInHand}
                </span>
                {phoneLang !== "en" && <span className="ml-1.5">· GOLD IN HAND</span>}
              </p>
              <div className="mt-1">
                {screen === "settle" && state?.settlement ? (
                  <p className="num font-mono text-[1.65rem] leading-none font-extrabold tracking-[-0.03em] text-[var(--fg)]">
                    {formatInr(state.settlement.summary.payable_paise)}
                  </p>
                ) : (
                  <Gram mg={heroMg} size="lg" />
                )}
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--ink-3)]">{heroSubLabel}</p>
            </div>
            <StatusPill tone={statusTone} className="mt-0.5 shrink-0">
              {statusText}
            </StatusPill>
          </div>

          {/* 4 Circular Tactile Quick Actions */}
          <div className="mt-3.5 grid grid-cols-4 gap-2">
            {[
              {
                key: "listen",
                label: copy.quickActions.listen,
                ariaLabel: "Listen to read-back",
                Icon: Volume2,
                active: showListenSummary,
                testId: "phone-quick-listen",
                onClick: handleQuickListen,
              },
              {
                key: "cosign",
                label: copy.quickActions.cosign,
                ariaLabel: "Co-sign active step",
                Icon: ShieldCheck,
                active: screen === "issue" || screen === "week" || screen === "settle",
                testId: "phone-quick-cosign",
                onClick: () => selectTab(beatScreen),
              },
              {
                key: "qr",
                label: copy.quickActions.qr,
                ariaLabel: "Toggle Rule 55 QR pass",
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
                label: copy.quickActions.passport,
                ariaLabel: "Open Work Passport",
                Icon: Award,
                active: screen === "passport",
                testId: "phone-quick-passport",
                onClick: () => selectTab("passport"),
              },
            ].map(({ key, label, ariaLabel, Icon, active, testId, onClick }) => (
              <button
                key={key}
                type="button"
                onClick={onClick}
                data-testid={testId}
                aria-label={ariaLabel}
                aria-pressed={active || undefined}
                className="group flex min-h-[48px] flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1 text-center transition-[background-color,color,border-color,scale] duration-150 active:scale-[0.95]"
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
                <span lang={phoneLang} className="text-[10.5px] leading-none font-semibold text-[var(--fg-2)]">
                  {label}
                </span>
              </button>
            ))}
          </div>

          {/* Spoken-summary fallback card when current screen has no ReadbackPlayer */}
          {showListenSummary && (
            <div
              role="status"
              aria-live="polite"
              data-testid="phone-listen-summary"
              className="mt-3.5 flex items-start justify-between gap-2.5 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3.5 py-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--paccha-text)] uppercase">
                  {listenFallback?.speaking ? copy.speakingLabel : copy.summaryCaptionsLabel}
                </p>
                <p lang={phoneLang} className="mt-1 leading-relaxed font-medium text-[var(--fg)]">
                  {fallbackSummary[phoneLang]}
                </p>
                {phoneLang !== "en" && (
                  <p className="mt-1 leading-snug text-[var(--ink-3)]">{fallbackSummary.en}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close spoken summary"
                data-testid="phone-listen-summary-close"
                onClick={closeListenFallback}
                className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg-2)]"
              >
                <X size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Compact inline Rule 55 Safe-Transit QR preview drawer */}
          {showQrDrawer && (
            <div className="mt-3.5 flex items-center justify-between gap-2.5 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3.5 py-3 text-xs">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--tola-gold-ink)] uppercase">
                  RULE 55 SAFE-TRANSIT
                </p>
                <p className="num mt-0.5 truncate font-mono text-xs font-bold text-[var(--fg)]">
                  R55-0014-SHETTY · 40.000 g
                </p>
              </div>
              <button
                type="button"
                aria-label="Close transit pass preview"
                onClick={() => setShowQrDrawer(false)}
                className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg-2)]"
              >
                <X size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Main Active Screen Content */}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={screen}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
            transition={reduced ? reducedFade : spring.default}
            className="flex flex-col gap-3.5 px-4 py-4"
          >
            {screen === "issue" && (
              <>
                {!r5 ? (
                  <VaultActionCard>
                    <T
                      lang={phoneLang}
                      text={{
                        hi: "अभी कोई नया चालान नहीं",
                        kn: "ಇನ್ನೂ ಹೊಸ ಚಲನ್ ಇಲ್ಲ",
                        en: "No new challans yet",
                      }}
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                    <p className="mt-3 text-xs text-[var(--ink-3)]">Open with you · Order #09 (chain)</p>
                    <div className="mt-1.5">
                      <Gram mg={o09?.issued_mg ?? 0} size="md" />
                    </div>
                  </VaultActionCard>
                ) : (
                  <VaultActionCard tone="gold" testId="phone-issue">
                    <div className="flex items-start justify-between gap-2">
                      <T
                        lang={phoneLang}
                        text={{
                          hi: "नया चालान · ऑर्डर #14",
                          kn: "ಹೊಸ ಚಲನ್ · ಆರ್ಡರ್ #14",
                          en: "New challan · Order #14",
                        }}
                        className="text-sm font-semibold text-[var(--fg)]"
                      />
                      <Ticks count={r5.sealed ? 2 : 1} showLabel={false} />
                    </div>
                    {/* Clean structured receipt grid — avoids repeating a huge 40.000 g display */}
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--card)]/80 px-3 py-2.5">
                        <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--ink-3)] uppercase">
                          Issued · 22K
                        </p>
                        <p className="num mt-1 font-mono text-[15px] font-bold text-[var(--fg)]">
                          {formatGrams(issuedMg)}
                        </p>
                        <p className="num mt-0.5 font-mono text-[11px] text-[var(--tola-gold-ink)]">
                          {issuedFineStr} g fine
                        </p>
                      </div>
                      <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--card)]/80 px-3 py-2.5">
                        <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--ink-3)] uppercase">
                          Wastage limit
                        </p>
                        <p className="num mt-1 font-mono text-[15px] font-bold text-[var(--fg)]">2.50%</p>
                        <p className="num mt-0.5 font-mono text-[11px] text-[var(--ink-3)]">
                          = {formatGrams(o14?.allowed_mg ?? 1000)}
                        </p>
                      </div>
                    </div>
                  </VaultActionCard>
                )}

                {r5 && !r5.sealed && (
                  <>
                    <ReadbackPlayer
                      lang={phoneLang}
                      audioReady={audioReady}
                      audioLabel={audioLabel}
                      text={S03_READBACK[phoneLang]}
                      en={S03_READBACK.en}
                      audioFile={S03_READBACK.audio}
                      cue={cue("S03") && !local.readbackHeard}
                      onEnded={() => local.set({ readbackHeard: true })}
                    />
                    <HaanNa
                      lang={phoneLang}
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
                    <div className="flex items-start gap-2.5 text-[var(--paccha-text)]">
                      <Ticks count={2} showLabel={false} />
                      <T
                        lang={phoneLang}
                        text={{
                          hi: "दोनों की सहमति पक्की · ट्रांज़िट पास सेव",
                          kn: "ಇಬ್ಬರೂ ದೃಢಪಡಿಸಿದ್ದಾರೆ · ಟ್ರಾನ್ಸಿಟ್ ಪಾಸ್ ಉಳಿಸಲಾಗಿದೆ",
                          en: "Confirmed by both · QR Rule 55 Transit Pass saved offline",
                        }}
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
                  <T
                    lang={phoneLang}
                    text={{
                      hi: "ऑर्डर #14 जमा करें",
                      kn: "ಆರ್ಡರ್ #14 ಮರಳಿಸಿ",
                      en: "Hand in order #14",
                    }}
                    className="text-sm font-semibold text-[var(--fg)]"
                  />
                  <p className="mt-2.5 text-xs text-[var(--ink-3)]">Issued Monday · 22K plain bangles</p>
                  <div className="mt-1.5">
                    <Gram mg={o14?.issued_mg ?? 0} size="md" />
                  </div>
                </VaultActionCard>

                {done("S04") ? (
                  <VaultActionCard tone="sealed" testId="phone-return-sealed">
                    <T
                      lang={phoneLang}
                      text={{
                        hi: "वापसी दर्ज हो गई",
                        kn: "ವಾಪಸು ದಾಖಲಾಗಿದೆ",
                        en: "Return recorded",
                      }}
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                    <div className="mt-2.5 flex items-end justify-between">
                      <Gram mg={o14?.returned_total_mg ?? 0} size="lg" tone="ok" />
                      <Ticks count={2} showLabel={false} />
                    </div>
                    <p className="mt-2 font-mono text-[11px] text-[var(--ink-3)]">
                      {formatGrams(o14?.piece_mg ?? 0)} piece + {formatGrams(o14?.scrap_mg ?? 0)} scrap, from the scale
                    </p>
                  </VaultActionCard>
                ) : local.returnVoiceSent ? (
                  <VaultActionCard tone="gold">
                    <p className="eyebrow">{copy.voiceNoteEyebrow}</p>
                    <p lang={phoneLang} className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
                      {S04_VOICE_NOTE[phoneLang]}
                    </p>
                    {phoneLang !== "en" && (
                      <p className="mt-1.5 text-xs leading-snug text-[var(--ink-3)]">
                        “{S04_VOICE_NOTE.en}”
                      </p>
                    )}
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--ink-3)]">
                      <Clock size={12} strokeWidth={1.75} aria-hidden="true" /> Sent to Lakshmi&apos;s counter — weighing now
                    </p>
                  </VaultActionCard>
                ) : (
                  <VoiceNoteButton
                    audioReady={audioReady}
                    label={copy.sendVoiceNote}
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
                      lang={phoneLang}
                      text={{
                        hi: "इस हफ़्ते का हिसाब शनिवार को",
                        kn: "ಈ ವಾರದ ಲೆಕ್ಕ ಶನಿವಾರ",
                        en: "This week's check runs on Saturday",
                      }}
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                  </VaultActionCard>
                ) : (
                  <VaultActionCard
                    tone={state.dispute?.status === "RESOLVED" ? "sealed" : "flag"}
                    testId="phone-flag"
                  >
                    <div className="flex items-start gap-2 text-[var(--orange-sunshine)]">
                      <AlertTriangle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <T
                        lang={phoneLang}
                        text={{
                          hi: "ऑर्डर #14: तय सीमा से ज़्यादा घटत",
                          kn: "ಆರ್ಡರ್ #14: ಒಪ್ಪಿದ ಮಿತಿಗಿಂತ ಹೆಚ್ಚು ವೇಸ್ಟೇಜ್",
                          en: "Order #14: more wastage than agreed",
                        }}
                        className="text-sm font-semibold"
                      />
                    </div>
                    <div className="mt-2.5">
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
                      lang={phoneLang}
                      audioReady={audioReady}
                      audioLabel={audioLabel}
                      text={S06_FLAG_READBACK[phoneLang]}
                      en={S06_FLAG_READBACK.en}
                      audioFile="S06_flag_hi.mp3"
                    />
                    <VoiceNoteButton
                      audioReady={audioReady}
                      label={copy.replyByVoice}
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
                      <p className="eyebrow">{copy.reworkNoteEyebrow}</p>
                      <p lang={phoneLang} className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
                        {S06_VOICE_NOTE[phoneLang]}
                      </p>
                      {phoneLang !== "en" && (
                        <p className="mt-1.5 text-xs leading-snug text-[var(--ink-3)]">
                          “{S06_VOICE_NOTE.en}”
                        </p>
                      )}
                    </VaultActionCard>
                    {local.proposalSent ? (
                      <>
                        <ReadbackPlayer
                          lang={phoneLang}
                          audioReady={audioReady}
                          audioLabel={audioLabel}
                          text={S07_PROPOSAL[phoneLang]}
                          en={S07_PROPOSAL.en}
                          audioFile="S07_proposal_hi.mp3"
                        />
                        <HaanNa
                          lang={phoneLang}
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
                    <T
                      lang={phoneLang}
                      text={{
                        hi: "दोनों की सहमति से निपटारा",
                        kn: "ಇಬ್ಬರ ಒಪ್ಪಿಗೆಯಿಂದ ಇತ್ಯರ್ಥ",
                        en: "Agreed by both",
                      }}
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                    <p className="mt-2.5 text-xs text-[var(--ink-3)]">Stays on your account</p>
                    <div className="mt-1">
                      <Gram mg={state.dispute.resolved_mg ?? 0} size="lg" fine={916} />
                    </div>
                    <div className="mt-2.5">
                      <Ticks count={2} />
                    </div>
                  </VaultActionCard>
                )}
              </>
            )}

            {screen === "settle" && (
              <>
                <VaultActionCard tone="gold" testId="phone-statement">
                  <T
                    lang={phoneLang}
                    text={{
                      hi: "हफ़्ता 42 · साप्ताहिक हिसाब",
                      kn: "ವಾರ 42 · ವಾರದ ಲೆಕ್ಕ",
                      en: "Week 42 statement",
                    }}
                    className="text-sm font-semibold text-[var(--fg)]"
                  />
                  {state?.settlement ? (
                    <>
                      <div className="mt-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs text-[var(--ink-3)]">Labour + GST</span>
                        <span className="t-metric text-[1.55rem] font-bold text-[var(--fg)]">
                          {formatInr(state.settlement.summary.payable_paise)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between gap-2">
                        <span className="text-xs text-[var(--ink-3)]">Gold on your account</span>
                        <Gram mg={state.settlement.summary.carried_shortfall_mg} size="sm" />
                      </div>
                      <div className="mt-3.5">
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
                    <p className="mt-2.5 text-xs text-[var(--ink-3)]">Being prepared</p>
                  )}
                </VaultActionCard>

                {state?.settlement && !state.settlement.karigar_approved && (
                  <>
                    <ReadbackPlayer
                      lang={phoneLang}
                      audioReady={audioReady}
                      audioLabel={audioLabel}
                      text={
                        phoneLang === "kn"
                          ? `ವಾರ 42 ಲೆಕ್ಕ: ಮಜೂರಿ ${formatInr(state.settlement.summary.payable_paise)} ಮತ್ತು ಬಾಕಿ ಚಿನ್ನ ${formatGrams(state.settlement.summary.carried_shortfall_mg)}.`
                          : `हफ़्ता 42 हिसाब: मज़दूरी ${formatInr(state.settlement.summary.payable_paise)} और बाकी सोना ${formatGrams(state.settlement.summary.carried_shortfall_mg)}।`
                      }
                      en={`Week 42 statement: ${formatInr(state.settlement.summary.payable_paise)} payable and ${formatGrams(state.settlement.summary.carried_shortfall_mg)} carried.`}
                      audioFile="S08_settle_hi.mp3"
                    />
                    <NeoButton
                      fullWidth
                      size="lg"
                      variant="paccha"
                      className={`min-h-[54px] text-base ${cue("S08") && state.settlement.jeweller_approved ? "cue" : ""}`}
                      disabled={pending}
                      onClick={() => void perform("S08", "karigar")}
                      iconLeft={<CheckCircle2 size={18} strokeWidth={2} />}
                      data-testid="phone-approve"
                    >
                      <span lang={phoneLang}>{copy.approve}</span>
                      {phoneLang !== "en" && <span className="ml-1 text-sm font-normal opacity-80">· Approve</span>}
                    </NeoButton>
                  </>
                )}

                {state?.payment && (
                  <VaultActionCard tone="sealed" testId="phone-paid">
                    <T
                      lang={phoneLang}
                      text={{
                        hi: "भुगतान प्राप्त (सिमुलेटेड)",
                        kn: "ಪಾವತಿ ಬಂದಿದೆ (ಸಿಮ್ಯುಲೇಟೆಡ್)",
                        en: "Payment received (simulated)",
                      }}
                      className="text-sm font-semibold text-[var(--fg)]"
                    />
                    <p className="t-metric mt-2.5 text-[1.55rem] font-bold text-[var(--paccha-text)]">
                      {formatInr(state.payment.amount_paise)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[var(--ink-3)]">Simulated: no money moves in this demo</p>
                  </VaultActionCard>
                )}
              </>
            )}

            {screen === "passport" && (
              <div className="flex flex-col gap-3.5">
                <VaultActionCard tone="gold" testId="phone-passport">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <TolaHallmarkSeal size={28} label="Work Passport seal" />
                      <T
                        lang={phoneLang}
                        text={{
                          hi: "मेरा वर्क पासपोर्ट",
                          kn: "ನನ್ನ ವರ್ಕ್ ಪಾಸ್‌ಪೋರ್ಟ್",
                          en: "My Work Passport",
                        }}
                        className="text-sm font-semibold text-[var(--fg)]"
                      />
                    </div>
                    <StatusPill tone="gold">180D</StatusPill>
                  </div>
                  <p className="mt-3 text-xs text-[var(--ink-3)]">Gold handled, 180 days</p>
                  <div className="mt-1">
                    <Gram mg={pv?.grams_handled_mg ?? 0} size="lg" />
                  </div>
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--card-2)] p-3">
                      <p className="text-[11px] text-[var(--ink-3)]">On time</p>
                      <p className="t-metric mt-0.5 text-base font-bold text-[var(--fg)]">
                        {pv?.on_time} of {pv?.returned}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--card-2)] p-3">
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
                      <p className="mt-1.5 text-xs text-[var(--ink-3)]" data-testid="phone-share-revoked">
                        Taken back. Meera&apos;s link no longer opens.
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-[var(--ink-3)]">Until 25 Oct · you can take it back any time</p>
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
                          <span lang={phoneLang}>{p.revoked ? copy.shareAgain : copy.takeBack}</span>
                          {phoneLang !== "en" && (
                            <span className="ml-1 font-normal opacity-80">
                              · {p.revoked ? "Share again" : "Take it back"}
                            </span>
                          )}
                        </NeoButton>
                      </div>
                    )}
                  </VaultActionCard>
                ) : (
                  <NeoButton
                    fullWidth
                    size="lg"
                    variant="paccha"
                    className={`min-h-[54px] ${cue("S10") && !shareSheetOpen ? "cue" : ""}`}
                    onClick={() => setShareSheetOpen(true)}
                    iconLeft={<Share2 size={17} strokeWidth={1.75} />}
                    data-testid="phone-share-open"
                  >
                    <span lang={phoneLang}>{copy.share}</span>
                    {phoneLang !== "en" && <span className="ml-1 text-sm font-normal opacity-80">· Share</span>}
                  </NeoButton>
                )}
              </div>
            )}
          </m.div>
        </AnimatePresence>
      </div>

      {/* Static Pinned 5-Item Bottom Navigation Bar — ALWAYS visible without scrolling */}
      <nav
        aria-label="Karigar phone sections"
        data-testid="phone-bottom-nav"
        className="z-20 grid shrink-0 grid-cols-5 border-t border-[var(--hairline-strong)] bg-[var(--card)]/95 px-1.5 pt-1.5 pb-1.5 backdrop-blur-md"
      >
        {BOTTOM_TABS.map(({ id, englishLabel, Icon }) => {
          const active = screen === id;
          const tabLabel = copy.tabs[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectTab(id)}
              aria-current={active ? "page" : undefined}
              aria-label={englishLabel}
              data-testid={`phone-tab-${id}`}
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
              <span lang={phoneLang} className="text-[10.5px] leading-none font-semibold">
                {tabLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Passport Share Sheet anchored to the phone viewport root (never clipped by scroll) */}
      <AnimatePresence>
        {shareSheetOpen && !p && (
          <>
            <m.div
              className="absolute inset-0 z-30 bg-[var(--scrim)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShareSheetOpen(false)}
            />
            <m.div
              role="dialog"
              aria-label="Share your Work Passport"
              className="absolute inset-x-0 bottom-0 z-40 rounded-t-[18px] border-t border-[var(--hairline-strong)] bg-[var(--card)] p-5 shadow-[var(--shadow-sheet)]"
              initial={reduced ? { opacity: 0 } : { y: "100%" }}
              animate={reduced ? { opacity: 1 } : { y: 0 }}
              exit={reduced ? { opacity: 0 } : { y: "100%" }}
              transition={reduced ? reducedFade : spring.default}
              data-testid="share-sheet"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--hairline-strong)]" />
              <p className="text-sm font-semibold text-[var(--fg)]">
                <span lang={phoneLang}>{copy.shareWithHeading}</span>
                {phoneLang !== "en" && " · Share with"}
              </p>
              <div className="mt-2.5 flex items-center gap-3 rounded-2xl border border-[var(--gold-hairline)] bg-[var(--card-2)] p-3">
                <PersonaAvatar archetype="verifier" name="Meera Rao" size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--fg)]">Meera Rao</p>
                  <p className="truncate text-[11px] text-[var(--ink-3)]">
                    Sahyadri Co-op Credit Society (fictional)
                  </p>
                </div>
              </div>
              <p className="mt-3.5 text-sm font-semibold text-[var(--fg)]">
                <span lang={phoneLang}>{copy.whatSheSeesHeading}</span>
                {phoneLang !== "en" && " · What she can see"}
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                {copy.shareChecks.map((s) => (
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
                <span lang={phoneLang}>{copy.shareDurationNote}</span>
                {phoneLang !== "en" && " · For 7 days, revocable anytime."}
              </p>
              <NeoButton
                fullWidth
                size="lg"
                variant="paccha"
                className={`mt-3.5 min-h-[52px] ${cue("S10") ? "cue" : ""}`}
                disabled={pending}
                onClick={() => void perform("S10").then(() => setShareSheetOpen(false))}
                data-testid="phone-share-confirm"
              >
                <span lang={phoneLang}>{copy.shareConfirmCta}</span>
                {phoneLang !== "en" && <span className="ml-1 font-normal opacity-80">· Share for 7 days</span>}
              </NeoButton>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
