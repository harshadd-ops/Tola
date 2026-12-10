"use client";

import { useState } from "react";
import { Meter, Separator } from "@heroui/react";
import {
  ArrowUpRightFromSquare,
  CircleCheckFill,
  CircleXmarkFill,
  FileText,
  Link as LinkIcon,
  LinkSlash,
  ShieldCheck,
} from "@gravity-ui/icons";
import { HashChip, SimChip } from "@/components/tola/Chips";
import { BrowserFrame } from "@/components/tola/Devices";
import { Gram } from "@/components/tola/Gram";
import { Ticks } from "@/components/tola/Ticks";
import { ListGroup, NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { verifyEventSignature, verifyLedgerChain } from "@/lib/crypto";
import type { PassportShareData } from "@/lib/api";
import { storyApi, type PassportSummary } from "@/lib/story";
import { formatGrams } from "@/lib/units";
import { RevealAnchor, Scene, useBeat } from "./Scene";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-10-15T16:10:00+05:30" → "15 Oct 16:10" (IST as stored; no timezone maths in the browser). */
const shortDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(11, 16)}`;

const TYPE_LABEL: Record<string, string> = {
  ISSUE: "Issue",
  RETURN: "Return",
  SCRAP_RETURN: "Scrap return",
  DUST_CREDIT: "Dust credit",
  DISPUTE_OPEN: "Dispute opened",
  ADJUSTMENT: "Rework allowance",
  DISPUTE_RESOLVE: "Dispute resolved",
  SETTLEMENT: "Settlement",
};

/** The passport figures, as raw numbers. No score and no approve/decline wording (R-06). */
export function PassportFigures({ s }: { s: PassportSummary }) {
  const used = Math.round(s.allowance_used_bps / 100);
  return (
    <div className="grid gap-3.5 sm:grid-cols-2" data-testid="passport-figures">
      <VelvetCard variant="raised" padding="sm">
        <p className="eyebrow">Gold handled, 180 days</p>
        <div className="mt-2">
          <Gram mg={s.grams_handled_mg} size="lg" />
        </div>
        <p className="mt-1.5 font-mono text-xs text-[var(--ink-3)]">{s.orders} orders · {formatGrams(s.grams_handled_fine_mg)} fine</p>
      </VelvetCard>
      <VelvetCard variant="raised" padding="sm">
        <p className="eyebrow">Returned on time</p>
        <p className="t-metric mt-2 text-[1.75rem] font-bold text-[var(--fg)]">{s.on_time} of {s.returned}</p>
        <p className="mt-1.5 font-mono text-xs text-[var(--paccha-text)]">{s.on_time_pct_str}</p>
      </VelvetCard>
      <VelvetCard variant="raised" padding="sm">
        <p className="eyebrow">Wastage against agreed norms</p>
        <p className="t-metric mt-2 text-[1.75rem] font-bold text-[var(--fg)]">{s.allowance_used_pct_str}</p>
        <Meter value={used} aria-label={`${s.allowance_used_pct_str} of the agreed wastage used`} color="success" size="sm" className="mt-2.5">
          <Meter.Track>
            <Meter.Fill />
          </Meter.Track>
        </Meter>
        <p className="mt-2 text-xs text-[var(--ink-3)]">
          {formatGrams(s.actual_wastage_mg - s.approved_adjustment_mg)} of {formatGrams(s.allowed_wastage_mg)} agreed ·{" "}
          {formatGrams(s.approved_adjustment_mg)} agreed rework not counted
        </p>
      </VelvetCard>
      <VelvetCard variant="raised" padding="sm">
        <p className="eyebrow">Disputes</p>
        <p className="t-metric mt-2 text-[1.75rem] font-bold text-[var(--fg)]">{s.disputes_resolved} of {s.disputes_opened} resolved</p>
        <p className="mt-1.5 text-xs text-[var(--ink-3)]">
          in {s.dispute_resolution_minutes} min · {s.jewellers_on_tola} of {s.jewellers_total_declared} jewellers on Tola
        </p>
      </VelvetCard>
    </div>
  );
}

/** S10 on the console: what Rafiq is sharing, and with whom. The action happens on his phone. */
export function PassportScene() {
  const { state } = useBeat();
  const p = state?.passport;
  return (
    <Scene
      eyebrow="Sun 18 Oct · Work Passport · Rafiq's own record"
      title="A credit file the karigar owns"
      aside={
        p ? (
          <StatusPill tone="sealed">
            <CircleCheckFill width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
            Shared with {p.recipient} · 7 days
          </StatusPill>
        ) : (
          <StatusPill tone="neutral">Rafiq decides who sees it</StatusPill>
        )
      }
      testId="scene-passport"
    >
      <p className="mb-5 max-w-2xl text-sm text-[var(--fg-2)]">
        Computed from Rafiq&apos;s signed chain: every issue, return and dispute from the last 180 days. No score, just the
        record. He shares it from his phone, picks who sees it and for how long, and can take it back.
      </p>
      {state && <PassportFigures s={p?.summary ?? state.passport_preview} />}
    </Scene>
  );
}

function detectIndicScriptLang(text: string, fallbackId?: string): "bn" | "kn" | "hi" {
  if (/[\u0C80-\u0CFF]/.test(text) || fallbackId === "p-manju") return "kn";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  return "bn";
}

function toPassportSummary(s: PassportShareData["summary"]): PassportSummary {
  const usedBps = s.allowance_used_bps ?? 0;
  return {
    window: s.window,
    orders: s.orders,
    grams_handled_mg: s.grams_handled_mg,
    grams_handled_fine_mg: s.grams_handled_fine_mg,
    returned: s.returned,
    on_time: s.on_time,
    on_time_pct_str: s.on_time_pct_str ?? "100.0%",
    allowed_wastage_mg: s.allowed_wastage_mg,
    actual_wastage_mg: s.actual_wastage_mg,
    approved_adjustment_mg: s.approved_adjustment_mg,
    net_variance_mg: s.net_variance_mg,
    allowance_used_bps: usedBps,
    allowance_used_pct_str: s.allowance_used_pct_str ?? `${(usedBps / 100).toFixed(1)}%`,
    disputes_opened: s.disputes_opened,
    disputes_resolved: s.disputes_resolved,
    dispute_resolution_minutes: s.dispute_resolution_minutes,
    jewellers_on_tola: s.jewellers_on_tola,
    jewellers_total_declared: s.jewellers_total_declared,
  };
}

/** S11: Meera's mocked lender view, opened from a karigar's link. Signed by Tola's server key; she can verify it. */
export function LenderScene({
  standalone = false,
  dynamicPassport = null,
}: {
  standalone?: boolean;
  dynamicPassport?: PassportShareData | null;
}) {
  const { state, cue, perform, pending } = useBeat(standalone);
  const storyPassport = state?.passport;
  const activeToken = dynamicPassport?.token ?? storyPassport?.token ?? null;
  const activeSummary = dynamicPassport ? toPassportSummary(dynamicPassport.summary) : storyPassport?.summary ?? null;
  const recipientOrg =
    dynamicPassport?.recipient.org ??
    storyPassport?.recipient_org ??
    "Sahyadri Co-operative Credit Society (fictional)";
  const karigarName = dynamicPassport?.karigar.name ?? "Rafiq Sheikh";
  const karigarNative = dynamicPassport?.karigar.native_name ?? "রফিক শেখ";
  const nativeLang = detectIndicScriptLang(karigarNative, dynamicPassport?.karigar.id);
  const expiryLabel = dynamicPassport
    ? dynamicPassport.expires_at.slice(0, 10)
    : "25 Oct";

  const [verified, setVerified] = useState<boolean | null>(null);

  const verify = async () => {
    if (!activeToken) return;
    if (dynamicPassport) {
      const ok = verifyEventSignature(
        dynamicPassport.verification.server_pubkey_hex,
        dynamicPassport.verification.summary_hash,
        dynamicPassport.verification.server_sig_hex,
      );
      setVerified(ok);
      return;
    }
    const r = await storyApi.passport(activeToken);
    const ok = verifyEventSignature(r.verification.server_pubkey_hex, r.verification.summary_hash, r.verification.server_sig_hex);
    setVerified(ok);
    if (ok && !standalone) await perform("S11");
  };

  return (
    <Scene
      eyebrow={`Consented craft pull · ${dynamicPassport?.recipient.name ?? "Meera Rao"}, credit officer`}
      title="What the lender sees"
      aside={<SimChip testId="lender-mocked">Mocked lender view</SimChip>}
      testId="scene-lender"
    >
      {!activeToken || !activeSummary ? (
        <VelvetCard variant="raised" padding="md" className="border-dashed text-sm text-[var(--ink-3)]">
          Rafiq has not shared his passport yet.
        </VelvetCard>
      ) : (
        <BrowserFrame url={`verify.sahyadri-credit.demo/passport/${activeToken}`}>
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--hairline)] bg-[var(--card-2)] px-4 py-2.5 text-sm text-[var(--fg-2)]">
              <span>Mocked lender view. Tola does not score or lend (CICRA 2005 safe).</span>
              <StatusPill tone="sealed">TIER-A · DUAL-SIGNED PROVENANCE</StatusPill>
            </div>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{recipientOrg}</p>
                <p className="mt-1.5 text-xl font-bold text-[var(--fg)]" data-testid="lender-karigar-identity">
                  {karigarName}{" "}
                  <span lang={nativeLang} className="font-normal text-[var(--ink-3)]">
                    · {karigarNative}
                  </span>
                </p>
                <p className="mt-0.5 text-sm text-[var(--ink-3)]">
                  Shared by the karigar · window {activeSummary.window.replace("/", " to ")} · expires {expiryLabel}
                  {dynamicPassport?.karigar.craft ? ` · craft: ${dynamicPassport.karigar.craft}` : ""}
                </p>
              </div>
              {verified === null ? (
                <NeoButton
                  variant="paccha"
                  size="md"
                  onClick={() => void verify()}
                  disabled={pending}
                  className={cue("S11") ? "cue" : undefined}
                  data-testid="verify-passport"
                  iconLeft={<ShieldCheck width={15} height={15} />}
                >
                  Verify signature
                </NeoButton>
              ) : verified ? (
                <StatusPill tone="sealed" multiline data-testid="passport-verified" className="rounded-[10px] text-left leading-snug">
                  <CircleCheckFill width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                  Signature valid · checked in this browser
                </StatusPill>
              ) : (
                <StatusPill tone="danger">
                  <CircleXmarkFill width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                  Signature does not match
                </StatusPill>
              )}
            </div>
            <Separator className="my-5" />
            <PassportFigures s={activeSummary} />
            <p className="mt-4 text-xs text-[var(--ink-3)]">
              Raw Tier-A figures from a stamped-balance, Ed25519 dual-signed ledger, signed with Tola&apos;s server key. Zero credit score computed.
            </p>
          </div>
        </BrowserFrame>
      )}
    </Scene>
  );
}

/** S12: the GST job-work draft for the CA (F-09). Draft only, never filed. */
export function GstScene({ standalone = false }: { standalone?: boolean }) {
  const { state, cue, perform, pending } = useBeat(standalone);
  const [open, setOpen] = useState(false);
  const id = state?.settlement?.id;
  return (
    <Scene
      eyebrow="Sun 18 Oct · For the CA"
      title="GST job-work draft"
      aside={<SimChip>Draft, not filed</SimChip>}
      testId="scene-gst"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-sm leading-relaxed text-[var(--fg-2)]">
          Page 1: the Rule 55 delivery challan for the 40.000 g issue and the 38.620 g return. Page 2: Rafiq&apos;s labour
          invoice, taxable ₹4,800 and GST 5% ₹240. Both carry the watermark “DRAFT, for your CA. Not filed.” HSN and SAC
          codes are marked for the CA to confirm.
        </p>
        {id && !open && (
          <NeoButton
            variant="white"
            size="md"
            disabled={pending}
            onClick={() => {
              setOpen(true);
              if (!standalone) void perform("S12");
            }}
            className={cue("S12") ? "cue" : undefined}
            data-testid="open-gst"
            iconLeft={<FileText width={15} height={15} />}
          >
            Open the draft
          </NeoButton>
        )}
        {id && open && (
          <NeoButton
            variant="white"
            size="sm"
            onClick={() => window.open(storyApi.gstPdfUrl(id), "_blank", "noopener")}
            iconLeft={<ArrowUpRightFromSquare width={14} height={14} />}
          >
            Open in a new tab
          </NeoButton>
        )}
      </div>
      {id && open && (
        <div className="mt-5 overflow-clip rounded-[20px] border-2 border-[var(--pop-border)] bg-[var(--card-2)] p-1">
          <iframe
            title="GST job-work draft PDF"
            src={storyApi.gstPdfUrl(id)}
            className="h-[58dvh] w-full rounded-[16px] bg-[var(--card-2)]"
            data-testid="gst-pdf"
          />
        </div>
      )}
    </Scene>
  );
}

type ChainResult = { valid: boolean; serverChecked: number; sigs: number; brokenAt: string | null };

/** S13: verify Rafiq's chain on the server (SHA-256 recomputed) and in the browser (Ed25519), then tamper in a sandbox. */
export function LedgerScene({ standalone = false }: { standalone?: boolean }) {
  const { state, cue, perform, pending } = useBeat(standalone);
  const [result, setResult] = useState<ChainResult | null>(null);
  const [tampered, setTampered] = useState(false);
  const events = state?.events ?? [];

  const run = async (tamper: boolean) => {
    const r = await storyApi.ledger(tamper ? "R6" : undefined);
    const client = verifyLedgerChain(
      r.events.map((e) => ({ ...e, karigar_id: e.karigar_id })),
    );
    const sigs = r.events.reduce((n, e) => n + (e.jeweller_sig ? 1 : 0) + (e.karigar_sig ? 1 : 0), 0);
    setTampered(tamper);
    setResult({
      valid: r.chain.valid && client.valid,
      serverChecked: r.chain.checked,
      sigs,
      brokenAt: r.chain.broken_at ?? client.brokenAtId,
    });
    if (!tamper && !standalone) await perform("S13");
  };

  return (
    <Scene
      eyebrow="Rafiq's chain with Shetty Jewellers"
      title="Every line, signed twice, chained"
      aside={
        result ? (
          result.valid ? (
            <StatusPill tone="sealed" multiline data-testid="chain-valid" className="rounded-[10px] text-left leading-snug">
              <LinkIcon width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
              Chain valid · {events.length} lines this week · {result.serverChecked} in all
            </StatusPill>
          ) : (
            <StatusPill tone="danger" data-testid="chain-broken">
              <LinkSlash width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
              Broken at {result.brokenAt}
            </StatusPill>
          )
        ) : null
      }
      testId="scene-ledger"
    >
      <ListGroup className="bg-[var(--card-2)]">
        <ol className="divide-y divide-[var(--hairline)]" data-testid="chain-list">
          {events.map((e, i) => {
            const broken = result && !result.valid && tampered && e.id === result.brokenAt;
            const after = result && !result.valid && tampered && events.findIndex((x) => x.id === result.brokenAt) < i;
            return (
              <li
                key={e.id}
                className={`grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 ${
                  broken
                    ? "bg-[var(--chain-broken-bg)] ring-1 ring-inset ring-[var(--danger)]/50"
                    : after
                      ? "bg-[var(--card)] opacity-80"
                      : ""
                }`}
              >
                <span className="num font-mono text-sm font-bold text-[var(--tola-gold-ink)]">{e.id}</span>
                <span className="min-w-0">
                  <span className="text-sm font-semibold text-[var(--fg)]">{TYPE_LABEL[e.type] ?? e.type}</span>
                  <span className="ml-2 text-xs text-[var(--ink-3)]">
                    {e.order ?? ""} · {shortDate(e.timestamp)}
                  </span>
                  {broken && (
                    <span className="mt-0.5 block text-xs font-semibold text-[var(--danger-text)]">
                      tampered in sandbox (signed: 38.120 g → altered: 38.220 g)
                    </span>
                  )}
                  {after && <span className="mt-0.5 block text-xs font-medium text-[var(--ink-3)]">downstream link untrusted</span>}
                </span>
                <span className="flex items-center gap-3">
                  {e.weight_mg !== null && <Gram mg={broken ? e.weight_mg + 100 : e.weight_mg} size="sm" />}
                  <Ticks count={(Number(e.jeweller_signed) + Number(e.karigar_signed)) as 0 | 1 | 2} showLabel={false} size={14} />
                  <span className="hidden lg:inline">
                    <HashChip hash={e.hash} />
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </ListGroup>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <NeoButton
          variant="paccha"
          size="md"
          onClick={() => void run(false)}
          disabled={pending}
          className={cue("S13") ? "cue" : undefined}
          data-testid="verify-chain"
          iconLeft={<ShieldCheck width={15} height={15} />}
        >
          Verify the chain
        </NeoButton>
        <NeoButton
          variant="danger"
          size="md"
          onClick={() => void run(true)}
          disabled={!result}
          data-testid="tamper"
        >
          Tamper: change one byte of R6
        </NeoButton>
        <SimChip>Sandbox copy, the real ledger is untouched</SimChip>
      </div>
      {result && (
        <p className="mt-3 text-xs text-[var(--fg-2)]" data-testid="chain-detail">
          Server recomputed SHA-256 over {result.serverChecked} total events (including seeded history; {events.length} visible this week). This browser checked {result.sigs} Ed25519 signatures across the full chain.
          {!result.valid && " The changed event no longer matches its hash, so everything after it is untrusted."}
        </p>
      )}
      <RevealAnchor when={result ? `${result.valid}-${tampered}` : "none"} />
    </Scene>
  );
}
