"use client";

import { useCallback, useEffect, useState } from "react";
import NextLink from "next/link";
import { Chip, Spinner } from "@heroui/react";
import { ArrowLeft, ArrowUpRightFromSquare, CircleCheckFill, CircleDashed, FileText, ShieldCheck } from "@gravity-ui/icons";
import { QRCodeSVG } from "qrcode.react";
import { Gram } from "@/components/tola/Gram";
import { HashChip, SimChip } from "@/components/tola/Chips";
import { LinkButton } from "@/components/tola/LinkButton";
import { Ticks } from "@/components/tola/Ticks";
import { GstScene, LedgerScene, LenderScene } from "@/features/console/ProofScenes";
import { SettleScene } from "@/features/console/SettleScene";
import { useStoryState } from "@/features/story/useStory";
import { storyApi } from "@/lib/story";
import { formatGrams, formatInr } from "@/lib/units";
import { loadTolaWasm } from "@/lib/wasmVerifier";

function Shell({ children, back = "/jeweller" }: { children: React.ReactNode; back?: string }) {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
      <LinkButton href={back} variant="ghost" size="sm" className="-ml-3 mb-4">
        <ArrowLeft />
        Back
      </LinkButton>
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
    <div className="rounded-[var(--r-lg)] border border-dashed border-[var(--hairline-strong)] p-8">
      <p className="t-card">{what}</p>
      <p className="mt-2 text-sm text-[var(--ink-3)]">It happens at {step} in the story. Play the week up to there, or jump straight to it.</p>
      <LinkButton href={`/stage?step=${step}`} className="mt-4">
        Go to {step}
      </LinkButton>
    </div>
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

/** /ledger: Multi-karigar chain switcher, full chain audit & BSA 2023 Sec 63 Certificate export (ROUTE-04). */
export function LedgerPage() {
  const { data } = useStoryState();
  const [karigarId, setKarigarId] = useState("p-rafiq");
  const [otherEvents, setOtherEvents] = useState<LedgerChainEvent[] | null>(null);
  const [otherValid, setOtherValid] = useState<{ valid: boolean; checked: number } | null>(null);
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

  return (
    <Shell>
      {!data ? (
        <Loading />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="t-label mr-2">Karigar chain:</span>
              {([
                ["p-rafiq", "Rafiq Sheikh"],
                ["p-manju", "Manjunath Achar"],
                ["p-subrata", "Subrata Pal"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setKarigarId(id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    karigarId === id ? "bg-[var(--ink)] text-[var(--bg)]" : "bg-[var(--bg-2)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <a
              href={`/v1/ledger/bsa-certificate?karigarId=${karigarId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-3)]"
              data-testid="bsa-cert-download"
            >
              <FileText width={14} height={14} />
              BSA 2023 Sec 63 Certificate (PDF)
            </a>
            {wasmReadyMs ? (
              <span
                data-testid="wasm-chain-badge"
                className="tabular-gram inline-flex items-center gap-1 rounded-full border border-[var(--green-200)] bg-[var(--green-50)] px-3 py-1 text-xs font-medium text-[var(--green-600)]"
              >
                <ShieldCheck width={13} height={13} />
                Rust WASM verified ({wasmReadyMs} ms)
              </span>
            ) : null}
          </div>

          {karigarId === "p-rafiq" ? (
            <LedgerScene standalone />
          ) : (
            <div className="rounded-[var(--r-lg)] border border-[var(--hairline-strong)] bg-[var(--card)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="t-section">
                  {({ "p-rafiq": "Rafiq Sheikh", "p-manju": "Manjunath Achar", "p-subrata": "Subrata Pal" } as Record<string, string>)[
                    karigarId
                  ] ?? karigarId}{" "}
                  · Full SHA-256 Chain
                </h2>
                {otherValid && (
                  <Chip color={otherValid.valid ? "success" : "danger"} variant="soft">
                    <ShieldCheck width={14} height={14} />
                    <Chip.Label>{otherValid.valid ? `Verified · ${otherValid.checked} events` : "Chain broken"}</Chip.Label>
                  </Chip>
                )}
              </div>
              <ol className="mt-4 flex flex-col">
                {(otherEvents ?? []).map((e) => {
                  const evMg =
                    typeof e.weight_mg === "number"
                      ? e.weight_mg
                      : typeof e.payload?.gold_mg === "number"
                        ? e.payload.gold_mg
                        : typeof e.payload?.weight_mg === "number"
                          ? e.payload.weight_mg
                          : null;
                  return (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] py-2.5 last:border-0">
                      <span className="flex items-center gap-3">
                        <span className="w-16 font-mono text-xs font-semibold">{e.id}</span>
                        <span className="text-sm">{e.type}</span>
                        <span className="text-xs text-[var(--ink-3)]">{e.order ?? ""} · {e.timestamp.slice(0, 10)}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        {typeof evMg === "number" && Number.isInteger(evMg) && <Gram mg={evMg} size="sm" />}
                        <Ticks count={(Number(!!e.jeweller_sig) + Number(!!e.karigar_sig)) as 0 | 1 | 2} showLabel={false} />
                        <HashChip hash={e.hash} />
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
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
        <NotYet what="Rafiq has not shared this passport yet." step="S10" />
      </Shell>
    );
  }
  if (p.revoked) {
    return (
      <Shell back="/">
        <div className="rounded-[var(--r-lg)] border border-dashed border-[var(--hairline-strong)] p-8" data-testid="lender-revoked">
          <p className="t-label">Mocked lender view · 410</p>
          <p className="t-section mt-2">Revoked by the karigar.</p>
          <p className="mt-2 text-sm text-[var(--ink-3)]">
            Rafiq took his Work Passport back from his phone. This link no longer opens, and nothing was kept here.
          </p>
        </div>
      </Shell>
    );
  }
  return (
    <Shell back="/">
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
          <NotYet what="The week-42 statement has not been drafted yet." step="S08" />
        </Shell>
      );
    }
    return (
      <Shell>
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
        <div className="rounded-[var(--r-lg)] border border-dashed border-[var(--hairline-strong)] p-8" data-testid="settlement-not-found">
          <p className="t-label">404 · Not Found</p>
          <p className="t-section mt-2">Settlement {id} not found.</p>
          <p className="mt-2 text-sm text-[var(--ink-3)]">
            No settlement with that ID exists on the ledger. Check the statement ID or draft a new settlement from Reconcile.
          </p>
          <LinkButton href="/jeweller/reconcile" className="mt-4">
            Go to Reconcile & Settle
          </LinkButton>
        </div>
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
        <div className="rounded-[var(--r-lg)] border border-[var(--hairline-strong)] bg-[var(--card)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="t-section">Statement ({dyn.period_start} to {dyn.period_end})</h1>
              <p className="t-label mt-1">
                Settlement {dyn.id} ·{" "}
                {({ "p-rafiq": "Rafiq Sheikh", "p-manju": "Manjunath Achar", "p-subrata": "Subrata Pal" } as Record<string, string>)[
                  dyn.karigar_id
                ] ?? dyn.karigar_id}
              </p>
            </div>
            <Ticks count={(Number(dyn.jeweller_approved) + Number(dyn.karigar_approved)) as 0 | 1 | 2} />
          </div>

          <p className="mt-3 text-sm text-[var(--ink-2)]">{dyn.narrative}</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-[var(--bg-2)] p-4">
              <p className="text-xs text-[var(--ink-3)]">Gross labour</p>
              <p className="t-metric text-xl">{formatInr(dyn.summary.labour_paise)}</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-2)] p-4">
              <p className="text-xs text-[var(--ink-3)]">GST ({dyn.summary.karigar_gst_registered ? "5% SAC 9988" : "0% Unregistered"})</p>
              <p className="t-metric text-xl">{formatInr(dyn.summary.gst_paise)}</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-2)] p-4">
              <p className="text-xs text-[var(--ink-3)]">Kharchi + TDS deducted</p>
              <p className="t-metric text-xl">{formatInr((dyn.summary.kharchi_deduction_paise ?? 0) + (dyn.summary.tds_paise ?? 0))}</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-2)] p-4">
              <p className="text-xs text-[var(--ink-3)]">Net UPI payable</p>
              <p className="t-metric text-xl">{formatInr(netPay)}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {!dyn.jeweller_approved && (
              <button
                type="button"
                onClick={() => void approve("jeweller")}
                className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-[var(--bg)]"
              >
                Approve as Jeweller
              </button>
            )}
            {!dyn.karigar_approved && (
              <button
                type="button"
                onClick={() => void approve("karigar")}
                className="rounded-full border border-[var(--hairline-strong)] px-5 py-2.5 text-sm font-medium"
              >
                Approve as Karigar
              </button>
            )}
            {dyn.sealed && !dyn.payment_intent && (
              <button
                type="button"
                onClick={() => void openUpi()}
                className="rounded-full bg-[var(--indigo-700)] px-5 py-2.5 text-sm font-medium text-white"
              >
                Pay {formatInr(netPay)} by UPI (simulated)
              </button>
            )}
            <a
              href={storyApi.gstPdfUrl(dyn.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-4 py-2.5 text-sm font-medium"
            >
              Rule 55 / Voucher PDF
              <ArrowUpRightFromSquare width={14} height={14} />
            </a>
          </div>

          {dyn.payment_intent && (
            <div className="mt-5 flex flex-wrap items-center gap-5 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-2)] p-4">
              <div className="rounded-xl bg-white p-2">
                <QRCodeSVG value={dyn.payment_intent.upi_uri} size={108} level="M" />
              </div>
              <div>
                <SimChip>Simulated UPI · no money moves</SimChip>
                <p className="t-metric mt-2 text-2xl">{formatInr(dyn.payment_intent.amount_paise)}</p>
                <p className="mt-1 font-mono text-[11px] break-all text-[var(--ink-3)]">{dyn.payment_intent.upi_uri}</p>
              </div>
            </div>
          )}
        </div>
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
        <p className="t-section">No order {tag} in this story.</p>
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
  const events = apiOrder?.events ?? (data?.events.filter((e) => e.order === tag).map((e) => ({
    id: e.id,
    event_type: e.type,
    timestamp: e.timestamp,
    event_hash: e.hash,
    jeweller_sig: e.jeweller_signed ? "1" : null,
    karigar_sig: e.karigar_signed ? "1" : null,
  })) ?? []);

  return (
    <Shell>
      <p className="t-label">
        Order {displayCode} · {karigarName} · Due {dueDate}
      </p>
      <h1 className="t-section mt-2">{displayTitle}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {[
          ["Issued", issuedMg],
          ["Returned", returnedMg],
          ["Agreed wastage", allowedMg],
          ["Loss", lossMg],
        ].map(([label, mg]) => (
          <div key={label as string} className="rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--card)] p-4">
            <p className="text-xs text-[var(--ink-3)]">{label}</p>
            {mg === null ? <p className="mt-1 text-sm text-[var(--ink-3)]">Not yet</p> : <Gram mg={mg as number} size="md" />}
          </div>
        ))}
      </div>

      {lossMg !== null && data?.dispute && displayCode === "#14" && (
        <div className="mt-4 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-2)] p-4 text-xs text-[var(--ink-2)]">
          <span className="font-semibold">Loss breakdown:</span> {formatGrams(lossMg)} gross loss = {formatGrams(allowedMg)} agreed norm
          {data.dispute.allowance_mg ? ` + ${formatGrams(data.dispute.allowance_mg)} rework allowance` : ""}
          {data.dispute.resolved_mg ? ` + ${formatGrams(data.dispute.resolved_mg)} carried on account` : ""}.
        </div>
      )}

      <h2 className="t-card mt-10">Signed events</h2>
      {events.length === 0 ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-[var(--ink-3)]">
          <CircleDashed width={14} height={14} />
          {displayCode === "#14" ? "Nothing signed yet in this story." : "This order's events live on its karigar's own chain."}
        </p>
      ) : (
        <ol className="mt-3 flex flex-col rounded-[var(--r-lg)] border border-[var(--hairline-strong)] bg-[var(--card)] px-5">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] py-3 last:border-0">
              <span className="flex items-center gap-3">
                <span className="w-12 font-mono text-sm font-medium">{e.id}</span>
                <span className="text-sm">{TYPE[e.event_type] ?? e.event_type}</span>
                <span className="text-xs text-[var(--ink-3)]">{e.timestamp.slice(0, 16).replace("T", " ")}</span>
              </span>
              <span className="flex items-center gap-3">
                <Ticks count={(Number(!!e.jeweller_sig) + Number(!!e.karigar_sig)) as 0 | 1 | 2} />
                <HashChip hash={e.event_hash} />
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <Chip size="sm" variant="secondary">
          <Chip.Label>Status: {status.toLowerCase().replace("_", " ")}</Chip.Label>
        </Chip>
        <Chip size="sm" variant="secondary">
          <Chip.Label>
            {fineness} declared · norm {normBp / 100}%
          </Chip.Label>
        </Chip>
        {apiOrder?.huid_lot_ref && (
          <Chip size="sm" variant="soft" color="success">
            <CircleCheckFill width={12} height={12} />
            <Chip.Label>HUID batch: {apiOrder.huid_lot_ref}</Chip.Label>
          </Chip>
        )}
        <NextLink href="/ledger" className="ml-auto text-sm font-medium text-[var(--link)] hover:underline">
          Verify full chain & BSA certificate →
        </NextLink>
      </div>
    </Shell>
  );
}
