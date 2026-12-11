"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  CloudOff,
  MessageSquareText,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import {
  IconTile,
  ListGroup,
  NeoButton,
  SegmentedControl,
  SlideToSign,
  StatusPill,
  VelvetCard,
} from "@/components/ui";
import { PhoneFrame } from "@/components/tola/Devices";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { Gram } from "@/components/tola/Gram";
import { KarigarPhone } from "@/features/karigar/KarigarPhone";
import { getStepByIndex } from "@/features/story/steps";
import { useStoryState } from "@/features/story/useStory";
import {
  enqueueOfflineDraft,
  listOfflineDrafts,
  signOfflineDraft,
  syncOutboxNow as flushOfflineOutbox,
} from "@/lib/offlineOutbox";
import { formatGrams, formatInr } from "@/lib/units";
import { useSessionStore } from "@/stores/session";
import { getPhoneLangOption, useStoryStore } from "@/stores/story";

export type KarigarLang = "bn" | "kn" | "hi";

const KARIGAR_LANG_META: Record<
  KarigarLang,
  {
    englishName: string;
    bcp47: string;
    yes: string;
    no: string;
    listen: string;
    speaking: string;
    vaultTagline: string;
    pendingBadge: string;
  }
> = {
  bn: {
    englishName: "Bengali",
    bcp47: "bn-IN",
    yes: "হ্যাঁ",
    no: "না",
    listen: "শুনুন",
    speaking: "বলছে…",
    vaultTagline: "আমার সোনার হিসাব",
    pendingBadge: "আপনার সই বাকি",
  },
  kn: {
    englishName: "Kannada",
    bcp47: "kn-IN",
    yes: "ಹೌದು",
    no: "ಇಲ್ಲ",
    listen: "ಕೇಳಿ",
    speaking: "ಹೇಳುತ್ತಿದೆ…",
    vaultTagline: "ನನ್ನ ಚಿನ್ನದ ಲೆಕ್ಕ",
    pendingBadge: "ನಿಮ್ಮ ಸಹಿ ಬಾಕಿ ಇದೆ",
  },
  hi: {
    englishName: "Hindi",
    bcp47: "hi-IN",
    yes: "हाँ",
    no: "ना",
    listen: "सुनें",
    speaking: "बोल रहा है…",
    vaultTagline: "मेरे सोने का हिसाब",
    pendingBadge: "आपका हस्ताक्षर बाकी",
  },
};

function inferKarigarNativeLang(karigarId: string, apiLang?: string | null): KarigarLang {
  if (apiLang === "kn" || karigarId === "p-manju") return "kn";
  if (apiLang === "hi") return "hi";
  return "bn";
}

function resolvePendingWeightMg(payload: Record<string, unknown>): number | null {
  for (const key of ["gold_mg", "net_gold_mg", "gross_mg", "weight_mg", "piece_mg"] as const) {
    const val = payload[key];
    if (typeof val === "number" && Number.isInteger(val)) return val;
  }
  return null;
}

function resolvePendingOrderCode(ev: { id: string; order_id?: string | null; payload: Record<string, unknown> }): string {
  if (typeof ev.payload.order === "string" && ev.payload.order.trim()) return ev.payload.order;
  if (typeof ev.order_id === "string" && ev.order_id.trim()) return ev.order_id;
  return ev.id;
}

export function buildParcelReadbackText(
  ev: { id: string; event_type: string; order_id?: string | null; payload: Record<string, unknown> },
  lang: KarigarLang,
): string {
  const orderCode = resolvePendingOrderCode(ev);
  const weightMg = resolvePendingWeightMg(ev.payload);
  const grams = weightMg !== null ? (weightMg / 1000).toFixed(3) : "0.000";
  const fineness = typeof ev.payload.fineness === "number" ? ev.payload.fineness : 916;
  const karat = fineness === 999 ? "24K" : fineness === 750 ? "18K" : "22K";
  const isReturn = ev.event_type === "RETURN";

  if (lang === "kn") {
    return isReturn
      ? `ಶೆಟ್ಟಿ ಜುವೆಲ್ಲರ್ಸ್ ಆರ್ಡರ್ ${orderCode}: ನೀವು ಮರಳಿಸಿದ ${grams} ಗ್ರಾಂ ${karat} ಚಿನ್ನ ದಾಖಲಾಗಿದೆ. ಸರಿಯಾಗಿದ್ದರೆ ಹೌದು ಒತ್ತಿರಿ.`
      : `ಶೆಟ್ಟಿ ಜುವೆಲ್ಲರ್ಸ್ ಆರ್ಡರ್ ${orderCode}: ನಿಮಗೆ ${grams} ಗ್ರಾಂ ${karat} ಚಿನ್ನ ನೀಡಲಾಗುತ್ತಿದೆ. ಸರಿಯಾಗಿದ್ದರೆ ಹೌದು ಒತ್ತಿರಿ.`;
  }
  if (lang === "hi") {
    return isReturn
      ? `शेट्टी ज्वेलर्स ऑर्डर ${orderCode}: आपकी ${grams} ग्राम ${karat} सोने की वापसी दर्ज हुई है। सही हो तो हाँ दबाएँ।`
      : `शेट्टी ज्वेलर्स ऑर्डर ${orderCode}: आपको ${grams} ग्राम ${karat} सोना जारी किया जा रहा है। सही हो तो हाँ दबाएँ।`;
  }
  return isReturn
    ? `শেঠি জুয়েলার্স অর্ডার ${orderCode}: আপনার ফেরত দেওয়া ${grams} গ্রাম ${karat} সোনা নথিভুক্ত হয়েছে। ঠিক থাকলে হ্যাঁ চাপুন।`
    : `শেঠি জুয়েলার্স অর্ডার ${orderCode}: আপনাকে ${grams} গ্রাম ${karat} সোনা দেওয়া হচ্ছে। ঠিক থাকলে হ্যাঁ চাপুন।`;
}

const PHONE_QUERY = "(max-width: 639px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

interface WorkspaceData {
  karigar: {
    id: string;
    name: string;
    native_name: string;
    lang?: string;
    vishwakarma_id: string | null;
    pm_vishwakarma_digital_txns: number;
  };
  shop_balances: Array<{
    shop_id: string;
    shop_name: string;
    city: string;
    open_gross_mg: number;
    active_orders: string[];
    on_tola: boolean;
  }>;
  pending_events: Array<{
    id: string;
    event_type: string;
    order_id?: string | null;
    timestamp: string;
    payload: Record<string, unknown>;
  }>;
  unsettled_kharchi_paise: number;
}

interface ConsentRow {
  id: string;
  purpose_code: string;
  lang: string;
  granted: boolean;
  notice_sha256: string;
}

const CONSENT_LABELS: Record<string, { bn: string; kn: string; hi: string; en: string }> = {
  C1_VOICE_LEDGER: {
    bn: "ভয়েস রিড-ব্যাক ও লেজার সই",
    kn: "ಧ್ವನಿ ಓದುವಿಕೆ ಮತ್ತು ಲೆಡ್ಜರ್ ಸಹಿ",
    hi: "वॉइस रीड-बैक और लेजर हस्ताक्षर",
    en: "Voice read-back & ledger co-signing",
  },
  C2_SCALE_PHOTO: {
    bn: "দাঁড়িপাল্লার ছবি সংরক্ষণ",
    kn: "ತಕ್ಕಡಿ ಡಿಸ್‌ಪ್ಲೇ ಫೋಟೋ ಸಂಗ್ರಹ",
    hi: "कांटे के डिस्प्ले की फ़ोटो संग्रह",
    en: "Scale display photo archive",
  },
  C3_WORK_PASSPORT: {
    bn: "ওয়ার্ক পাসপোর্ট শেয়ারিং",
    kn: "ವರ್ಕ್ ಪಾಸ್‌ಪೋರ್ಟ್ ಹಂಚಿಕೆ",
    hi: "वर्क पासपोर्ट साझाकरण",
    en: "Work Passport lender sharing",
  },
  C4_WHATSAPP_IVR: {
    bn: "হোয়াটসঅ্যাপ ও আইভিআর বার্তা",
    kn: "ವಾಟ್ಸಾಪ್ ಮತ್ತು ಐವಿಆರ್ ಸಂದೇಶಗಳು",
    hi: "व्हाट्सएप और आईवीआर सूचनाएं",
    en: "WhatsApp / IVR notifications",
  },
};

const MOBILE_SURFACE_OPTIONS = [
  { value: "vault", label: "Live Vault", ariaLabel: "Live Karigar Vault" },
  { value: "story", label: "Stage Phone", ariaLabel: "Stage Story Phone Mirror" },
] as const;

const KARIGAR_OPTIONS = [
  { value: "p-rafiq", label: "Rafiq", ariaLabel: "Rafiq Sheikh" },
  { value: "p-manju", label: "Manjunath", ariaLabel: "Manjunath Achar" },
  { value: "p-subrata", label: "Subrata", ariaLabel: "Subrata Pal" },
] as const;

/**
 * /karigar: Standalone Multi-Shop Karigar Vault + DPDP Consents + Offline Outbox + Live Phone Mirror (ROUTE-03).
 */
export function KarigarMirror() {
  const { data } = useStoryState(true);
  const onPhone = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
  const step = getStepByIndex(Math.min(data?.done.length ?? 0, 12));
  const phoneLang = useStoryStore((s) => s.phoneLang);
  const phoneLangMeta = getPhoneLangOption(phoneLang);
  const localePinned = useSessionStore((s) => s.localePinned);
  const [karigarId, setKarigarId] = useState<string>("p-rafiq");
  const [activeLang, setActiveLang] = useState<KarigarLang>("bn");
  const [mobileSurface, setMobileSurface] = useState<"vault" | "story">("vault");
  const [ws, setWs] = useState<WorkspaceData | null>(null);
  const [consents, setConsents] = useState<ConsentRow[]>([]);
  const [munimAnswer, setMunimAnswer] = useState<{
    en: string;
    native: string;
    lang: KarigarLang;
    tts_verbalized?: string;
  } | null>(null);
  const [munimSpeaking, setMunimSpeaking] = useState(false);
  const [speakingEventId, setSpeakingEventId] = useState<string | null>(null);
  const [parcelCaptions, setParcelCaptions] = useState<Record<string, { text: string; lang: KarigarLang }>>({});
  const [playedReadbackIds, setPlayedReadbackIds] = useState<Record<string, boolean>>({});
  const [munimAudioNote, setMunimAudioNote] = useState<string | null>(null);
  const [outboxPending, setOutboxPending] = useState(0);
  const [outboxFeedback, setOutboxFeedback] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [signingEventId, setSigningEventId] = useState<string | null>(null);
  const [togglingConsent, setTogglingConsent] = useState<string | null>(null);
  const [flushingOutbox, setFlushingOutbox] = useState(false);
  const [munimBusy, setMunimBusy] = useState(false);
  const signLock = useRef(false);
  const consentLock = useRef(false);
  const outboxLock = useRef(false);
  const munimLock = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (localePinned === "bn" || localePinned === "kn" || localePinned === "hi") {
      setActiveLang(localePinned);
    } else {
      setActiveLang(inferKarigarNativeLang(karigarId, ws?.karigar.lang));
    }
  }, [localePinned, karigarId, ws?.karigar.lang]);

  const stopReadbackAudio = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancellation errors
      }
    }
    setMunimSpeaking(false);
    setSpeakingEventId(null);
  }, []);

  useEffect(() => stopReadbackAudio, [stopReadbackAudio]);

  useEffect(() => {
    listOfflineDrafts()
      .then((rows) => setOutboxPending(rows.filter((r) => !r.synced).length))
      .catch(() => undefined);
  }, []);

  const queueOfflineSafetyNote = async () => {
    if (outboxLock.current) return;
    outboxLock.current = true;
    setOutboxFeedback(null);
    try {
      const signedDraft = signOfflineDraft({
        event_id: `OFF-${Date.now()}`,
        pair_id: `PAIR-SHETTY-${karigarId.toUpperCase()}`,
        shop_id: "shop-shetty",
        karigar_id: karigarId,
        event_type: "DISPUTE_OPEN",
        weight_mg: 130,
        fineness_ppt: 916,
        note: "Recorded offline within 14-day MSMED Sec 2(b) safety window",
        queued_at: new Date().toISOString(),
        synced: false,
      });
      await enqueueOfflineDraft(signedDraft);
      const rows = await listOfflineDrafts();
      setOutboxPending(rows.filter((r) => !r.synced).length);
      setOutboxFeedback({
        tone: "info",
        text: `Queued Ed25519-signed draft ${signedDraft.event_id} (sig ${signedDraft.karigar_sig_hex.slice(0, 12)}…).`,
      });
    } catch (err) {
      setOutboxFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to sign and queue offline draft.",
      });
    } finally {
      outboxLock.current = false;
    }
  };

  const loadWorkspace = useCallback(
    async (kid = karigarId) => {
      try {
        const [wRes, cRes] = await Promise.all([
          fetch(`/v1/shops/karigar/${kid}/workspace`),
          fetch(`/v1/shops/karigar/${kid}/consents`),
        ]);
        if (wRes.ok) setWs((await wRes.json()) as WorkspaceData);
        if (cRes.ok) {
          const cJson = await cRes.json();
          setConsents(cJson.consents ?? []);
        }
      } catch {
        // Offline-first resilience: keep existing UI & offline outbox accessible
      }
    },
    [karigarId],
  );

  const syncOutboxNow = async () => {
    if (outboxLock.current) return;
    outboxLock.current = true;
    setFlushingOutbox(true);
    setOutboxFeedback(null);
    try {
      const result = await flushOfflineOutbox();
      setOutboxPending(result.pendingCount);
      if (result.ok) {
        setOutboxFeedback({
          tone: "success",
          text: result.message ?? `Synced ${result.syncedCount} signed draft(s) to /v1/sync.`,
        });
        await loadWorkspace(karigarId);
      } else {
        setOutboxFeedback({
          tone: "error",
          text: result.error ?? "Failed to sync offline outbox.",
        });
      }
    } catch (err) {
      setOutboxFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Network error syncing outbox.",
      });
    } finally {
      outboxLock.current = false;
      setFlushingOutbox(false);
    }
  };

  useEffect(() => {
    void loadWorkspace(karigarId);
  }, [karigarId, data?.done.length, loadWorkspace]);

  const signPending = async (evId: string, decision: "approve" | "reject") => {
    if (signLock.current) return;
    signLock.current = true;
    setSigningEventId(evId);
    setWorkspaceError(null);
    try {
      const res = await fetch(`/v1/events/${evId}/signatures`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signer_id: karigarId,
          decision,
          auto_demo_sign: decision === "approve",
          readback_played: Boolean(playedReadbackIds[evId]),
          reason: decision === "reject" ? "Karigar rejected on standalone mobile inbox" : undefined,
        }),
      });
      if (!res.ok) {
        setWorkspaceError(`Could not record signature for ${evId} (HTTP ${res.status}).`);
        return;
      }
      await loadWorkspace(karigarId);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Network error while signing event.");
    } finally {
      signLock.current = false;
      setSigningEventId(null);
    }
  };

  const toggleConsent = async (c: ConsentRow) => {
    if (consentLock.current) return;
    consentLock.current = true;
    setTogglingConsent(c.id);
    setWorkspaceError(null);
    try {
      const res = await fetch(`/v1/shops/karigar/${karigarId}/consents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose_code: c.purpose_code, granted: !c.granted, lang: activeLang }),
      });
      if (!res.ok) {
        setWorkspaceError(`Failed to update consent ${c.purpose_code} (HTTP ${res.status}).`);
        return;
      }
      await loadWorkspace(karigarId);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Network error updating consent.");
    } finally {
      consentLock.current = false;
      setTogglingConsent(null);
    }
  };

  const speakMunimReadback = useCallback(
    async (
      spokenText: string,
      options?: { lang?: KarigarLang; eventId?: string; vars?: Record<string, unknown> },
    ) => {
      stopReadbackAudio();
      if (!spokenText) return;
      const targetLang = options?.lang ?? activeLang;
      setMunimSpeaking(true);
      setSpeakingEventId(options?.eventId ?? null);
      setMunimAudioNote(null);

      const clearSpeaking = () => {
        setMunimSpeaking(false);
        setSpeakingEventId(null);
      };

      const speakWithBrowserSynthesis = () => {
        if (
          typeof window !== "undefined" &&
          "speechSynthesis" in window &&
          typeof SpeechSynthesisUtterance !== "undefined"
        ) {
          const utterance = new SpeechSynthesisUtterance(spokenText);
          utterance.lang = /[\u0C80-\u0CFF]/.test(spokenText)
            ? "kn-IN"
            : /[\u0900-\u097F]/.test(spokenText)
              ? "hi-IN"
              : /[\u0980-\u09FF]/.test(spokenText)
                ? "bn-IN"
                : KARIGAR_LANG_META[targetLang].bcp47;
          utterance.onend = clearSpeaking;
          utterance.onerror = clearSpeaking;
          window.speechSynthesis.speak(utterance);
          setMunimAudioNote(`Speaking in ${KARIGAR_LANG_META[targetLang].englishName} via SpeechSynthesis`);
          return true;
        }
        return false;
      };

      try {
        const rbRes = await fetch("/v1/voice/readback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(options?.eventId ? { event_id: options.eventId } : {}),
            lang: targetLang,
            vars: { ...(options?.vars ?? {}), text: spokenText, karigar_id: karigarId },
          }),
        });
        if (rbRes.ok) {
          const rb = (await rbRes.json()) as {
            audio_b64?: string | null;
            audio_url?: string | null;
            cached?: boolean;
            source?: string;
          };
          if (rb.audio_b64 && (!rb.cached || rb.source === "live")) {
            const audio = new Audio(`data:audio/wav;base64,${rb.audio_b64}`);
            activeAudioRef.current = audio;
            audio.onended = clearSpeaking;
            audio.onerror = () => {
              if (!speakWithBrowserSynthesis()) clearSpeaking();
            };
            await audio.play();
            setMunimAudioNote(`Playing synthesized ${KARIGAR_LANG_META[targetLang].englishName} voice read-back`);
            return;
          }
          if (speakWithBrowserSynthesis()) {
            return;
          }
          if (rb.audio_url) {
            const audio = new Audio(rb.audio_url);
            activeAudioRef.current = audio;
            audio.onended = clearSpeaking;
            audio.onerror = clearSpeaking;
            await audio.play();
            setMunimAudioNote("Playing cached voice read-back");
            return;
          }
        }
      } catch {
        // Fall through to browser SpeechSynthesis
      }

      if (!speakWithBrowserSynthesis()) {
        clearSpeaking();
        setMunimAudioNote("Read-back text displayed (audio playback unavailable in this environment).");
      }
    },
    [activeLang, karigarId, stopReadbackAudio],
  );

  const speakParcelReadback = useCallback(
    async (ev: WorkspaceData["pending_events"][number]) => {
      const text = buildParcelReadbackText(ev, activeLang);
      setParcelCaptions((prev) => ({ ...prev, [ev.id]: { text, lang: activeLang } }));
      setPlayedReadbackIds((prev) => ({ ...prev, [ev.id]: true }));
      await speakMunimReadback(text, {
        lang: activeLang,
        eventId: ev.id,
        vars: { ...ev.payload, order: resolvePendingOrderCode(ev) },
      });
    },
    [activeLang, speakMunimReadback],
  );

  const askMunim = async (options?: { speak?: boolean }) => {
    if (munimLock.current) return;
    munimLock.current = true;
    setMunimBusy(true);
    setWorkspaceError(null);
    try {
      const res = await fetch("/v1/agents/karigar-munim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karigar_id: karigarId,
          question: "How much gold and kharchi do I hold?",
          lang: activeLang,
        }),
      });
      if (!res.ok) {
        setWorkspaceError(`Karigar Munim request failed (HTTP ${res.status}).`);
        return;
      }
      const d = (await res.json()) as { answer_en: string; answer_bn: string; tts_verbalized?: string };
      const nativeAnswer =
        activeLang === "bn" ? d.answer_bn : d.tts_verbalized || d.answer_en;
      setMunimAnswer({
        en: d.answer_en,
        native: nativeAnswer,
        lang: activeLang,
        tts_verbalized: d.tts_verbalized,
      });
      if (options?.speak) {
        await speakMunimReadback(d.tts_verbalized || nativeAnswer || d.answer_en, { lang: activeLang });
      }
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Network error reaching Karigar Munim.");
    } finally {
      munimLock.current = false;
      setMunimBusy(false);
    }
  };

  const totalOpenGoldMg = ws?.shop_balances.reduce((acc, sb) => acc + sb.open_gross_mg, 0) ?? 0;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Offline IndexedDB Outbox panel — ALWAYS rendered in the DOM (never hidden behind an inactive tab)
  const offlineOutboxPanel = (
    <VelvetCard
      id="karigar-outbox-section"
      variant="raised"
      padding="md"
      data-testid="karigar-offline-outbox"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={outboxPending > 0 ? "live" : "sealed"}>
              <span className="inline-flex items-center gap-1.5">
                <CloudOff size={11} strokeWidth={2} aria-hidden="true" />
                <span>{outboxPending > 0 ? "QUEUED OFFLINE" : "OUTBOX SYNCED"}</span>
              </span>
            </StatusPill>
            <span className="font-mono text-[11px] text-[var(--ink-3)]">MSMED Sec 2(b)</span>
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--fg)]">
            Offline IndexedDB Outbox: {outboxPending} unsynced item(s) · 14-Day Private Safety Window Active
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-3)]">
            Zero-signal karkhana basements queue Ed25519-signed receipts locally and auto-flush to /v1/sync.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <NeoButton
            size="md"
            variant="ghost"
            disabled={flushingOutbox}
            className="min-h-[56px]"
            onClick={() => void queueOfflineSafetyNote()}
          >
            Queue offline safety note
          </NeoButton>
          {outboxPending > 0 ? (
            <NeoButton
              size="md"
              variant="paccha"
              disabled={flushingOutbox}
              className="min-h-[56px]"
              iconLeft={<RefreshCw size={15} strokeWidth={2} />}
              onClick={() => void syncOutboxNow()}
            >
              <span className="inline-grid">
                <span className={flushingOutbox ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={flushingOutbox}>
                  Flush {outboxPending} to /v1/sync
                </span>
                <span className={flushingOutbox ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!flushingOutbox}>
                  Syncing…
                </span>
              </span>
            </NeoButton>
          ) : null}
        </div>
      </div>
      {outboxFeedback && (
        <div
          role={outboxFeedback.tone === "error" ? "alert" : "status"}
          data-testid="outbox-sync-feedback"
          className={`flex items-start gap-2 rounded-[12px] border px-3 py-2 text-xs font-medium ${
            outboxFeedback.tone === "error"
              ? "border-[var(--danger)]/45 bg-[var(--danger-bg)] text-[var(--danger-text)]"
              : outboxFeedback.tone === "success"
                ? "border-[var(--paccha-border)]/50 bg-[var(--vault-bg)] text-[var(--paccha-text)]"
                : "border-[var(--gold-hairline)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]"
          }`}
        >
          {outboxFeedback.tone === "error" ? (
            <AlertTriangle size={14} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={14} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span>{outboxFeedback.text}</span>
        </div>
      )}
    </VelvetCard>
  );

  const copy = KARIGAR_LANG_META[activeLang];

  // Pending Co-Signatures Inbox hoisted to the top so P-02 sees pending parcels above the fold at 360x800
  const pendingCoSignInbox =
    ws && ws.pending_events.length > 0 ? (
      <VelvetCard
        id="karigar-pending-section"
        variant="gold"
        padding="md"
        data-testid="karigar-pending-inbox"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow text-[var(--tola-gold-ink)]">
              PENDING CO-SIGNATURES ({ws.pending_events.length})
            </p>
            <p lang={activeLang} className="mt-0.5 text-xs font-semibold text-[var(--fg-2)]">
              {copy.pendingBadge}
            </p>
          </div>
          <StatusPill tone="gold">DUAL-SIGN REQUIRED</StatusPill>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {ws.pending_events.map((ev) => {
            const parcelMg = resolvePendingWeightMg(ev.payload);
            const orderCode = resolvePendingOrderCode(ev);
            const isParcelSpeaking = speakingEventId === ev.id;
            const caption = parcelCaptions[ev.id];
            return (
              <div
                key={ev.id}
                data-testid={`pending-parcel-${ev.id}`}
                className="flex flex-col gap-3 rounded-[18px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[var(--fg)]">
                      {ev.id} · {ev.event_type} · {orderCode}
                    </p>
                    <p className="num mt-0.5 font-mono text-sm font-semibold text-[var(--tola-gold-ink)]">
                      {parcelMg !== null ? formatGrams(parcelMg) : "Weighed parcel"}{" "}
                      <span className="text-xs font-normal text-[var(--ink-3)]">
                        · {ev.timestamp.slice(0, 16)}
                      </span>
                    </p>
                  </div>
                </div>

                {/* >= 56px Grease-Proof Per-Parcel Spoken Read-Back CTA */}
                <NeoButton
                  size="md"
                  variant={isParcelSpeaking ? "paccha" : "gold"}
                  className="min-h-[56px] w-full justify-center whitespace-normal text-center"
                  aria-label={`Play voice read-back in ${copy.englishName} for ${ev.event_type} ${orderCode}${parcelMg !== null ? ` (${formatGrams(parcelMg)})` : ""}`}
                  data-testid={`pending-readback-${ev.id}`}
                  onClick={() => void speakParcelReadback(ev)}
                >
                  <span aria-hidden="true">🔊</span>{" "}
                  <span lang={activeLang}>{isParcelSpeaking ? copy.speaking : copy.listen}</span> ·{" "}
                  {isParcelSpeaking ? "Speaking…" : "Play Read-Back"}
                </NeoButton>

                {caption && (
                  <p
                    lang={caption.lang}
                    data-testid={`pending-readback-text-${ev.id}`}
                    className="rounded-[10px] border border-[var(--gold-hairline)] bg-[var(--card)] px-3 py-2 text-xs font-medium leading-relaxed text-[var(--fg)]"
                  >
                    {caption.text}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <NeoButton
                    size="md"
                    variant="paccha"
                    disabled={signingEventId !== null}
                    className="min-h-[56px]"
                    aria-label={`Approve ${ev.id} (${copy.yes})`}
                    onClick={() => void signPending(ev.id, "approve")}
                  >
                    <span lang={activeLang}>{copy.yes}</span> · Approve
                  </NeoButton>
                  <NeoButton
                    size="md"
                    variant="ghost"
                    disabled={signingEventId !== null}
                    className="min-h-[56px]"
                    aria-label={`Reject ${ev.id} (${copy.no})`}
                    onClick={() => void signPending(ev.id, "reject")}
                  >
                    <span lang={activeLang}>{copy.no}</span> · Reject
                  </NeoButton>
                </div>

                <SlideToSign
                  label={`slide to co-sign ${ev.id} · ${copy.yes}`}
                  onSign={() => void signPending(ev.id, "approve")}
                />
              </div>
            );
          })}
        </div>
      </VelvetCard>
    ) : null;

  const workspaceCards = (
    <div className="flex flex-col gap-5">
      {/* Hoisted Pending Co-Signatures Inbox — immediately above the fold on 360x800 */}
      {pendingCoSignInbox}

      {/* Dark Vault Karigar Hero Card */}
      <VelvetCard variant="gold" padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <PersonaAvatar
              archetype="karigar"
              name={ws?.karigar.name ?? "Rafiq Sheikh"}
              nativeName={ws?.karigar.native_name ?? "রফিক শেখ"}
              haloState={munimAnswer ? "speaking" : "signed"}
              size="md"
            />
            <div className="min-w-0">
              <p className="eyebrow">
                MY FREE GOLD PASSBOOK · <span lang={activeLang}>{copy.vaultTagline}</span>
              </p>
              <h1 className="t-section mt-1 text-[var(--fg)]">My gold across shops</h1>
              <p className="mt-0.5 truncate text-xs text-[var(--ink-3)]">
                {ws ? `${ws.karigar.name} · ${ws.karigar.native_name} · Free forever` : "Loading karigar passbook…"}
              </p>
            </div>
          </div>
          <SegmentedControl
            ariaLabel="Switch karigar profile"
            options={KARIGAR_OPTIONS}
            value={karigarId}
            onChange={(v) => {
              stopReadbackAudio();
              setMunimAnswer(null);
              setMunimAudioNote(null);
              setWorkspaceError(null);
              setKarigarId(v);
              setActiveLang(
                localePinned === "hi" ? "hi" : inferKarigarNativeLang(v, null),
              );
            }}
            size="sm"
          />
        </div>

        {/* Monumental Gold-in-Hand Readout */}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-[var(--hairline)] pt-5">
          <div>
            <p className="eyebrow">TOTAL GOLD HELD ACROSS SHOPS</p>
            <div className="mt-2">
              <Gram mg={totalOpenGoldMg} size="xl" fine={916} />
            </div>
          </div>
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <StatusPill tone="sealed">ED25519 HARDWARE KEY</StatusPill>
            {ws ? (
              <p className="num font-mono text-xs text-[var(--ink-3)]">
                Kharchi due:{" "}
                <span className="font-bold text-[var(--fg)]">{formatInr(ws.unsettled_kharchi_paise)}</span> · PM
                Vishwakarma: <span className="font-bold text-[var(--tola-gold-ink)]">{ws.karigar.pm_vishwakarma_digital_txns}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* 4 Circular 64px Tactile Quick Actions */}
        <div className="mt-6 grid grid-cols-2 justify-items-center gap-2.5 border-t border-[var(--hairline)] pt-5 min-[350px]:grid-cols-4 sm:gap-3">
          <IconTile
            icon={<ShieldCheck size={22} strokeWidth={1.5} />}
            label="co-sign"
            badge={ws && ws.pending_events.length > 0 ? ws.pending_events.length : undefined}
            active={Boolean(ws && ws.pending_events.length > 0)}
            onClick={() => scrollToSection("karigar-pending-section")}
          />
          <IconTile
            icon={<Volume2 size={22} strokeWidth={1.5} />}
            label={munimSpeaking ? "speaking" : "listen"}
            active={munimSpeaking || Boolean(munimAnswer)}
            onClick={() => void askMunim({ speak: true })}
          />
          <IconTile
            icon={<QrCode size={22} strokeWidth={1.5} />}
            label="transit qr"
            href="/transit/TP-SHETTY-ORD14-DEMO"
          />
          <IconTile
            icon={<Award size={22} strokeWidth={1.5} />}
            label="passport"
            href="/karigar/passport"
          />
        </div>
      </VelvetCard>

      {workspaceError && (
        <VelvetCard
          role="alert"
          variant="raised"
          padding="sm"
          data-testid="karigar-workspace-error"
          className="border-[var(--danger)]/45 bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-text)]"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{workspaceError}</span>
          </div>
        </VelvetCard>
      )}

      {/* Shop Balances across Multi-Shop Jewellers */}
      {ws && (
        <div className="grid gap-3 sm:grid-cols-3">
          {ws.shop_balances.map((sb) => (
            <VelvetCard key={sb.shop_id} variant="default" padding="sm" className="rounded-[20px]">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-bold text-[var(--fg)]">{sb.shop_name}</p>
                <StatusPill tone={sb.on_tola ? "sealed" : "neutral"}>
                  {sb.on_tola ? "SIGNED" : "OFFLINE"}
                </StatusPill>
              </div>
              <div className="mt-3">
                <Gram mg={sb.open_gross_mg} size="md" />
              </div>
              <p className="mt-1.5 truncate font-mono text-[11px] text-[var(--ink-3)]">
                {sb.active_orders.join(", ") || "No open orders"}
              </p>
            </VelvetCard>
          ))}
        </div>
      )}

      {/* ADK Karigar Munim & Work Passport Bar */}
      {ws && (
        <VelvetCard variant="default" padding="md" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs">
            <p className="eyebrow">PM VISHWAKARMA · KARIGAR MUNIM</p>
            <p className="mt-1.5 text-sm font-semibold text-[var(--fg)]">
              PM Vishwakarma Digital Txns: {ws.karigar.pm_vishwakarma_digital_txns} · Kharchi due:{" "}
              {formatInr(ws.unsettled_kharchi_paise)}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-3)]">
              ID: {ws.karigar.vishwakarma_id ?? "Self-declared optional"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <NeoButton
              size="md"
              variant="gold"
              disabled={munimBusy}
              className="min-h-[56px]"
              iconLeft={<MessageSquareText size={15} strokeWidth={1.75} />}
              onClick={() => void askMunim()}
              data-testid="ask-karigar-munim"
            >
              <span className="inline-grid">
                <span className={munimBusy ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={munimBusy}>
                  Ask ADK Munim
                </span>
                <span className={munimBusy ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!munimBusy}>
                  Checking ledger…
                </span>
              </span>
            </NeoButton>
            <NeoButton
              href="/karigar/passport"
              size="md"
              variant="white"
              className="min-h-[56px]"
              iconLeft={<Award size={15} strokeWidth={1.75} />}
            >
              Manage Work Passport
            </NeoButton>
          </div>
        </VelvetCard>
      )}

      {munimAnswer && (
        <VelvetCard
          variant="gold"
          padding="md"
          className="border-l-[3px] border-l-[var(--tola-gold)]"
          data-testid="karigar-munim-answer"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow text-[var(--tola-gold-ink)]">KARIGAR MUNIM · GOOGLE ADK</p>
            <div className="flex items-center gap-2">
              <NeoButton
                size="sm"
                variant={munimSpeaking ? "paccha" : "ghost"}
                iconLeft={<Volume2 size={14} strokeWidth={1.75} />}
                onClick={() =>
                  void speakMunimReadback(munimAnswer.tts_verbalized || munimAnswer.native || munimAnswer.en, {
                    lang: munimAnswer.lang,
                  })
                }
                data-testid="karigar-munim-listen"
              >
                {munimSpeaking ? "Speaking…" : "Play read-back"}
              </NeoButton>
              <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--ink-3)] uppercase">
                AI draft · ledger-core figures
              </span>
            </div>
          </div>
          <p lang={munimAnswer.lang} className="mt-2 text-base font-semibold leading-relaxed text-[var(--fg)]">
            {munimAnswer.native}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-3)]">{munimAnswer.en}</p>
          {munimAnswer.tts_verbalized && (
            <p lang={munimAnswer.lang} className="mt-2 rounded-[10px] border border-[var(--gold-hairline)] bg-[var(--card-2)] px-3 py-1.5 font-mono text-xs text-[var(--tola-gold-ink)]">
              TTS: {munimAnswer.tts_verbalized}
            </p>
          )}
          {munimAudioNote && (
            <p className="mt-1.5 font-mono text-[11px] text-[var(--paccha-text)]">{munimAudioNote}</p>
          )}
        </VelvetCard>
      )}

      {/* Offline IndexedDB Outbox — ALWAYS mounted */}
      {offlineOutboxPanel}

      {/* DPDP Act 2023 Granular Consents */}
      {ws && (
        <VelvetCard variant="default" padding="md" data-testid="dpdp-consent-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow flex items-center gap-1.5 text-[var(--fg-2)]">
              <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
              DPDP ACT 2023 · DATA CONSENTS (1-TAP WITHDRAW)
            </p>
            <StatusPill tone="neutral">REVOCABLE</StatusPill>
          </div>
          <ListGroup className="mt-4">
            {consents.map((c) => {
              const lbl = CONSENT_LABELS[c.purpose_code] ?? {
                bn: c.purpose_code,
                kn: c.purpose_code,
                hi: c.purpose_code,
                en: c.purpose_code,
              };
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p lang={activeLang} className="text-sm font-semibold text-[var(--fg)]">
                      {lbl[activeLang]}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-3)]">{lbl.en}</p>
                  </div>
                  <NeoButton
                    size="sm"
                    variant={c.granted ? "paccha" : "ghost"}
                    disabled={togglingConsent === c.id}
                    className="min-h-[56px] min-w-[88px]"
                    iconLeft={c.granted ? <CheckCircle2 size={14} strokeWidth={2} /> : undefined}
                    onClick={() => void toggleConsent(c)}
                  >
                    {c.granted ? "On" : "Off"}
                  </NeoButton>
                </div>
              );
            })}
          </ListGroup>
        </VelvetCard>
      )}
    </div>
  );

  if (onPhone) {
    return (
      <div className="safe-bottom flex flex-col gap-5 px-4 pt-3 pb-6">
        {mobileSurface === "vault" ? (
          workspaceCards
        ) : data ? (
          <div className="flex flex-col gap-5">
            <div className="h-[min(700px,calc(100dvh-160px))] overflow-clip rounded-[28px] border border-[var(--hairline-strong)] shadow-[var(--shadow-card)]">
              <KarigarPhone followServer />
            </div>
            {offlineOutboxPanel}
          </div>
        ) : (
          workspaceCards
        )}

        {data ? (
          <div
            data-testid="karigar-mobile-surface-toggle"
            className="flex flex-col gap-2.5 rounded-[20px] border border-[var(--hairline)] bg-[var(--card)] p-3.5"
          >
            <p className="font-mono text-[11px] text-[var(--ink-3)]">
              Mobile view · Stage beat <span className="font-bold text-[var(--fg)]">{step.id}</span>
            </p>
            <SegmentedControl
              ariaLabel="Switch mobile karigar surface"
              options={MOBILE_SURFACE_OPTIONS}
              value={mobileSurface}
              onChange={(v) => setMobileSurface(v as "vault" | "story")}
              size="sm"
              fullWidth
            />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="safe-bottom mx-auto grid max-w-[1260px] items-start gap-10 px-6 py-10 lg:grid-cols-[minmax(0,1.25fr)_auto]">
      <div className="flex min-w-0 flex-col gap-6">
        {workspaceCards}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--hairline)] bg-[var(--card)] px-4 py-3">
          <p className="font-mono text-xs text-[var(--ink-3)]">
            Synced with Dual-Screen Demo: <span className="font-bold text-[var(--fg)]">{step.id}</span> · {step.title}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <NeoButton href="/jeweller" size="sm" variant="ghost">
              Shop owner view
            </NeoButton>
            <NeoButton href="/stage" size="sm" variant="gold">
              Dual-screen demo
            </NeoButton>
          </div>
        </div>
      </div>
      <div className="lg:sticky lg:top-20">
        <PhoneFrame
          time={step.timeLabel}
          caption={`Karigar's Phone · Free ${phoneLangMeta.englishName} Passbook (Simulated)`}
        >
          {data ? <KarigarPhone followServer /> : null}
        </PhoneFrame>
      </div>
    </div>
  );
}
