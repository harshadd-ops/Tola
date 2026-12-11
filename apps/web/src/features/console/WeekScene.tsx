"use client";

import { useRef, useState } from "react";
import { Meter, Table } from "@heroui/react";
import { CircleCheckFill, Clock, Flag, Microphone, Play, ShieldCheck, TriangleExclamationFill } from "@gravity-ui/icons";
import { m } from "motion/react";
import { AdkForensicInspector, type AdkMediateResponse } from "@/components/tola/AdkForensicInspector";
import { AgentNote } from "@/components/tola/AgentNote";
import { Gram } from "@/components/tola/Gram";
import { MassBalanceWaterfall } from "@/components/tola/MassBalanceWaterfall";
import { Ticks } from "@/components/tola/Ticks";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { spring } from "@/lib/springs";
import type { ReconcileRowData } from "@/lib/story";
import { formatGrams } from "@/lib/units";
import { useStageLocal } from "@/stores/stage";
import { getPhoneLangOption, useStoryStore } from "@/stores/story";
import { S06_VOICE_NOTE } from "@/features/story/steps";
import { RevealAnchor, Scene, useBeat } from "./Scene";

const KARIGAR: Record<string, string> = {
  "p-rafiq": "Rafiq Sheikh",
  "p-manju": "Manjunath Achar",
  "p-subrata": "Subrata Pal",
};

const pct = (bp: number) => `${Math.floor(bp / 100)}.${String(bp % 100).padStart(2, "0")}%`;

function VarianceRow({ row, disputed, resolved }: { row: ReconcileRowData; disputed: boolean; resolved: boolean }) {
  const used = Math.round((row.loss_mg * 100) / row.allowed_mg);
  return (
    <div className="flex flex-col gap-1.5">
      <Meter
        value={Math.min(used, 100)}
        aria-label={`Wastage used for ${row.order}`}
        aria-valuetext={`${used}% of agreed wastage (${formatGrams(row.loss_mg)} of ${formatGrams(row.allowed_mg)})`}
        color={row.flag ? "danger" : "success"}
        size="sm"
      >
        <Meter.Track>
          <Meter.Fill />
        </Meter.Track>
      </Meter>
      <span className="num font-mono text-[11px] text-[var(--ink-3)]">
        {formatGrams(row.loss_mg)} of {formatGrams(row.allowed_mg)} ({used}%)
        {resolved ? " · resolved" : disputed ? " · disputed" : ""}
      </span>
    </div>
  );
}

/** Saturday: S05 run the week (F-05), S06 Rafiq disputes (F-06), S07 resolve with two signatures. */
export function WeekScene() {
  const { state, cue, perform, pending } = useBeat();
  const local = useStageLocal();
  const phoneLang = useStoryStore((s) => s.phoneLang);
  const phoneLangMeta = getPhoneLangOption(phoneLang);
  const [adkTrace, setAdkTrace] = useState<AdkMediateResponse | null>(null);
  const [adkError, setAdkError] = useState<string | null>(null);
  const [adkBusy, setAdkBusy] = useState(false);
  const [scrubAllowanceMg, setScrubAllowanceMg] = useState<number>(0);
  const adkLock = useRef(false);
  const proposeLock = useRef(false);
  const run = state?.reconcile;
  const dispute = state?.dispute;
  const resolved = dispute?.status === "RESOLVED";
  const flaggedRow = run?.rows.find((row) => row.flag) ?? run?.rows[0] ?? null;
  const flaggedFineness =
    flaggedRow ? (state?.orders.find((o) => o.code === flaggedRow.order)?.fineness ?? 916) : 916;
  const effectiveAllowanceMg = resolved ? (dispute?.allowance_mg ?? scrubAllowanceMg) : scrubAllowanceMg;

  const runAdkMediation = async () => {
    if (adkLock.current) return;
    adkLock.current = true;
    setAdkBusy(true);
    setAdkError(null);
    try {
      const res = await fetch("/v1/agents/dispute-mediate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: "order-14",
          karigar_id: "p-rafiq",
          claim_text: "Solder joint cracked during sizing, required rework",
        }),
      });
      if (!res.ok) {
        setAdkError(`ADK mediation failed (HTTP ${res.status})`);
        return;
      }
      const next = (await res.json()) as AdkMediateResponse;
      setAdkTrace(next);
      if (typeof next.proposal?.recommended_allowance_mg === "number") {
        setScrubAllowanceMg(next.proposal.recommended_allowance_mg);
      }
    } catch (err) {
      setAdkError(err instanceof Error ? err.message : "Failed to reach Google ADK mediator");
    } finally {
      adkLock.current = false;
      setAdkBusy(false);
    }
  };

  const sendProposal = (proposalNote: string) => {
    if (proposeLock.current || local.proposalSent) return;
    proposeLock.current = true;
    local.set({ proposalSent: true, proposalNote });
    queueMicrotask(() => {
      proposeLock.current = false;
    });
  };

  const normalRowsCount = run ? run.rows.filter((r) => !r.flag).length : 0;
  const flaggedRowsCount = run ? run.rows.filter((r) => r.flag).length : 0;

  return (
    <Scene
      eyebrow="Sat 17 Oct · Weekly hisab check · Week 42"
      title="99% auto-clear. 1% caught calmly."
      aside={
        !run ? (
          <NeoButton
            variant="gold"
            size="md"
            onClick={() => void perform("S05")}
            disabled={pending}
            className={cue("S05") ? "cue" : undefined}
            data-testid="run-week"
            iconLeft={<Play width={14} height={14} />}
          >
            Run the week
          </NeoButton>
        ) : (
          <StatusPill tone={resolved ? "sealed" : "danger"}>
            {resolved ? (
              <CircleCheckFill width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
            ) : (
              <TriangleExclamationFill width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
            )}
            {resolved ? "All 3 orders settled cleanly" : `${normalRowsCount} auto-cleared · ${flaggedRowsCount} rework check`}
          </StatusPill>
        )
      }
      testId="scene-week"
    >
      {!run ? (
        <VelvetCard variant="raised" padding="lg" className="border-dashed text-sm text-[var(--fg-2)]">
          Three orders came back this week: #12 (Manjunath), #13 (Subrata) and #14 (Rafiq). Deterministic integer-milligram code checks every order against its agreed wastage norm — normal orders auto-clear in one tap, and only rare exceptions need a quick check.
        </VelvetCard>
      ) : (
        <div className="flex flex-col gap-5">
          {/* 99% Normal Days vs 1% Exception Clarity Strip */}
          <div className="grid gap-3 sm:grid-cols-2" data-testid="week-99-1-summary">
            <VelvetCard variant="raised" padding="sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold tracking-[0.04em] text-[var(--paccha-text)] uppercase">
                  NORMAL 99% FLOW · AUTO-CLEARED
                </p>
                <StatusPill tone="sealed">{normalRowsCount} OF {run.rows.length} OK</StatusPill>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-2)]">
                Orders #12 &amp; #13 finished inside agreed wastage norms — zero review needed, ready for 1-click weekly payout.
              </p>
            </VelvetCard>
            <VelvetCard
              variant="default"
              padding="sm"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold tracking-[0.04em] text-[var(--tola-gold-ink)] uppercase">
                  RARE 1% EXCEPTION · CALM CHECK
                </p>
                <StatusPill tone={resolved ? "sealed" : "gold"}>
                  {resolved ? "AGREED IN 15s" : "ORDER #14"}
                </StatusPill>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-2)]">
                {resolved
                  ? "Both agreed on 0.130 g rework credit — 0.250 g carried cleanly to Rafiq's running gold balance."
                  : "Caught the same week instead of month end. Shared neutrally with Rafiq's phone for a quick rework split."}
              </p>
            </VelvetCard>
          </div>

          <VelvetCard variant="raised" padding="none" className="overflow-clip">
            <Table>
              <Table.ScrollContainer>
                <Table.Content aria-label="Week 42 reconciliation" data-testid="variance-table">
                  <Table.Header>
                    <Table.Column isRowHeader>Order</Table.Column>
                    <Table.Column>Issued</Table.Column>
                    <Table.Column>Returned</Table.Column>
                    <Table.Column>Wastage vs norm</Table.Column>
                    <Table.Column>Over norm</Table.Column>
                  </Table.Header>
                  <Table.Body>
                    {run.rows.map((row) => (
                      <Table.Row key={row.order} id={row.order}>
                        <Table.Cell>
                          <p className="font-semibold text-[var(--fg)]">{row.order}</p>
                          <p className="text-xs text-[var(--ink-3)]">
                            {KARIGAR[row.karigar_id] ?? row.karigar_id} · norm {pct(row.norm_bp)}
                          </p>
                        </Table.Cell>
                        <Table.Cell>
                          <Gram mg={row.issued_mg} size="sm" />
                        </Table.Cell>
                        <Table.Cell>
                          <Gram mg={row.returned_mg} size="sm" />
                        </Table.Cell>
                        <Table.Cell className="min-w-[180px]">
                          <VarianceRow row={row} disputed={row.flag && !!dispute} resolved={row.flag && resolved} />
                        </Table.Cell>
                        <Table.Cell>
                          {row.flag ? (
                            <m.span
                              initial={{ scale: 0.85, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={spring.default}
                              className="inline-flex flex-col"
                            >
                              <span className="inline-flex items-center gap-1 text-[var(--variance-flag)]">
                                <TriangleExclamationFill width={14} height={14} aria-hidden="true" />
                                <Gram mg={row.variance_mg} signed size="sm" tone="flag" strike={resolved} />
                              </span>
                              <span className="num font-mono text-[11px] text-[var(--ink-3)]">
                                {resolved && dispute?.resolved_mg != null
                                  ? `${formatGrams(dispute.resolved_mg)} carried after ${formatGrams(dispute.allowance_mg ?? 0)} rework`
                                  : `≈ ₹${row.variance_inr.toLocaleString("en-IN")} at today's rate`}
                              </span>
                            </m.span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[var(--paccha-text)]">
                              <CircleCheckFill width={14} height={14} aria-hidden="true" />
                              <span className="text-xs font-semibold">Within norm</span>
                            </span>
                          )}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>
          </VelvetCard>

          <AgentNote agent="Reconcile" source={run.cached ? "cached" : "live"}>
            {run.explanation}
          </AgentNote>

          {flaggedRow && (
            <MassBalanceWaterfall
              orderCode={flaggedRow.order}
              karigarName={KARIGAR[flaggedRow.karigar_id] ?? flaggedRow.karigar_id}
              issuedMg={flaggedRow.issued_mg}
              pieceMg={flaggedRow.piece_mg}
              scrapMg={flaggedRow.scrap_mg}
              dustMg={flaggedRow.dust_mg}
              allowedMg={flaggedRow.allowed_mg}
              varianceMg={flaggedRow.variance_mg}
              fineness={flaggedFineness}
              allowanceMg={effectiveAllowanceMg}
              recommendedAllowanceMg={adkTrace?.proposal.recommended_allowance_mg ?? null}
              readOnly={resolved}
              onAllowanceChange={(next) => setScrubAllowanceMg(next.allowanceMg)}
              testId="week-mass-balance-waterfall"
            />
          )}

          {renderDispute()}
          <RevealAnchor when={`${!!dispute}-${local.proposalSent}-${resolved}`} />
        </div>
      )}
    </Scene>
  );

  function renderDispute() {
    if (!dispute) {
      return (
        <VelvetCard variant="raised" padding="md" className="flex items-center gap-3 border-dashed text-sm text-[var(--fg-2)]">
          <Flag width={16} height={16} className="shrink-0 text-[var(--variance-flag)]" aria-hidden="true" />
          A calm {phoneLangMeta.englishName} summary has gone to Rafiq&apos;s phone (Right). He can tap the mic to share his rework context.
        </VelvetCard>
      );
    }
    const voice = dispute.messages.find((msg) => msg.kind === "voice");
    const proposed = resolved || local.proposalSent;
    return (
      <VelvetCard variant="raised" padding="md" data-testid="dispute-thread">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow flex items-center gap-2">
            <Flag width={13} height={13} aria-hidden="true" /> Rework check &amp; shared adjustment · Order #14
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {!resolved && (
              <NeoButton
                size="sm"
                variant="ghost"
                disabled={adkBusy}
                onClick={() => void runAdkMediation()}
                data-testid="run-adk-mediator"
                iconLeft={<ShieldCheck width={14} height={14} />}
              >
                <span className="inline-grid">
                  <span className={adkBusy ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={adkBusy}>
                    Ask Google ADK Mediator
                  </span>
                  <span className={adkBusy ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!adkBusy}>
                    Investigating…
                  </span>
                </span>
              </NeoButton>
            )}
            <StatusPill tone={resolved ? "sealed" : "danger"}>
              {resolved ? "Resolved · stays on record" : "Open"}
            </StatusPill>
          </div>
        </div>

        {voice && (
          <div className="mt-4 rounded-[18px] border border-[var(--hairline)] bg-[var(--card)] p-4">
            <p className="flex items-center gap-2 font-mono text-xs font-medium text-[var(--ink-3)]">
              <Microphone width={12} height={12} aria-hidden="true" /> Rafiq · Sat 18:20 · voice, {phoneLangMeta.englishName}
            </p>
            <p lang={phoneLang} className="mt-2 leading-relaxed text-[var(--fg)]">
              {S06_VOICE_NOTE[phoneLang]}
            </p>
            {phoneLang !== "en" && (
              <p className="mt-1.5 text-sm text-[var(--ink-3)]">{voice.text}</p>
            )}
          </div>
        )}

        {(adkTrace || adkError) && (
          <AdkForensicInspector
            trace={adkTrace}
            error={adkError}
            orderId="order-14"
            karigarId="p-rafiq"
            claimText="Solder joint cracked during sizing, required rework"
            onTraceChange={(next) => {
              setAdkTrace(next);
              if (typeof next.proposal?.recommended_allowance_mg === "number") {
                setScrubAllowanceMg(next.proposal.recommended_allowance_mg);
              }
            }}
            testId="adk-trace-box"
            className="mt-3"
          />
        )}

        {!proposed ? (
          <div className="mt-5">
            <p className="mb-3 text-sm text-[var(--fg-2)]">Suresh replies with a proposal. Rafiq hears it read back before he agrees.</p>
            <div className="flex flex-wrap gap-3">
              <NeoButton
                variant="gold"
                size="md"
                onClick={() => sendProposal("Accept 0.130 g as rework wastage")}
                className={cue("S07") ? "cue" : undefined}
                data-testid="propose-130"
              >
                <span className="inline-grid">
                  <span className="col-start-1 row-start-1">Accept 0.130 g as rework</span>
                </span>
              </NeoButton>
              {scrubAllowanceMg > 0 && scrubAllowanceMg !== 130 && scrubAllowanceMg !== dispute.disputed_mg && (
                <NeoButton
                  variant="paccha"
                  size="md"
                  onClick={() => sendProposal(`Accept ${formatGrams(scrubAllowanceMg)} as rework wastage`)}
                  data-testid="propose-scrubbed"
                >
                  Propose {formatGrams(scrubAllowanceMg)} rework
                </NeoButton>
              )}
              <NeoButton
                variant="ghost"
                size="sm"
                onClick={() => sendProposal("Full 0.380 g rework proposal noted (demo continues with 0.130 g)")}
              >
                <span className="inline-grid">
                  <span className="col-start-1 row-start-1">Accept all 0.380 g</span>
                </span>
              </NeoButton>
              <NeoButton
                variant="ghost"
                size="sm"
                onClick={() => sendProposal("Requested nyara dust / scrap re-check before signing")}
              >
                <span className="inline-grid">
                  <span className="col-start-1 row-start-1">Ask for the scrap again</span>
                </span>
              </NeoButton>
            </div>
          </div>
        ) : !resolved ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-[var(--fg-2)]" data-testid="proposal-waiting">
            <Clock width={14} height={14} className="shrink-0 text-[var(--tola-gold-ink)]" aria-hidden="true" />
            <span>
              Proposal sent: {local.proposalNote ?? "accept 0.130 g as rework wastage"}. Waiting for Rafiq&apos;s হ্যাঁ on his phone.
            </span>
          </div>
        ) : (
          <VelvetCard variant="default" padding="sm" className="mt-4" data-testid="dispute-resolution">
            <p className="font-mono text-xs font-medium text-[var(--ink-3)]">Suresh · Sat 19:05 · agreed by both</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[var(--ink-3)]">Disputed</p>
                <Gram mg={dispute.disputed_mg} signed tone="flag" strike />
              </div>
              <div>
                <p className="text-xs text-[var(--ink-3)]">Rework allowance</p>
                <Gram mg={dispute.allowance_mg ?? 0} />
              </div>
              <div data-testid="carried-shortfall">
                <p className="text-xs text-[var(--ink-3)]">Stays on Rafiq&apos;s account</p>
                <Gram mg={dispute.resolved_mg ?? 0} fine={916} />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3">
              <Ticks count={2} />
              <span className="text-xs text-[var(--ink-3)]">ADJUSTMENT R9 and DISPUTE_RESOLVE R10. The disputed line is kept, never overwritten.</span>
            </div>
          </VelvetCard>
        )}
      </VelvetCard>
    );
  }
}
