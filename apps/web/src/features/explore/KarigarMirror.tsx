"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Button, Chip } from "@heroui/react";
import { CircleCheckFill, Medal, ShieldCheck } from "@gravity-ui/icons";
import { PhoneFrame } from "@/components/tola/Devices";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { Gram } from "@/components/tola/Gram";
import { LinkButton } from "@/components/tola/LinkButton";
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
  pending_events: Array<{ id: string; event_type: string; timestamp: string; payload: Record<string, unknown> }>;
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

/**
 * /karigar: Standalone Multi-Shop Karigar Console + DPDP Consents + Live Phone Mirror (ROUTE-03).
 */
export function KarigarMirror() {
  const { data } = useStoryState(true);
  const onPhone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_QUERY).matches, () => false);
  const step = getStepByIndex(Math.min(data?.done.length ?? 0, 12));
  const [karigarId, setKarigarId] = useState("p-rafiq");
  const [ws, setWs] = useState<WorkspaceData | null>(null);
  const [consents, setConsents] = useState<ConsentRow[]>([]);
  const [munimAnswer, setMunimAnswer] = useState<{ en: string; bn: string } | null>(null);
  const [outboxPending, setOutboxPending] = useState(0);

  useEffect(() => {
    listOfflineDrafts()
      .then((rows) => setOutboxPending(rows.filter((r) => !r.synced).length))
      .catch(() => undefined);
  }, []);

  const queueOfflineSafetyNote = async () => {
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
  };

  const syncOutboxNow = async () => {
    await markOutboxAllSynced();
    setOutboxPending(0);
  };

  const loadWorkspace = useCallback(async (kid = karigarId) => {
    const [wRes, cRes] = await Promise.all([
      fetch(`/v1/shops/karigar/${kid}/workspace`),
      fetch(`/v1/shops/karigar/${kid}/consents`),
    ]);
    if (wRes.ok) setWs((await wRes.json()) as WorkspaceData);
    if (cRes.ok) {
      const cJson = await cRes.json();
      setConsents(cJson.consents ?? []);
    }
  }, [karigarId]);

  useEffect(() => {
    void loadWorkspace(karigarId);
  }, [karigarId, data?.done.length, loadWorkspace]);

  const signPending = async (evId: string, decision: "approve" | "reject") => {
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
  };

  const toggleConsent = async (c: ConsentRow) => {
    await fetch(`/v1/shops/karigar/${karigarId}/consents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose_code: c.purpose_code, granted: !c.granted, lang: c.lang }),
    });
    await loadWorkspace(karigarId);
  };

  const askMunim = async () => {
    const res = await fetch("/v1/agents/karigar-munim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ karigar_id: karigarId, question: "How much gold and kharchi do I hold?" }),
    });
    if (res.ok) {
      const d = await res.json();
      setMunimAnswer({ en: d.answer_en, bn: d.answer_bn });
    }
  };

  const workspaceCards = ws && (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <PersonaAvatar
            archetype="karigar"
            name={ws.karigar.name}
            nativeName={ws.karigar.native_name}
            haloState={munimAnswer ? "speaking" : "signed"}
            size="md"
          />
          <div>
            <h1 className="t-section">My gold across shops</h1>
            <p className="mt-0.5 text-xs text-[var(--ink-3)]">{ws.karigar.name} · {ws.karigar.native_name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([
            ["p-rafiq", "Rafiq Sheikh"],
            ["p-manju", "Manjunath Achar"],
            ["p-subrata", "Subrata Pal"],
          ] as const).map(([kid, fullLabel]) => (
            <button
              key={kid}
              type="button"
              onClick={() => setKarigarId(kid)}
              className={`min-h-[var(--tap-karigar)] rounded-full px-4 py-2 text-xs font-medium ${
                karigarId === kid ? "bg-[var(--ink)] text-[var(--bg)]" : "bg-[var(--bg-2)] text-[var(--ink-2)]"
              }`}
            >
              {fullLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {ws.shop_balances.map((sb) => (
          <div key={sb.shop_id} className="rounded-2xl border border-[var(--hairline-strong)] bg-[var(--card)] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--ink)]">{sb.shop_name}</p>
              <Chip size="sm" variant="soft" color={sb.on_tola ? "success" : "default"}>
                <Chip.Label>{sb.on_tola ? "Signed" : "Offline"}</Chip.Label>
              </Chip>
            </div>
            <div className="mt-2">
              <Gram mg={sb.open_gross_mg} size="md" />
            </div>
            <p className="mt-1 text-[11px] text-[var(--ink-3)]">{sb.active_orders.join(", ") || "No open orders"}</p>
          </div>
        ))}
      </div>

      {ws.pending_events.length > 0 && (
        <div className="rounded-2xl border border-[var(--gold-line)] bg-[var(--card)] p-4" data-testid="karigar-pending-inbox">
          <p className="t-label">Pending co-signatures ({ws.pending_events.length})</p>
          <div className="mt-3 flex flex-col gap-2.5">
            {ws.pending_events.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-2)] p-3 text-xs">
                <div>
                  <p className="font-semibold">{ev.id} · {ev.event_type}</p>
                  <p className="font-mono text-[var(--ink-3)]">
                    {typeof ev.payload.gold_mg === "number" ? formatGrams(ev.payload.gold_mg) : ""} · {ev.timestamp.slice(0, 16)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="md" className="min-h-[var(--tap-karigar)]" onPress={() => void signPending(ev.id, "approve")}>হ্যাঁ · Approve</Button>
                  <Button size="md" className="min-h-[var(--tap-karigar)]" variant="outline" onPress={() => void signPending(ev.id, "reject")}>না · Reject</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--card)] p-4">
        <div className="text-xs">
          <p className="font-semibold text-[var(--ink)]">
            PM Vishwakarma Digital Txns: {ws.karigar.pm_vishwakarma_digital_txns} · Kharchi due: {formatInr(ws.unsettled_kharchi_paise)}
          </p>
          <p className="mt-0.5 text-[var(--ink-3)]">ID: {ws.karigar.vishwakarma_id ?? "Self-declared optional"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="md" className="min-h-[var(--tap-karigar)]" variant="secondary" onPress={() => void askMunim()} data-testid="ask-karigar-munim">
            Ask ADK Munim
          </Button>
          <LinkButton href="/karigar/passport" size="md" className="min-h-[var(--tap-karigar)]" variant="primary">
            <Medal width={14} height={14} />
            Manage Work Passport
          </LinkButton>
        </div>
      </div>

      {munimAnswer && (
        <div className="rounded-2xl border border-[var(--indigo-700)] bg-[var(--bg-2)] p-4 text-xs" data-testid="karigar-munim-answer">
          <p lang="bn" className="text-sm font-medium text-[var(--ink)]">{munimAnswer.bn}</p>
          <p className="mt-1 text-[var(--ink-3)]">{munimAnswer.en}</p>
        </div>
      )}

      {/* Offline IndexedDB Outbox + 14-Day Private Dispute Safety Valve */}
      <div
        data-testid="karigar-offline-outbox"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--card)] p-4 text-xs"
      >
        <div>
          <p className="font-semibold text-[var(--ink)]">
            Offline IndexedDB Outbox: {outboxPending} unsynced item(s) · 14-Day Private Safety Window Active
          </p>
          <p className="mt-0.5 text-[var(--ink-3)]">
            Zero-signal karkhana basements queue Ed25519-signed receipts locally and auto-flush to /v1/sync.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="md" className="min-h-[var(--tap-karigar)]" variant="outline" onPress={() => void queueOfflineSafetyNote()}>
            Queue offline safety note
          </Button>
          {outboxPending > 0 ? (
            <Button size="md" className="min-h-[var(--tap-karigar)]" variant="secondary" onPress={() => void syncOutboxNow()}>
              Flush {outboxPending} to /v1/sync
            </Button>
          ) : null}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--hairline-strong)] bg-[var(--card)] p-4" data-testid="dpdp-consent-panel">
        <p className="t-label flex items-center gap-1.5">
          <ShieldCheck width={14} height={14} /> DPDP Act 2023 · Data Consents (1-tap withdraw)
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {consents.map((c) => {
            const lbl = CONSENT_LABELS[c.purpose_code] ?? { bn: c.purpose_code, en: c.purpose_code };
            return (
              <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-2)] px-3 py-2 text-xs">
                <div>
                  <p lang="bn" className="font-medium text-[var(--ink)]">{lbl.bn}</p>
                  <p className="text-[11px] text-[var(--ink-3)]">{lbl.en}</p>
                </div>
                <Button size="md" className="min-h-[var(--tap-karigar)]" variant={c.granted ? "secondary" : "outline"} onPress={() => void toggleConsent(c)}>
                  {c.granted && <CircleCheckFill width={12} height={12} />}
                  {c.granted ? "On" : "Off"}
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (onPhone) {
    return (
      <div className="flex flex-col gap-6 px-4 py-6">
        {data ? <KarigarPhone followServer /> : null}
        {workspaceCards}
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1240px] items-start gap-10 px-6 py-12 lg:grid-cols-[1.2fr_auto]">
      <div className="flex flex-col gap-6">
        {workspaceCards}
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-xs text-[var(--ink-3)]">Stage live mirror: {step.id} · {step.title}</p>
          <LinkButton href="/stage" size="sm" variant="secondary">Play the week</LinkButton>
        </div>
      </div>
      <PhoneFrame time={step.timeLabel}>{data ? <KarigarPhone followServer /> : null}</PhoneFrame>
    </div>
  );
}
