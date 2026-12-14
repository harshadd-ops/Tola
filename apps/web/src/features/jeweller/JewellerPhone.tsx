"use client";

import { useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Globe,
  Home,
  Plus,
  QrCode,
  RotateCcw,
  Scale,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { NeoButton, StatusPill, VelvetCard, type StatusPillTone } from "@/components/ui";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { Gram } from "@/components/tola/Gram";
import { Ticks } from "@/components/tola/Ticks";
import { reducedFade, spring } from "@/lib/springs";
import type { KarigarBalance, StoryState } from "@/lib/story";
import { fineMg, formatGrams, formatInr } from "@/lib/units";

export type JewellerPhoneLang = "en" | "hi" | "kn";

export interface JewellerPhoneLangOption {
  code: JewellerPhoneLang;
  nativeLabel: string;
  shortLabel: string;
  englishName: string;
  ownerName: string;
  shopSub: string;
}

export const JEWELLER_LANG_OPTIONS: readonly JewellerPhoneLangOption[] = [
  {
    code: "en",
    nativeLabel: "English",
    shortLabel: "EN",
    englishName: "English",
    ownerName: "Suresh Shetty",
    shopSub: "Shetty Jewellers · Counter",
  },
  {
    code: "hi",
    nativeLabel: "हिंदी",
    shortLabel: "हिंदी",
    englishName: "Hindi",
    ownerName: "सुरेश शेट्टी",
    shopSub: "शेट्टी ज्वेलर्स · काउंटर",
  },
  {
    code: "kn",
    nativeLabel: "ಕನ್ನಡ",
    shortLabel: "ಕನ್ನಡ",
    englishName: "Kannada",
    ownerName: "ಸುರೇಶ್ ಶೆಟ್ಟಿ",
    shopSub: "ಶೆಟ್ಟಿ ಜುವೆಲ್ಲರ್ಸ್ · ಕೌಂಟರ್",
  },
] as const;

export function getJewellerLangOption(lang: JewellerPhoneLang): JewellerPhoneLangOption {
  return JEWELLER_LANG_OPTIONS.find((o) => o.code === lang) ?? JEWELLER_LANG_OPTIONS[0]!;
}

export interface JewellerPhoneOrder {
  id: string;
  code: string;
  title: string;
  karigar_id: string;
  karigar_name: string;
  issued_gold_mg: number;
  returned_total_mg: number | null;
  norm_bp: number;
  status: string;
  due_date: string;
}

export interface JewellerPhoneScale {
  id: string;
  make_model: string;
  accuracy_class: string;
  verification_cert_ref: string | null;
  verified_until: string | null;
  for_trade: boolean;
}

type JewellerTab = "home" | "karigars" | "orders" | "hisab" | "scale";
type OrderFilter = "all" | "pending" | "sealed";

const COPY: Record<
  JewellerPhoneLang,
  {
    goldOutEyebrow: string;
    quickActions: { issue: string; ret: string; qr: string; hisab: string };
    tabs: Record<JewellerTab, string>;
    allClearTitle: string;
    allClearSub: string;
    actionNeededTitle: string;
    issueGoldCta: string;
    receiveReturnCta: string;
    reconcileCta: string;
    openStatementCta: string;
    openQrPassCta: string;
    filters: { all: string; pending: string; sealed: string };
    karigarsLabel: string;
    carriedLabel: string;
    payableLabel: string;
    scaleTitle: string;
    complianceTitle: string;
    weekHisabTitle: string;
  }
> = {
  en: {
    goldOutEyebrow: "GOLD WITH KARIGARS",
    quickActions: { issue: "Issue", ret: "Return", qr: "Rule 55", hisab: "Hisab" },
    tabs: {
      home: "Home",
      karigars: "Karigars",
      orders: "Orders",
      hisab: "Hisab",
      scale: "Scale",
    },
    allClearTitle: "Counter balanced",
    allClearSub: "No open flags or disputes right now.",
    actionNeededTitle: "Needs attention",
    issueGoldCta: "Issue gold",
    receiveReturnCta: "Receive return",
    reconcileCta: "Open weekly reconcile",
    openStatementCta: "Open statement",
    openQrPassCta: "Open full Rule 55 QR",
    filters: { all: "All", pending: "Pending", sealed: "Sealed" },
    karigarsLabel: "Active karigars",
    carriedLabel: "Carried gold",
    payableLabel: "Week 42 payable",
    scaleTitle: "Stamped counter scale",
    complianceTitle: "GST Rule 55 & ITC-04",
    weekHisabTitle: "Week 42 hisab",
  },
  hi: {
    goldOutEyebrow: "कारीगरों के पास सोना",
    quickActions: { issue: "जारी करें", ret: "वापसी", qr: "Rule 55", hisab: "हिसाब" },
    tabs: {
      home: "होम",
      karigars: "कारीगर",
      orders: "ऑर्डर",
      hisab: "हिसाब",
      scale: "कांटा",
    },
    allClearTitle: "काउंटर हिसाब सही",
    allClearSub: "अभी कोई लंबित विवाद या फ़्लैग नहीं है।",
    actionNeededTitle: "ध्यान दें",
    issueGoldCta: "सोना जारी करें",
    receiveReturnCta: "वापसी दर्ज करें",
    reconcileCta: "साप्ताहिक मिलान खोलें",
    openStatementCta: "स्टेटमेंट खोलें",
    openQrPassCta: "पूरा Rule 55 QR खोलें",
    filters: { all: "सभी", pending: "लंबित", sealed: "पक्का" },
    karigarsLabel: "सक्रिय कारीगर",
    carriedLabel: "बाकी सोना",
    payableLabel: "हफ़्ता 42 भुगतान",
    scaleTitle: "स्टैम्प्ड काउंटर कांटा",
    complianceTitle: "GST Rule 55 व ITC-04",
    weekHisabTitle: "हफ़्ता 42 हिसाब",
  },
  kn: {
    goldOutEyebrow: "ಕಾರಿಗರ್ ಬಳಿ ಇರುವ ಚಿನ್ನ",
    quickActions: { issue: "ನೀಡಿ", ret: "ವಾಪಸು", qr: "Rule 55", hisab: "ಲೆಕ್ಕ" },
    tabs: {
      home: "ಹೋಮ್",
      karigars: "ಕಾರಿಗರ್",
      orders: "ಆರ್ಡರ್",
      hisab: "ಲೆಕ್ಕ",
      scale: "ತಕ್ಕಡಿ",
    },
    allClearTitle: "ಕೌಂಟರ್ ಲೆಕ್ಕ ಸರಿ ಇದೆ",
    allClearSub: "ಈಗ ಯಾವುದೇ ವಿವಾದ ಅಥವಾ ಫ್ಲ್ಯಾಗ್ ಇಲ್ಲ.",
    actionNeededTitle: "ಗಮನ ಅಗತ್ಯ",
    issueGoldCta: "ಚಿನ್ನ ನೀಡಿ",
    receiveReturnCta: "ವಾಪಸು ದಾಖಲಿಸಿ",
    reconcileCta: "ವಾರದ ಮಿಲಾನ ತೆರೆಯಿರಿ",
    openStatementCta: "ಸ್ಟೇಟ್‌ಮೆಂಟ್ ತೆರೆಯಿರಿ",
    openQrPassCta: "ಪೂರ್ಣ Rule 55 QR ತೆರೆಯಿರಿ",
    filters: { all: "ಎಲ್ಲಾ", pending: "ಬಾಕಿ", sealed: "ದೃಢಪಟ್ಟ" },
    karigarsLabel: "ಸಕ್ರಿಯ ಕಾರಿಗರ್",
    carriedLabel: "ಬಾಕಿ ಚಿನ್ನ",
    payableLabel: "ವಾರ 42 ಪಾವತಿ",
    scaleTitle: "ಸ್ಟ್ಯಾಂಪ್ಡ್ ಕೌಂಟರ್ ತಕ್ಕಡಿ",
    complianceTitle: "GST Rule 55 ಮತ್ತು ITC-04",
    weekHisabTitle: "ವಾರ 42 ಲೆಕ್ಕ",
  },
};

const ORDER_STATUS_MAP: Record<string, { label: string; tone: StatusPillTone }> = {
  ISSUED: { label: "Awaiting yes", tone: "live" },
  IN_PROGRESS: { label: "With karigar", tone: "neutral" },
  RETURNED: { label: "Returned", tone: "assay" },
  FLAGGED: { label: "Over norm", tone: "danger" },
  DISPUTED: { label: "Open dispute", tone: "danger" },
  RECONCILED: { label: "Agreed", tone: "sealed" },
  SETTLED: { label: "Settled", tone: "sealed" },
  DRAFT: { label: "Draft", tone: "neutral" },
};

const isPendingOrder = (status: string) =>
  status === "ISSUED" || status === "DRAFT" || status === "FLAGGED" || status === "DISPUTED";

const pct = (bp: number) => `${Math.floor(bp / 100)}.${String(bp % 100).padStart(2, "0")}%`;

const BOTTOM_TABS: ReadonlyArray<{
  id: JewellerTab;
  englishLabel: string;
  Icon: typeof Home;
}> = [
  { id: "home", englishLabel: "Home", Icon: Home },
  { id: "karigars", englishLabel: "Karigars", Icon: Users },
  { id: "orders", englishLabel: "Orders", Icon: ClipboardList },
  { id: "hisab", englishLabel: "Hisab", Icon: ShieldCheck },
  { id: "scale", englishLabel: "Scale", Icon: Scale },
];

export interface JewellerPhoneProps {
  karigars: KarigarBalance[];
  orders: JewellerPhoneOrder[];
  settlement: StoryState["settlement"];
  primaryScale?: JewellerPhoneScale;
  lang: JewellerPhoneLang;
  onLangChange: (lang: JewellerPhoneLang) => void;
}

/**
 * Suresh Shetty's compact, to-the-point Jeweller Phone companion strictly for /jeweller.
 * Shares the exact same fixed-header + scrollable-body + static-bottom-nav shell as KarigarPhone.
 */
export function JewellerPhone({
  karigars,
  orders,
  settlement,
  primaryScale,
  lang,
  onLangChange,
}: JewellerPhoneProps) {
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<JewellerTab>("home");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [showQrDrawer, setShowQrDrawer] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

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

  const langMeta = getJewellerLangOption(lang);
  const copy = COPY[lang];

  const totalOpenMg = karigars.reduce((acc, k) => acc + k.open_mg, 0);
  const totalOpenFineMg = karigars.reduce((acc, k) => acc + (k.open_fine_mg ?? fineMg(k.open_mg, 916)), 0);
  const totalCarriedMg = karigars.reduce((acc, k) => acc + k.carried_mg, 0);
  const flaggedCodes = karigars.flatMap((k) => k.flagged);
  const pendingOrders = orders.filter((o) => isPendingOrder(o.status));
  const sealedOrders = orders.filter((o) => !isPendingOrder(o.status));
  const visibleOrders =
    orderFilter === "pending" ? pendingOrders : orderFilter === "sealed" ? sealedOrders : orders;

  const topTone: StatusPillTone =
    flaggedCodes.length > 0 ? "danger" : pendingOrders.length > 0 ? "live" : "sealed";
  const topStatusText =
    flaggedCodes.length > 0
      ? `${flaggedCodes.length} FLAG`
      : pendingOrders.length > 0
        ? `${pendingOrders.length} PENDING`
        : "ALL CLEAR";

  return (
    <div
      className="relative flex h-full min-h-0 flex-col bg-[var(--pop-black)] text-[var(--fg)]"
      data-testid="jeweller-phone"
    >
      {/* Static Top Header */}
      <div className="relative z-20 flex shrink-0 items-center justify-between gap-2.5 border-b border-[var(--hairline)] bg-[var(--pop-black)] px-4 pt-2.5 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <PersonaAvatar archetype="saraf" name="Suresh Shetty" size="sm" haloState="signed" />
          <div className="min-w-0">
            <p lang={lang} className="truncate text-[14.5px] leading-tight font-bold text-[var(--fg)]">
              {langMeta.ownerName}
            </p>
            <p lang={lang} className="mt-0.5 truncate text-[11px] text-[var(--ink-3)]">
              {langMeta.shopSub}
            </p>
          </div>
        </div>

        {/* Interactive Phone Language Switcher */}
        <div ref={langMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={langMenuOpen}
            aria-label={`Change jeweller phone language (current: ${langMeta.englishName})`}
            data-testid="jeweller-phone-lang-trigger"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--tola-gold-border)]/70 bg-[var(--card-2)] px-2.5 text-[11.5px] font-semibold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] hover:bg-[var(--card-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
          >
            <Globe size={12} strokeWidth={1.8} className="text-[var(--tola-gold-ink)]" aria-hidden="true" />
            <span lang={lang}>{langMeta.shortLabel}</span>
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
              aria-label="Choose jeweller phone language"
              data-testid="jeweller-phone-lang-menu"
              className="absolute right-0 top-[calc(100%+6px)] z-50 w-44 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-card)]"
            >
              {JEWELLER_LANG_OPTIONS.map((opt) => {
                const selected = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    data-testid={`jeweller-phone-lang-${opt.code}`}
                    onClick={() => {
                      onLangChange(opt.code);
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
                        <span
                          className={`font-mono text-[10.5px] font-normal ${selected ? "opacity-85" : "text-[var(--ink-3)]"}`}
                        >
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
      </div>

      {/* Scrollable Middle Viewport */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--hairline-strong)_transparent]">
        {/* Vault Summary Strip + 4 Quick Actions */}
        <section className="border-b border-[var(--hairline)] bg-[var(--card)]/45 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p lang={lang} className="eyebrow text-[var(--tola-gold-ink)]">
                {copy.goldOutEyebrow}
              </p>
              <div className="mt-1">
                <Gram mg={totalOpenMg} size="lg" />
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--ink-3)]">
                {formatGrams(totalOpenFineMg, false)} g fine · {orders.length} orders
              </p>
            </div>
            <StatusPill tone={topTone} className="mt-0.5 shrink-0">
              {topStatusText}
            </StatusPill>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-2">
            <NextLink
              href="/jeweller/issue"
              data-testid="jeweller-phone-quick-issue"
              aria-label="Issue gold from scale"
              className="group flex min-h-[48px] flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1 text-center no-underline transition-transform duration-150 active:scale-[0.95]"
            >
              <span className="flex size-10 items-center justify-center rounded-full border border-[var(--tola-gold-border)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)] transition-colors group-hover:bg-[var(--tola-gold)] group-hover:text-[var(--text-on-gold)]">
                <Plus size={17} strokeWidth={2} aria-hidden="true" />
              </span>
              <span lang={lang} className="text-[10.5px] leading-none font-semibold text-[var(--fg-2)]">
                {copy.quickActions.issue}
              </span>
            </NextLink>

            <NextLink
              href="/jeweller/returns"
              data-testid="jeweller-phone-quick-return"
              aria-label="Receive karigar return"
              className="group flex min-h-[48px] flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1 text-center no-underline transition-transform duration-150 active:scale-[0.95]"
            >
              <span className="flex size-10 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg)] transition-colors group-hover:border-[var(--tola-gold-border)]">
                <RotateCcw size={16} strokeWidth={1.65} aria-hidden="true" />
              </span>
              <span lang={lang} className="text-[10.5px] leading-none font-semibold text-[var(--fg-2)]">
                {copy.quickActions.ret}
              </span>
            </NextLink>

            <button
              type="button"
              onClick={() => setShowQrDrawer((v) => !v)}
              aria-pressed={showQrDrawer || undefined}
              aria-label="Toggle Rule 55 QR pass preview"
              data-testid="jeweller-phone-quick-qr"
              className="group flex min-h-[48px] flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1 text-center transition-transform duration-150 active:scale-[0.95]"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-full border transition-colors ${
                  showQrDrawer
                    ? "border-[var(--paccha-border)] bg-[var(--vault-bg)] text-[var(--paccha-text)]"
                    : "border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg)] group-hover:border-[var(--tola-gold-border)]"
                }`}
              >
                <QrCode size={17} strokeWidth={1.55} aria-hidden="true" />
              </span>
              <span lang={lang} className="text-[10.5px] leading-none font-semibold text-[var(--fg-2)]">
                {copy.quickActions.qr}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowQrDrawer(false);
                setTab("hisab");
              }}
              aria-pressed={tab === "hisab" || undefined}
              aria-label="Open weekly hisab"
              data-testid="jeweller-phone-quick-hisab"
              className="group flex min-h-[48px] flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-1 text-center transition-transform duration-150 active:scale-[0.95]"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-full border transition-colors ${
                  tab === "hisab"
                    ? "border-[var(--paccha-border)] bg-[var(--vault-bg)] text-[var(--paccha-text)]"
                    : "border-[var(--hairline-strong)] bg-[var(--card-3)] text-[var(--fg)] group-hover:border-[var(--tola-gold-border)]"
                }`}
              >
                <ShieldCheck size={17} strokeWidth={1.55} aria-hidden="true" />
              </span>
              <span lang={lang} className="text-[10.5px] leading-none font-semibold text-[var(--fg-2)]">
                {copy.quickActions.hisab}
              </span>
            </button>
          </div>

          {showQrDrawer && (
            <div
              data-testid="jeweller-phone-qr-drawer"
              className="mt-3.5 flex items-center justify-between gap-2.5 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3.5 py-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--tola-gold-ink)] uppercase">
                  RULE 55 SAFE-TRANSIT
                </p>
                <p className="num mt-0.5 truncate font-mono text-xs font-bold text-[var(--fg)]">
                  R55-0014-SHETTY · 40.000 g
                </p>
                <NextLink
                  href="/transit/TP-SHETTY-ORD14-DEMO"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--tola-gold-ink)] no-underline hover:underline"
                >
                  <span>{copy.openQrPassCta}</span>
                  <ArrowUpRight size={12} aria-hidden="true" />
                </NextLink>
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

        {/* Active Tab Content */}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={tab}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: -14 }}
            transition={reduced ? reducedFade : spring.default}
            className="flex flex-col gap-3.5 px-4 py-4"
          >
            {tab === "home" && (
              <>
                {/* Priority Counter Status Card */}
                {flaggedCodes.length > 0 || pendingOrders.length > 0 ? (
                  <VelvetCard variant="raised" padding="sm" className="rounded-[14px]" data-testid="jeweller-phone-attention">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
                        {flaggedCodes.length > 0 ? (
                          <AlertTriangle size={15} className="shrink-0 text-[var(--orange-sunshine)]" aria-hidden="true" />
                        ) : (
                          <Clock size={15} className="shrink-0 text-[var(--tola-gold-ink)]" aria-hidden="true" />
                        )}
                        <span lang={lang}>{copy.actionNeededTitle}</span>
                      </div>
                      <StatusPill tone={flaggedCodes.length > 0 ? "danger" : "live"}>
                        {flaggedCodes.length > 0 ? flaggedCodes.join(", ") : `${pendingOrders.length} open`}
                      </StatusPill>
                    </div>
                    {pendingOrders.slice(0, 2).map((o) => {
                      const info = ORDER_STATUS_MAP[o.status] ?? { label: o.status, tone: "neutral" as const };
                      return (
                        <NextLink
                          key={o.id}
                          href={`/orders/${o.code.slice(1)}`}
                          className="mt-2.5 flex items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] px-3 py-2.5 text-xs no-underline transition-colors hover:border-[var(--hairline-strong)]"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--fg)]">
                              {o.code} · {o.karigar_name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[var(--ink-3)]">{o.title}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="num font-mono font-bold text-[var(--fg)]">{formatGrams(o.issued_gold_mg)}</p>
                            <p className="mt-0.5 font-mono text-[10px] text-[var(--tola-gold-ink)]">{info.label}</p>
                          </div>
                        </NextLink>
                      );
                    })}
                  </VelvetCard>
                ) : (
                  <VelvetCard variant="raised" padding="sm" className="rounded-[14px]">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
                      <CheckCircle2 size={16} className="shrink-0 text-[var(--paccha-text)]" aria-hidden="true" />
                      <span lang={lang}>{copy.allClearTitle}</span>
                    </div>
                    <p lang={lang} className="mt-1.5 text-xs text-[var(--ink-3)]">
                      {copy.allClearSub}
                    </p>
                  </VelvetCard>
                )}

                {/* 2-Column Compact Metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--card)] p-3">
                    <p lang={lang} className="text-[11px] text-[var(--ink-3)]">
                      {copy.karigarsLabel}
                    </p>
                    <p className="t-metric mt-1 text-lg font-bold text-[var(--fg)]">{karigars.length}</p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[var(--ink-3)]">
                      {sealedOrders.length} sealed · {pendingOrders.length} pending
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--card)] p-3">
                    <p lang={lang} className="text-[11px] text-[var(--ink-3)]">
                      {settlement ? copy.payableLabel : copy.carriedLabel}
                    </p>
                    <p className="t-metric mt-1 text-lg font-bold text-[var(--tola-gold-ink)]">
                      {settlement
                        ? formatInr(settlement.summary.payable_paise)
                        : formatGrams(totalCarriedMg)}
                    </p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[var(--ink-3)]">
                      {settlement ? (settlement.sealed ? "Both approved" : "Pending approval") : "916 ppt fine"}
                    </p>
                  </div>
                </div>

                {/* Stamped Balance Quick Card */}
                <VelvetCard variant="default" padding="sm" className="rounded-[14px]">
                  <div className="flex items-center justify-between gap-2">
                    <p lang={lang} className="text-xs font-semibold text-[var(--fg)]">
                      {copy.scaleTitle}
                    </p>
                    <StatusPill tone="sealed">ZPLP-1</StatusPill>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-3)]">
                    {primaryScale
                      ? `${primaryScale.accuracy_class} · ${primaryScale.verification_cert_ref ?? "Verified"}`
                      : "Class II balance · zero-typing lock"}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <NeoButton href="/jeweller/issue" variant="gold" size="sm" fullWidth>
                      {copy.issueGoldCta}
                    </NeoButton>
                    <NeoButton href="/jeweller/returns" variant="ghost" size="sm" fullWidth>
                      {copy.receiveReturnCta}
                    </NeoButton>
                  </div>
                </VelvetCard>
              </>
            )}

            {tab === "karigars" && (
              <div className="flex flex-col gap-3" data-testid="jeweller-phone-karigars">
                {karigars.map((k) => (
                  <VelvetCard
                    key={k.id}
                    variant={k.flagged.length > 0 ? "raised" : "default"}
                    padding="sm"
                    className="rounded-[14px]"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PersonaAvatar
                          archetype="karigar"
                          name={k.name}
                          size="sm"
                          haloState={k.flagged.length > 0 ? "idle" : "signed"}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--fg)]">{k.name}</p>
                          <p className="text-[11px] text-[var(--ink-3)]">
                            {k.orders_this_week} {k.orders_this_week === 1 ? "order" : "orders"} this week
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="num font-mono text-sm font-bold text-[var(--fg)]">{formatGrams(k.open_mg)}</p>
                        <p className="num font-mono text-[10.5px] text-[var(--tola-gold-ink)]">
                          {formatGrams(k.open_fine_mg ?? fineMg(k.open_mg, 916), false)} g fine
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {k.open_orders.map((code) => (
                        <StatusPill key={code} tone="neutral">
                          {code}
                        </StatusPill>
                      ))}
                      {k.carried_mg > 0 && (
                        <StatusPill tone="live">+{formatGrams(k.carried_mg)} carried</StatusPill>
                      )}
                      {k.flagged.length > 0 && (
                        <StatusPill tone="danger">Flag {k.flagged.join(", ")}</StatusPill>
                      )}
                    </div>
                  </VelvetCard>
                ))}
              </div>
            )}

            {tab === "orders" && (
              <div className="flex flex-col gap-3" data-testid="jeweller-phone-orders">
                <div role="group" aria-label="Filter phone orders" className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "all", label: `${copy.filters.all} (${orders.length})` },
                      { id: "pending", label: `${copy.filters.pending} (${pendingOrders.length})` },
                      { id: "sealed", label: `${copy.filters.sealed} (${sealedOrders.length})` },
                    ] as const
                  ).map((f) => {
                    const active = orderFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setOrderFilter(f.id)}
                        className={`min-h-[34px] rounded-[8px] border px-2 text-[11px] font-semibold transition-colors ${
                          active
                            ? "border-[var(--tola-gold-border)] bg-[var(--tola-gold)] text-[var(--text-on-gold)]"
                            : "border-[var(--hairline)] bg-[var(--card)] text-[var(--fg-2)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                {visibleOrders.length === 0 ? (
                  <VelvetCard variant="default" padding="sm" className="rounded-[14px] text-center text-xs text-[var(--ink-3)]">
                    No orders in this filter.
                  </VelvetCard>
                ) : (
                  visibleOrders.map((o) => {
                    const info = ORDER_STATUS_MAP[o.status] ?? { label: o.status, tone: "neutral" as const };
                    return (
                      <NextLink
                        key={o.id}
                        href={`/orders/${o.code.slice(1)}`}
                        className="flex flex-col gap-2 rounded-[14px] border border-[var(--hairline)] bg-[var(--card)] p-3.5 no-underline transition-colors hover:border-[var(--hairline-strong)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--fg)]">
                              {o.code} · {o.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[var(--ink-3)]">
                              {o.karigar_name} · Norm {pct(o.norm_bp)}
                            </p>
                          </div>
                          <StatusPill tone={info.tone} className="shrink-0">
                            {info.label}
                          </StatusPill>
                        </div>
                        <div className="flex items-center justify-between border-t border-[var(--hairline)] pt-2 font-mono text-[11px]">
                          <span className="num font-bold text-[var(--fg)]">{formatGrams(o.issued_gold_mg)}</span>
                          <span className="text-[var(--ink-3)]">
                            {o.returned_total_mg !== null
                              ? `Returned ${formatGrams(o.returned_total_mg)}`
                              : `Due ${o.due_date.slice(8)} Oct`}
                          </span>
                        </div>
                      </NextLink>
                    );
                  })
                )}
              </div>
            )}

            {tab === "hisab" && (
              <div className="flex flex-col gap-3.5" data-testid="jeweller-phone-hisab">
                <VelvetCard variant="raised" padding="sm" className="rounded-[14px]">
                  <div className="flex items-center justify-between gap-2">
                    <p lang={lang} className="text-sm font-semibold text-[var(--fg)]">
                      {copy.weekHisabTitle}
                    </p>
                    <StatusPill tone={flaggedCodes.length > 0 ? "danger" : "sealed"}>
                      {flaggedCodes.length > 0 ? `${flaggedCodes.length} flagged` : "Clean"}
                    </StatusPill>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] p-2.5">
                      <p className="text-[11px] text-[var(--ink-3)]">Open gold</p>
                      <p className="num mt-0.5 font-mono text-sm font-bold text-[var(--fg)]">
                        {formatGrams(totalOpenMg)}
                      </p>
                    </div>
                    <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] p-2.5">
                      <p className="text-[11px] text-[var(--ink-3)]">Carried shortfall</p>
                      <p className="num mt-0.5 font-mono text-sm font-bold text-[var(--tola-gold-ink)]">
                        {formatGrams(totalCarriedMg)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <NeoButton href="/jeweller/reconcile" variant="gold" size="sm" fullWidth>
                      {copy.reconcileCta}
                    </NeoButton>
                  </div>
                </VelvetCard>

                {settlement && (
                  <VelvetCard variant="default" padding="sm" className="rounded-[14px]">
                    <p className="eyebrow">WEEK 42 STATEMENT · RAFIQ</p>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className="text-xs text-[var(--ink-3)]">Labour + GST</span>
                      <span className="t-metric text-lg font-bold text-[var(--fg)]">
                        {formatInr(settlement.summary.payable_paise)}
                      </span>
                    </div>
                    <div className="mt-2.5">
                      <Ticks
                        count={
                          (Number(settlement.jeweller_approved) +
                            Number(settlement.karigar_approved)) as 0 | 1 | 2
                        }
                      />
                    </div>
                    <div className="mt-3">
                      <NeoButton href={`/settlements/${settlement.id}`} variant="ghost" size="sm" fullWidth>
                        {copy.openStatementCta}
                      </NeoButton>
                    </div>
                  </VelvetCard>
                )}
              </div>
            )}

            {tab === "scale" && (
              <div className="flex flex-col gap-3.5" data-testid="jeweller-phone-scale">
                <VelvetCard variant="raised" padding="sm" className="rounded-[14px]">
                  <div className="flex items-center justify-between gap-2">
                    <p lang={lang} className="text-sm font-semibold text-[var(--fg)]">
                      {copy.scaleTitle}
                    </p>
                    <StatusPill tone="sealed">LOCKED</StatusPill>
                  </div>
                  <p className="mt-2 text-xs font-medium text-[var(--fg-2)]">
                    {primaryScale ? primaryScale.make_model : "Stamped Class II Balance (ZPLP-1)"}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[var(--ink-3)]">
                    {primaryScale?.verification_cert_ref
                      ? `Cert ${primaryScale.verification_cert_ref} · valid until ${primaryScale.verified_until}`
                      : "USB Serial / BLE / LiteRT 7-seg OCR · zero manual weight typing"}
                  </p>
                  <div className="mt-3">
                    <NeoButton href="/jeweller/issue" variant="gold" size="sm" fullWidth>
                      {copy.issueGoldCta}
                    </NeoButton>
                  </div>
                </VelvetCard>

                <VelvetCard variant="default" padding="sm" className="rounded-[14px]">
                  <p lang={lang} className="text-sm font-semibold text-[var(--fg)]">
                    {copy.complianceTitle}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-3)]">
                    Every dual-signed issue auto-generates an offline QR CGST Rule 55 transit slip and Form ITC-04 draft.
                  </p>
                  <div className="mt-3">
                    <NeoButton href="/transit/TP-SHETTY-ORD14-DEMO" variant="ghost" size="sm" fullWidth>
                      {copy.openQrPassCta}
                    </NeoButton>
                  </div>
                </VelvetCard>
              </div>
            )}
          </m.div>
        </AnimatePresence>
      </div>

      {/* Static Pinned 5-Item Bottom Navigation Bar */}
      <nav
        aria-label="Jeweller phone sections"
        data-testid="jeweller-phone-bottom-nav"
        className="z-20 grid shrink-0 grid-cols-5 border-t border-[var(--hairline-strong)] bg-[var(--card)]/95 px-1.5 pt-1.5 pb-1.5 backdrop-blur-md"
      >
        {BOTTOM_TABS.map(({ id, englishLabel, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setShowQrDrawer(false);
                setLangMenuOpen(false);
                setTab(id);
              }}
              aria-current={active ? "page" : undefined}
              aria-label={englishLabel}
              data-testid={`jeweller-phone-tab-${id}`}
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
              <span lang={lang} className="text-[10.5px] leading-none font-semibold">
                {copy.tabs[id]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
