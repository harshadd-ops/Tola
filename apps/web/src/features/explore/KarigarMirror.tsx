"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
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
import { enqueueOfflineDraft, listOfflineDrafts, markOutboxAllSynced } from "@/lib/offlineOutbox";
import { formatGrams, formatInr } from "@/lib/units";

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

const CONSENT_LABELS: Record<string, { bn: string; en: string }> = {
  C1_VOICE_LEDGER: { bn: "ভয়েস রিড-ব্যাক ও লেজার সই", en: "Voice read-back & ledger co-signing" },
  C2_SCALE_PHOTO: { bn: "দাঁড়িপাল্লার ছবি সংরক্ষণ", en: "Scale display photo archive" },
  C3_WORK_PASSPORT: { bn: "ওয়ার্ক পাসপোর্ট শেয়ারিং", en: "Work Passport lender sharing" },
  C4_WHATSAPP_IVR: { bn: "হোয়াটসঅ্যাপ ও আইভিআর বার্তা", en: "WhatsApp / IVR notifications" },
};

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
  const [karigarId, setKarigarId] = useState<string>("p-rafiq");
  const [ws, setWs] = useState<WorkspaceData | null>(null);
  const [consents, setConsents] = useState<ConsentRow[]>([]);
  const [munimAnswer, setMunimAnswer] = useState<{ en: string; bn: string } | null>(null);
  const [outboxPending, setOutboxPending] = useState(0);
  const [signingEventId, setSigningEventId] = useState<string | null>(null);
  const [togglingConsent, setTogglingConsent] = useState<string | null>(null);
  const [flushingOutbox, setFlushingOutbox] = useState(false);
  const [munimBusy, setMunimBusy] = useState(false);
  const signLock = useRef(false);
  const consentLock = useRef(false);
  const outboxLock = useRef(false);
  const munimLock = useRef(false);

  useEffect(() => {
    listOfflineDrafts()
      .then((rows) => setOutboxPending(rows.filter((r) => !r.synced).length))
      .catch(() => undefined);
  }, []);

  const queueOfflineSafetyNote = async () => {
    if (outboxLock.current) return;
    outboxLock.current = true;
    try {
      await enqueueOfflineDraft({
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
      const rows = await listOfflineDrafts();
      setOutboxPending(rows.filter((r) => !r.synced).length);
    } finally {
      outboxLock.current = false;
    }
  };

  const syncOutboxNow = async () => {
    if (outboxLock.current) return;
    outboxLock.current = true;
    setFlushingOutbox(true);
    try {
      await markOutboxAllSynced();
      setOutboxPending(0);
    } finally {
      outboxLock.current = false;
      setFlushingOutbox(false);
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

  useEffect(() => {
    void loadWorkspace(karigarId);
  }, [karigarId, data?.done.length, loadWorkspace]);

  const signPending = async (evId: string, decision: "approve" | "reject") => {
    if (signLock.current) return;
    signLock.current = true;
    setSigningEventId(evId);
    try {
      await fetch(`/v1/events/${evId}/signatures`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signer_id: karigarId,
          decision,
          auto_demo_sign: decision === "approve",
          reason: decision === "reject" ? "Karigar rejected on standalone mobile inbox" : undefined,
        }),
      });
      await loadWorkspace(karigarId);
    } finally {
      signLock.current = false;
      setSigningEventId(null);
    }
  };

  const toggleConsent = async (c: ConsentRow) => {
    if (consentLock.current) return;
    consentLock.current = true;
    setTogglingConsent(c.id);
    try {
      await fetch(`/v1/shops/karigar/${karigarId}/consents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose_code: c.purpose_code, granted: !c.granted, lang: c.lang }),
      });
      await loadWorkspace(karigarId);
    } finally {
      consentLock.current = false;
      setTogglingConsent(null);
    }
  };

  const askMunim = async () => {
    if (munimLock.current) return;
    munimLock.current = true;
    setMunimBusy(true);
    try {
      const res = await fetch("/v1/agents/karigar-munim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ karigar_id: karigarId, question: "How much gold and kharchi do I hold?" }),
      });
      if (res.ok) {
        const d = await res.json();
        setMunimAnswer({ en: d.answer_en, bn: d.answer_bn });
      }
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
      className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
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
    </VelvetCard>
  );

  const workspaceCards = (
    <div className="flex flex-col gap-5">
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
              <p className="eyebrow">KARIGAR SOVEREIGN VAULT</p>
              <h1 className="t-section mt-1 text-[var(--fg)]">My gold across shops</h1>
              <p className="mt-0.5 truncate text-xs text-[var(--ink-3)]">
                {ws ? `${ws.karigar.name} · ${ws.karigar.native_name}` : "Loading karigar ledger…"}
              </p>
            </div>
          </div>
          <SegmentedControl
            ariaLabel="Switch karigar profile"
            options={KARIGAR_OPTIONS}
            value={karigarId}
            onChange={(v) => setKarigarId(v)}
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
        <div className="mt-6 grid grid-cols-2 justify-items-center gap-3 border-t border-[var(--hairline)] pt-5 min-[380px]:grid-cols-4">
          <IconTile
            icon={<ShieldCheck size={22} strokeWidth={1.5} />}
            label="co-sign"
            badge={ws && ws.pending_events.length > 0 ? ws.pending_events.length : undefined}
            active={Boolean(ws && ws.pending_events.length > 0)}
            onClick={() => scrollToSection("karigar-pending-section")}
          />
          <IconTile
            icon={<Volume2 size={22} strokeWidth={1.5} />}
            label="listen"
            active={Boolean(munimAnswer)}
            onClick={() => void askMunim()}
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

      {/* Pending Co-Signatures Inbox with SlideToSign + 56px NeoButton Controls */}
      {ws && ws.pending_events.length > 0 && (
        <VelvetCard
          id="karigar-pending-section"
          variant="gold"
          padding="md"
          data-testid="karigar-pending-inbox"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow text-[var(--tola-gold-ink)]">
              PENDING CO-SIGNATURES ({ws.pending_events.length})
            </p>
            <StatusPill tone="gold">DUAL-SIGN REQUIRED</StatusPill>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {ws.pending_events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-3 rounded-[18px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[var(--fg)]">
                      {ev.id} · {ev.event_type}
                    </p>
                    <p className="num mt-0.5 font-mono text-xs text-[var(--ink-3)]">
                      {typeof ev.payload.gold_mg === "number" ? formatGrams(ev.payload.gold_mg) : ""} ·{" "}
                      {ev.timestamp.slice(0, 16)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <NeoButton
                      size="md"
                      variant="paccha"
                      disabled={signingEventId !== null}
                      className="min-h-[56px]"
                      onClick={() => void signPending(ev.id, "approve")}
                    >
                      <span lang="bn">হ্যাঁ</span> · Approve
                    </NeoButton>
                    <NeoButton
                      size="md"
                      variant="ghost"
                      disabled={signingEventId !== null}
                      className="min-h-[56px]"
                      onClick={() => void signPending(ev.id, "reject")}
                    >
                      <span lang="bn">না</span> · Reject
                    </NeoButton>
                  </div>
                </div>
                <SlideToSign
                  label={`slide to co-sign ${ev.id} · হ্যাঁ`}
                  onSign={() => void signPending(ev.id, "approve")}
                />
              </div>
            ))}
          </div>
        </VelvetCard>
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
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow text-[var(--tola-gold-ink)]">KARIGAR MUNIM · GOOGLE ADK</p>
            <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--ink-3)] uppercase">
              AI draft · ledger-core figures
            </span>
          </div>
          <p lang="bn" className="mt-2 text-base font-semibold leading-relaxed text-[var(--fg)]">
            {munimAnswer.bn}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-3)]">{munimAnswer.en}</p>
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
              const lbl = CONSENT_LABELS[c.purpose_code] ?? { bn: c.purpose_code, en: c.purpose_code };
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p lang="bn" className="text-sm font-semibold text-[var(--fg)]">
                      {lbl.bn}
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
      <div className="safe-bottom flex flex-col gap-6 px-4 pt-3 pb-6">
        {data ? (
          <div className="overflow-clip rounded-[28px] border border-[var(--hairline-strong)] shadow-[var(--shadow-card)]">
            <KarigarPhone followServer />
          </div>
        ) : null}
        {workspaceCards}
      </div>
    );
  }

  return (
    <div className="safe-bottom mx-auto grid max-w-[1260px] items-start gap-10 px-6 py-10 lg:grid-cols-[minmax(0,1.25fr)_auto]">
      <div className="flex min-w-0 flex-col gap-6">
        {workspaceCards}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--hairline)] bg-[var(--card)] px-4 py-3">
          <p className="font-mono text-xs text-[var(--ink-3)]">
            Stage live mirror: <span className="font-bold text-[var(--fg)]">{step.id}</span> · {step.title}
          </p>
          <NeoButton href="/stage" size="sm" variant="gold">
            Play the week
          </NeoButton>
        </div>
      </div>
      <div className="lg:sticky lg:top-20">
        <PhoneFrame time={step.timeLabel}>{data ? <KarigarPhone followServer /> : null}</PhoneFrame>
      </div>
    </div>
  );
}
