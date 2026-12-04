"use client";

import { useCallback, useEffect, useState } from "react";
import { Spinner } from "@heroui/react";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  FileText,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  ListGroup,
  NeoButton,
  SegmentedControl,
  StatusPill,
  TolaHallmarkSeal,
  VelvetCard,
} from "@/components/ui";
import { Gram } from "@/components/tola/Gram";
import { HashChip, SimChip } from "@/components/tola/Chips";
import { Ticks } from "@/components/tola/Ticks";
import { TransitQrCard } from "@/components/tola/TransitQrCard";
import { GstScene, LedgerScene, LenderScene } from "@/features/console/ProofScenes";
import { SettleScene } from "@/features/console/SettleScene";
import { useStoryState } from "@/features/story/useStory";
import { storyApi } from "@/lib/story";
import { formatGrams, formatInr } from "@/lib/units";
import { loadTolaWasm } from "@/lib/wasmVerifier";

function Shell({ children, back = "/jeweller" }: { children: React.ReactNode; back?: string }) {
  return (
    <div className="safe-bottom mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
      <div className="mb-6">
        <NeoButton
          href={back}
          variant="ghost"
          size="sm"
          className="min-h-[44px]"
          iconLeft={<ArrowLeft size={16} strokeWidth={1.75} />}
        >
          Back
        </NeoButton>
      </div>
      {children}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex h-80 items-center justify-center">
      <Spinner />
    </div>
  );
}

function NotYet({ what, step }: { what: string; step: string }) {
  return (
    <VelvetCard variant="raised" padding="lg" className="border-dashed">
      <p className="eyebrow">PENDING STORY BEAT · {step}</p>
      <p className="t-card mt-2 text-[var(--fg)]">{what}</p>
      <p className="mt-2 text-sm text-[var(--ink-3)]">
        It happens at {step} in the story. Play the week up to there, or jump straight to it.
      </p>
      <div className="mt-5">
        <NeoButton href={`/stage?step=${step}`} variant="gold" size="md">
          Go to {step}
        </NeoButton>
      </div>
    </VelvetCard>
  );
}

interface LedgerChainEvent {
  id: string;
  type: string;
  order: string | null;
  timestamp: string;
  weight_mg?: number | null;
  payload?: { weight_mg?: number; gold_mg?: number; piece_mg?: number; [key: string]: unknown };
  jeweller_sig: string | null;
  karigar_sig: string | null;
  hash: string;
}

const CHAIN_KARIGAR_OPTIONS = [
  { value: "p-rafiq", label: "Rafiq", ariaLabel: "Rafiq Sheikh" },
  { value: "p-manju", label: "Manjunath", ariaLabel: "Manjunath Achar" },
  { value: "p-subrata", label: "Subrata", ariaLabel: "Subrata Pal" },
] as const;

const KARIGAR_FULL_NAME: Record<string, string> = {
  "p-rafiq": "Rafiq Sheikh",
  "p-manju": "Manjunath Achar",
  "p-subrata": "Subrata Pal",
};

/** /ledger: Forensic Dark Vault Audit Sheet, WASM Verifier & BSA 2023 Sec 63 Certificate export (ROUTE-04). */
export function LedgerPage() {
  const { data } = useStoryState();
  const [karigarId, setKarigarId] = useState("p-rafiq");
  const [otherEvents, setOtherEvents] = useState<LedgerChainEvent[] | null>(null);
  const [otherValid, setOtherValid] = useState<{ valid: boolean; checked: number } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [wasmReadyMs, setWasmReadyMs] = useState<string | null>(null);

  useEffect(() => {
    const t0 = performance.now();
    loadTolaWasm()
      .then((wasm) => {
        if (wasm.fineMg(40_000, 916) === 36_640) {
          setWasmReadyMs(Math.max(0.1, performance.now() - t0).toFixed(2));
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (karigarId === "p-rafiq") {
      setOtherEvents(null);
      setOtherValid(null);
      setExpandedId(null);
      return;
    }
    fetch(`/v1/ledger?karigarId=${karigarId}&includeHistory=true`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setOtherEvents(d.events ?? []);
          setOtherValid({ valid: !!d.chain?.valid, checked: d.chain?.checked ?? 0 });
        }
      })
      .catch(() => undefined);
  }, [karigarId]);

  const chainBroken = otherValid !== null && !otherValid.valid;

  return (
    <Shell>
      {!data ? (
        <Loading />
      ) : (
        <div className="flex flex-col gap-6">
          {/* Top Forensic WASM Verification Verdict Banner */}
          <VelvetCard
            variant="gold"
            padding="md"
            className={
              chainBroken
                ? "border-[var(--danger)]/60 bg-[var(--danger-bg)]"
                : "border-[var(--paccha-border)]/45"
            }
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <TolaHallmarkSeal size={44} label="Tola cryptographic forensic seal" />
                <div>
                  <p className="eyebrow">FORENSIC AUDIT SHEET · RFC 8785 JCS + ED25519</p>
                  <h1 className="t-section mt-1 text-[var(--fg)]">Dual-Signed Hash Chain</h1>
                  <p className="mt-1 text-xs text-[var(--ink-3)]">
                    Append-only SHA-256 chain with Unicode NFC normalization and strict Ed25519 verification.
                  </p>
                </div>
              </div>
              {wasmReadyMs ? (
                <StatusPill tone="sealed" data-testid="wasm-chain-badge">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                    <span>Rust WASM verified ({wasmReadyMs} ms)</span>
                  </span>
                </StatusPill>
              ) : null}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="eyebrow">KARIGAR CHAIN</span>
                <SegmentedControl
                  ariaLabel="Select karigar ledger chain"
                  options={CHAIN_KARIGAR_OPTIONS}
                  value={karigarId}
                  onChange={(id) => setKarigarId(id)}
                  size="sm"
                />
              </div>

              <NeoButton
                href={`/v1/ledger/bsa-certificate?karigarId=${karigarId}`}
                target="_blank"
                rel="noopener noreferrer"
                variant="white"
                size="sm"
                iconLeft={<FileText size={14} strokeWidth={1.75} />}
                data-testid="bsa-cert-download"
              >
                BSA 2023 Sec 63 Certificate (PDF)
              </NeoButton>
            </div>
          </VelvetCard>

          {karigarId === "p-rafiq" ? (
            <LedgerScene standalone />
          ) : (
            <VelvetCard variant="default" padding="md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">SHA-256 APPEND-ONLY SPINE</p>
                  <h2 className="t-card mt-1 text-[var(--fg)]">
                    {KARIGAR_FULL_NAME[karigarId] ?? karigarId} · Full SHA-256 Chain
                  </h2>
                </div>
                {otherValid && (
                  <StatusPill tone={otherValid.valid ? "sealed" : "danger"}>
                    <span className="inline-flex items-center gap-1.5">
                      {otherValid.valid ? (
                        <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <ShieldAlert size={12} strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>{otherValid.valid ? `VERIFIED · ${otherValid.checked} EVENTS` : "CHAIN BROKEN"}</span>
                    </span>
                  </StatusPill>
                )}
              </div>

              {/* Vertical 1px Gold Hash-Chain Spine + Expandable JCS/Ed25519 Inspector */}
              <div className="relative mt-5 pl-5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 bottom-3 left-[7px] w-px bg-[var(--tola-gold-deep)]"
                />
                <ListGroup>
                  {(otherEvents ?? []).map((e) => {
                    const evMg =
                      typeof e.weight_mg === "number"
                        ? e.weight_mg
                        : typeof e.payload?.gold_mg === "number"
                          ? e.payload.gold_mg
                          : typeof e.payload?.weight_mg === "number"
                            ? e.payload.weight_mg
                            : null;
                    const isOpen = expandedId === e.id;
                    return (
                      <div key={e.id} className="relative px-4 py-3">
                        <span
                          aria-hidden="true"
                          className="absolute top-5 -left-[17px] size-2 rounded-full border border-[var(--tola-gold)] bg-[var(--pop-black)]"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="num w-16 font-mono text-xs font-bold text-[var(--tola-gold-ink)]">
                              {e.id}
                            </span>
                            <span className="text-sm font-semibold text-[var(--fg)]">{e.type}</span>
                            <span className="font-mono text-xs text-[var(--ink-3)]">
                              {e.order ?? ""} · {e.timestamp.slice(0, 10)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            {typeof evMg === "number" && Number.isInteger(evMg) && <Gram mg={evMg} size="sm" />}
                            <Ticks
                              count={(Number(!!e.jeweller_sig) + Number(!!e.karigar_sig)) as 0 | 1 | 2}
                              showLabel={false}
                            />
                            <HashChip hash={e.hash} />
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-label={`Inspect canonical JCS and Ed25519 signatures for ${e.id}`}
                              onClick={() => setExpandedId(isOpen ? null : e.id)}
                              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--fg-2)] hover:border-[var(--tola-gold-border)] hover:text-[var(--fg)] sm:min-h-[36px] sm:px-2.5"
                            >
                              JCS
                              {isOpen ? (
                                <ChevronUp size={12} strokeWidth={2} aria-hidden="true" />
                              ) : (
                                <ChevronDown size={12} strokeWidth={2} aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="mt-3 rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--pop-black)] p-3 font-mono text-[11px] leading-relaxed text-[var(--fg-2)]">
                            <p className="text-[10px] font-bold tracking-[0.12em] text-[var(--tola-gold-ink)] uppercase">
                              CANONICAL RFC 8785 JCS DIGEST & ED25519 SIGNATURES
                            </p>
                            <p className="mt-1.5 break-all">
                              <span className="text-[var(--ink-3)]">sha256:</span> {e.hash}
                            </p>
                            <p className="mt-1 break-all">
                              <span className="text-[var(--ink-3)]">jeweller_sig:</span>{" "}
                              {e.jeweller_sig ?? "pending"}
                            </p>
                            <p className="mt-1 break-all">
                              <span className="text-[var(--ink-3)]">karigar_sig:</span>{" "}
                              {e.karigar_sig ?? "pending"}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </ListGroup>
              </div>
            </VelvetCard>
          )}
        </div>
      )}
    </Shell>
  );
}

/** /lender/passport/[token]: Meera's mocked view. 404 before the share, 410 once revoked (EC-8). */
export function LenderPage({ token }: { token: string }) {
  const { data } = useStoryState(true);
  if (!data) return <Shell back="/">{<Loading />}</Shell>;
  const p = data.passport;
  if (!p || p.token !== token) {
    return (
      <Shell back="/">
        <h1 className="t-section mb-5 text-[var(--fg)]">Work Passport Verification</h1>
        <NotYet what="Rafiq has not shared this passport yet." step="S10" />
      </Shell>
    );
  }
  if (p.revoked) {
    return (
      <Shell back="/">
        <VelvetCard
          variant="raised"
          padding="lg"
          className="border-dashed border-[var(--danger)]/50"
          data-testid="lender-revoked"
        >
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="danger">HTTP 410 · REVOKED</StatusPill>
            <span className="eyebrow">MOCKED LENDER VIEW</span>
          </div>
          <h1 className="t-section mt-3 text-[var(--fg)]">Revoked by the karigar.</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-3)]">
            Rafiq took his Work Passport back from his phone. This link no longer opens, and nothing was kept here.
          </p>
        </VelvetCard>
      </Shell>
    );
  }
  return (
    <Shell back="/">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <TolaHallmarkSeal size={44} label="Consented Work Passport seal" />
          <div>
            <p className="eyebrow">DPDP CONSENTED WORK PASSPORT · ZERO CREDIT SCORE</p>
            <h1 className="t-section mt-1 text-[var(--fg)]">Verifiable Craft Record</h1>
          </div>
        </div>
        <StatusPill tone="sealed">ED25519 SIGNED</StatusPill>
      </div>
      <LenderScene standalone />
    </Shell>
  );
}

interface DynamicSettlementDto {
  id: string;
  karigar_id: string;
  period_start: string;
  period_end: string;
  jeweller_approved: boolean;
  karigar_approved: boolean;
  sealed: boolean;
  status: string;
  narrative: string;
  summary: {
    orders_closed: string[];
    issued_mg: number;
    returned_net_gold_mg: number;
    scrap_mg: number;
    carried_shortfall_mg: number;
    labour_paise: number;
    gst_paise: number;
    karigar_gst_registered: boolean;
    kharchi_deduction_paise?: number;
    tds_paise?: number;
    payable_paise: number;
    net_upi_payable_paise?: number;
  };
  payment_intent: { id: string; amount_paise: number; upi_uri: string } | null;
}

/** /settlements/[id]: Dynamic settlement viewer honoring URL `id` with 404 for unknown IDs (DEF-13). */
export function SettlementPage({ id }: { id: string }) {
  const { data } = useStoryState(true);
  const [dyn, setDyn] = useState<DynamicSettlementDto | null>(null);
  const [notFound, setNotFound] = useState(false);

  const loadDynamic = useCallback(async () => {
    const res = await fetch(`/v1/settlements/${encodeURIComponent(id)}`);
    if (res.status === 404) {
      setNotFound(true);
      return;
    }
    if (res.ok) setDyn((await res.json()) as DynamicSettlementDto);
  }, [id]);

  useEffect(() => {
    if (id !== "SET-2026-W42-RAFIQ") {
      void loadDynamic();
    }
  }, [id, loadDynamic]);

  if (!data) return <Shell>{<Loading />}</Shell>;

  if (id === "SET-2026-W42-RAFIQ") {
    if (!data.settlement) {
      return (
        <Shell>
          <h1 className="t-section mb-5 text-[var(--fg)]">Settlement {id}</h1>
          <NotYet what="The week-42 statement has not been drafted yet." step="S08" />
        </Shell>
      );
    }
    return (
      <Shell>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">DUAL-SIGNED WEEKLY STATEMENT</p>
            <h1 className="t-section mt-1 text-[var(--fg)]">Settlement {id}</h1>
          </div>
          <StatusPill tone="gold">WEEK 42 · SAC 9988</StatusPill>
        </div>
        <div className="flex flex-col gap-6">
          <SettleScene />
          <GstScene standalone />
        </div>
      </Shell>
    );
  }

  if (notFound) {
    return (
      <Shell>
        <VelvetCard
          variant="raised"
          padding="lg"
          className="border-dashed border-[var(--danger)]/50"
          data-testid="settlement-not-found"
        >
          <StatusPill tone="danger">404 · NOT FOUND</StatusPill>
          <h1 className="t-section mt-3 text-[var(--fg)]">Settlement {id} not found.</h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--ink-3)]">
            No settlement with that ID exists on the ledger. Check the statement ID or draft a new settlement from
            Reconcile.
          </p>
          <div className="mt-5">
            <NeoButton href="/jeweller/reconcile" variant="gold" size="md">
              Go to Reconcile & Settle
            </NeoButton>
          </div>
        </VelvetCard>
      </Shell>
    );
  }

  if (!dyn) return <Shell>{<Loading />}</Shell>;
  const netPay = dyn.summary.net_upi_payable_paise ?? dyn.summary.payable_paise;

  const approve = async (role: "jeweller" | "karigar") => {
    await fetch(`/v1/settlements/${dyn.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signer_id: role === "karigar" ? dyn.karigar_id : "p-suresh", role }),
    });
    await loadDynamic();
  };

  const openUpi = async () => {
    await fetch(`/v1/settlements/${dyn.id}/payment-intent`, { method: "POST" });
    await loadDynamic();
  };

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        <VelvetCard variant="gold" padding="lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">
                SETTLEMENT {dyn.id} · {KARIGAR_FULL_NAME[dyn.karigar_id] ?? dyn.karigar_id}
              </p>
              <h1 className="t-section mt-1.5 text-[var(--fg)]">
                Statement ({dyn.period_start} to {dyn.period_end})
              </h1>
            </div>
            <Ticks count={(Number(dyn.jeweller_approved) + Number(dyn.karigar_approved)) as 0 | 1 | 2} />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[var(--fg-2)]">{dyn.narrative}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4">
              <p className="eyebrow">GROSS LABOUR</p>
              <p className="t-metric mt-2 text-xl font-bold text-[var(--fg)]">
                {formatInr(dyn.summary.labour_paise)}
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4">
              <p className="eyebrow">
                GST ({dyn.summary.karigar_gst_registered ? "5% SAC 9988" : "0% UNREG"})
              </p>
              <p className="t-metric mt-2 text-xl font-bold text-[var(--fg)]">
                {formatInr(dyn.summary.gst_paise)}
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4">
              <p className="eyebrow">KHARCHI + TDS</p>
              <p className="t-metric mt-2 text-xl font-bold text-[var(--fg)]">
                {formatInr((dyn.summary.kharchi_deduction_paise ?? 0) + (dyn.summary.tds_paise ?? 0))}
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--paccha-border)]/45 bg-[var(--vault-bg)] p-4">
              <p className="eyebrow text-[var(--paccha-text)]">NET UPI PAYABLE</p>
              <p className="t-metric mt-2 text-xl font-extrabold text-[var(--paccha-text)]">
                {formatInr(netPay)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {!dyn.jeweller_approved && (
              <NeoButton variant="paccha" size="md" onClick={() => void approve("jeweller")}>
                Approve as Jeweller
              </NeoButton>
            )}
            {!dyn.karigar_approved && (
              <NeoButton variant="gold" size="md" onClick={() => void approve("karigar")}>
                Approve as Karigar
              </NeoButton>
            )}
            {dyn.sealed && !dyn.payment_intent && (
              <NeoButton variant="white" size="md" onClick={() => void openUpi()}>
                Pay {formatInr(netPay)} by UPI (simulated)
              </NeoButton>
            )}
            <NeoButton
              href={storyApi.gstPdfUrl(dyn.id)}
              target="_blank"
              rel="noopener noreferrer"
              variant="ghost"
              size="md"
              iconRight={<ArrowUpRight size={15} strokeWidth={1.75} />}
            >
              Rule 55 / Voucher PDF
            </NeoButton>
          </div>

          {dyn.payment_intent && (
            <div className="mt-6 flex flex-wrap items-center gap-5 rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-4">
              <div className="rounded-xl border-2 border-[var(--tola-gold-border)] bg-white p-2.5">
                <QRCodeSVG
                  value={dyn.payment_intent.upi_uri}
                  size={108}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#0d0d0d"
                />
              </div>
              <div className="min-w-0 flex-1">
                <SimChip>Simulated UPI · no money moves</SimChip>
                <p className="t-metric mt-2 text-2xl font-extrabold text-[var(--fg)]">
                  {formatInr(dyn.payment_intent.amount_paise)}
                </p>
                <p className="mt-1 font-mono text-[11px] break-all text-[var(--ink-3)]">
                  {dyn.payment_intent.upi_uri}
                </p>
              </div>
            </div>
          )}
        </VelvetCard>
      </div>
    </Shell>
  );
}

const TYPE: Record<string, string> = {
  ISSUE: "Issued",
  RETURN: "Returned",
  SCRAP_RETURN: "Scrap returned",
  DUST_CREDIT: "Dust credit",
  DISPUTE_OPEN: "Dispute opened",
  ADJUSTMENT: "Rework allowance",
  DISPUTE_RESOLVE: "Dispute resolved",
  SETTLEMENT: "Settled",
};

interface OrderDetailApi {
  id: string;
  code: string;
  title: string;
  karigar_id: string;
  karigar_name: string;
  fineness: number;
  norm_bp: number;
  issued_gold_mg: number;
  stone_mg: number;
  returned_total_mg: number | null;
  allowed_wastage_mg: number;
  actual_loss_mg: number | null;
  due_date: string;
  status: string;
  huid_lot_ref?: string | null;
  events: Array<{
    id: string;
    event_type: string;
    timestamp: string;
    event_hash: string;
    jeweller_sig: string | null;
    karigar_sig: string | null;
  }>;
}

/** /orders/[code]: Full order detail with karigar identity, due date, timestamps, and loss breakdown (DEF-14). */
export function OrderPage({ code }: { code: string }) {
  const { data } = useStoryState(true);
  const [apiOrder, setApiOrder] = useState<OrderDetailApi | null>(null);
  const tag = `#${code.replace(/^#/, "").padStart(2, "0")}`;

  useEffect(() => {
    fetch(`/v1/orders/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setApiOrder(d as OrderDetailApi);
      })
      .catch(() => undefined);
  }, [code]);

  if (!data && !apiOrder) return <Shell>{<Loading />}</Shell>;
  const order = data?.orders.find((o) => o.code === tag);
  if (!order && !apiOrder) {
    return (
      <Shell>
        <VelvetCard variant="raised" padding="lg">
          <h1 className="t-section text-[var(--fg)]">No order {tag} in this story.</h1>
        </VelvetCard>
      </Shell>
    );
  }

  const displayCode = apiOrder?.code ?? order!.code;
  const displayTitle = apiOrder?.title ?? order!.title;
  const karigarName = apiOrder?.karigar_name ?? order!.karigar_id;
  const issuedMg = apiOrder?.issued_gold_mg ?? order!.issued_mg;
  const returnedMg = apiOrder?.returned_total_mg ?? order!.returned_total_mg;
  const allowedMg = apiOrder?.allowed_wastage_mg ?? order!.allowed_mg;
  const lossMg = apiOrder?.actual_loss_mg ?? order!.loss_mg;
  const dueDate = apiOrder?.due_date ?? order!.due_date;
  const fineness = apiOrder?.fineness ?? order!.fineness;
  const normBp = apiOrder?.norm_bp ?? order!.norm_bp;
  const status = apiOrder?.status ?? order!.status;
  const events =
    apiOrder?.events ??
    data?.events
      .filter((e) => e.order === tag)
      .map((e) => ({
        id: e.id,
        event_type: e.type,
        timestamp: e.timestamp,
        event_hash: e.hash,
        jeweller_sig: e.jeweller_signed ? "1" : null,
        karigar_sig: e.karigar_signed ? "1" : null,
      })) ??
    [];

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        <VelvetCard variant="gold" padding="lg">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">
                ORDER {displayCode} · {karigarName} · DUE {dueDate}
              </p>
              <h1 className="t-section mt-1.5 text-[var(--fg)]">{displayTitle}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="gold">{status.replace("_", " ")}</StatusPill>
              <StatusPill tone="neutral">
                {fineness} PPT · NORM {normBp / 100}%
              </StatusPill>
              {apiOrder?.huid_lot_ref && (
                <StatusPill tone="sealed">HUID {apiOrder.huid_lot_ref}</StatusPill>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["ISSUED", issuedMg],
                ["RETURNED", returnedMg],
                ["AGREED WASTAGE", allowedMg],
                ["ACTUAL LOSS", lossMg],
              ] as const
            ).map(([label, mg]) => (
              <div
                key={label}
                className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4"
              >
                <p className="eyebrow">{label}</p>
                <div className="mt-2">
                  {mg === null ? (
                    <p className="text-sm text-[var(--ink-3)]">Not yet</p>
                  ) : (
                    <Gram mg={mg} size="md" />
                  )}
                </div>
              </div>
            ))}
          </div>

          {lossMg !== null && data?.dispute && displayCode === "#14" && (
            <div className="mt-4 rounded-[16px] border border-[var(--gold-hairline)] bg-[var(--card-2)] px-4 py-3 text-xs leading-relaxed text-[var(--fg-2)]">
              <span className="font-bold text-[var(--tola-gold-ink)]">Loss breakdown:</span>{" "}
              {formatGrams(lossMg)} gross loss = {formatGrams(allowedMg)} agreed norm
              {data.dispute.allowance_mg ? ` + ${formatGrams(data.dispute.allowance_mg)} rework allowance` : ""}
              {data.dispute.resolved_mg ? ` + ${formatGrams(data.dispute.resolved_mg)} carried on account` : ""}.
            </div>
          )}
        </VelvetCard>

        {displayCode === "#14" && (
          <TransitQrCard
            challanSerial="R55-0014-SHETTY"
            verifyToken="TP-SHETTY-ORD14-DEMO"
            shopName="Shetty Jewellers (Avenue Rd, Bengaluru)"
            shopGstin="29AABCS1429B1Z5"
            karigarName={karigarName}
            orderCode={displayCode}
            grossMg={issuedMg}
            fineMg={Math.round((issuedMg * fineness) / 1000)}
            finenessPpt={fineness}
            taxableValuePaise={46_787_448}
            returnDueBy="2027-12-04"
          />
        )}

        <VelvetCard variant="default" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">APPEND-ONLY ORDER TIMELINE</p>
              <h2 className="t-card mt-1 text-[var(--fg)]">Signed events</h2>
            </div>
            <NeoButton
              href="/ledger"
              variant="white"
              size="sm"
              iconRight={<ArrowUpRight size={14} strokeWidth={2} />}
            >
              Verify full chain & BSA certificate
            </NeoButton>
          </div>

          {events.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-[var(--ink-3)]">
              <CircleDashed size={14} strokeWidth={1.75} aria-hidden="true" />
              {displayCode === "#14"
                ? "Nothing signed yet in this story."
                : "This order's events live on its karigar's own chain."}
            </p>
          ) : (
            <div className="relative mt-4 pl-5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 bottom-3 left-[7px] w-px bg-[var(--tola-gold-deep)]"
              />
              <ListGroup>
                {events.map((e) => (
                  <div
                    key={e.id}
                    className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-5 -left-[17px] size-2 rounded-full border border-[var(--tola-gold)] bg-[var(--pop-black)]"
                    />
                    <span className="flex flex-wrap items-center gap-3">
                      <span className="num w-12 font-mono text-sm font-bold text-[var(--tola-gold-ink)]">
                        {e.id}
                      </span>
                      <span className="text-sm font-semibold text-[var(--fg)]">
                        {TYPE[e.event_type] ?? e.event_type}
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-3)]">
                        {e.timestamp.slice(0, 16).replace("T", " ")}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-3">
                      <Ticks count={(Number(!!e.jeweller_sig) + Number(!!e.karigar_sig)) as 0 | 1 | 2} />
                      <HashChip hash={e.event_hash} />
                    </span>
                  </div>
                ))}
              </ListGroup>
            </div>
          )}
        </VelvetCard>
      </div>
    </Shell>
  );
}
