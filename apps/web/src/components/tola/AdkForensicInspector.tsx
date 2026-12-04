"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, CircleCheckFill, ShieldCheck, TriangleExclamationFill } from "@gravity-ui/icons";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { formatGrams, formatInr } from "@/lib/units";
import { cn } from "@/lib/utils";

export interface AdkToolCall {
  tool: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown>;
}

export interface AdkMediationProposal {
  status?: string;
  order_id?: string;
  recommended_allowance_mg: number;
  remaining_variance_mg?: number;
  remaining_fine_mg?: number;
  rationale_en: string;
  rationale_bn?: string;
}

export interface AdkMediateResponse {
  trace_id: string;
  agent: string;
  mode: string;
  hitl_required?: boolean;
  guardrail_status?: string;
  prompt_injection_blocked?: boolean;
  proposal: AdkMediationProposal;
  tool_calls: AdkToolCall[];
  latency_ms?: number;
  human_decision?: "pending" | "approved" | "rejected" | string;
}

export interface AiCostTelemetryResponse {
  ceiling_paise_per_karigar_month: number;
  optimized_projected_paise_per_karigar_month: number;
  uncached_stress_paise_per_karigar_month?: number;
  within_budget_gate?: boolean;
  fx_rate_inr_per_usd?: string;
  breakdown_paise?: Record<string, number>;
  recorded_traces_count?: number;
}

export interface ComplianceAlert {
  code: string;
  severity: string;
  detail: string;
}

export interface ComplianceScanResponse {
  trace_id?: string;
  agent?: string;
  shop_id: string;
  open_rule55_challans: number;
  trade_scales_registered: number;
  alerts: ComplianceAlert[];
  latency_ms?: number;
}

const CANONICAL_LOOP_STEPS = [
  "get_order_ledger_trace",
  "get_karigar_baseline",
  "check_nyara_dust_pool",
  "simulate_rework_adjustment",
  "propose_mediation_option",
] as const;

const STEP_LABELS: Record<string, string> = {
  get_order_ledger_trace: "Order ledger trace",
  get_karigar_baseline: "Karigar MAD baseline",
  check_nyara_dust_pool: "Nyara dust pool",
  simulate_rework_adjustment: "Simulate rework (mg)",
  propose_mediation_option: "Propose HITL mediation",
};

export interface AdkForensicInspectorProps {
  trace?: AdkMediateResponse | null;
  orderId?: string;
  karigarId?: string;
  claimText?: string;
  shopId?: string;
  busy?: boolean;
  error?: string | null;
  defaultExpanded?: boolean;
  showTriggerButton?: boolean;
  onTraceChange?: (next: AdkMediateResponse) => void;
  onHumanDecision?: (traceId: string, decision: "approved" | "rejected") => void;
  testId?: string;
  className?: string;
}

async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown; message?: unknown };
    if (typeof body?.detail === "string" && body.detail.trim()) return body.detail;
    if (typeof body?.message === "string" && body.message.trim()) return body.message;
  } catch {
    // ignore parse failure
  }
  return `${fallback} (HTTP ${res.status})`;
}

/**
 * Obsidian / NeoPOP Live Google ADK Forensic LoopAgent Inspector.
 * Surfaces tool-call JSON diffs, Zero-Unsanctioned-Digit & 6-Lang Neutrality guardrails,
 * monthly AI unit economics (`₹16.48 / ₹38.00`), Rule 55 / MSMED compliance scan, and HITL confirm/reject.
 */
export function AdkForensicInspector({
  trace = null,
  orderId = "order-14",
  karigarId = "p-rafiq",
  claimText = "Solder joint cracked during sizing, required rework",
  shopId = "shop-shetty",
  busy: externalBusy = false,
  error: externalError = null,
  defaultExpanded = true,
  showTriggerButton = false,
  onTraceChange,
  onHumanDecision,
  testId = "adk-forensic-inspector",
  className,
}: AdkForensicInspectorProps) {
  const [localTrace, setLocalTrace] = useState<AdkMediateResponse | null>(trace);
  const [drawerOpen, setDrawerOpen] = useState(defaultExpanded);
  const [expandedTools, setExpandedTools] = useState<Record<number, boolean>>({});
  const [mediating, setMediating] = useState(false);
  const [mediateError, setMediateError] = useState<string | null>(null);

  const [costTelemetry, setCostTelemetry] = useState<AiCostTelemetryResponse | null>(null);
  const [costLoading, setCostLoading] = useState(true);
  const [costError, setCostError] = useState<string | null>(null);

  const [compliance, setCompliance] = useState<ComplianceScanResponse | null>(null);
  const [complianceLoading, setComplianceLoading] = useState(true);
  const [complianceError, setComplianceError] = useState<string | null>(null);

  const [confirmBusy, setConfirmBusy] = useState<"approved" | "rejected" | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [decisionByTrace, setDecisionByTrace] = useState<Record<string, "approved" | "rejected">>({});

  useEffect(() => {
    if (trace) {
      setLocalTrace(trace);
      setMediateError(null);
      setConfirmError(null);
      if (trace.human_decision === "approved" || trace.human_decision === "rejected") {
        const decision = trace.human_decision;
        setDecisionByTrace((prev) => ({ ...prev, [trace.trace_id]: decision }));
      }
    }
  }, [trace]);

  const activeTrace = trace ?? localTrace;

  const loadCostTelemetry = useCallback(async (signal?: AbortSignal) => {
    setCostLoading(true);
    setCostError(null);
    try {
      const res = await fetch("/v1/ai/cost-telemetry", { signal, cache: "no-store" });
      if (!res.ok) {
        setCostError(await readApiError(res, "AI cost telemetry unavailable"));
        return;
      }
      const data = (await res.json()) as AiCostTelemetryResponse;
      setCostTelemetry(data);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setCostError(err instanceof Error ? err.message : "Failed to fetch AI cost telemetry");
    } finally {
      setCostLoading(false);
    }
  }, []);

  const loadComplianceScan = useCallback(
    async (signal?: AbortSignal) => {
      setComplianceLoading(true);
      setComplianceError(null);
      try {
        const res = await fetch(`/v1/agents/compliance-scan?shop_id=${encodeURIComponent(shopId)}`, {
          signal,
          cache: "no-store",
        });
        if (!res.ok) {
          setComplianceError(await readApiError(res, "Compliance scan unavailable"));
          return;
        }
        const data = (await res.json()) as ComplianceScanResponse;
        setCompliance(data);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setComplianceError(err instanceof Error ? err.message : "Failed to run compliance scan");
      } finally {
        setComplianceLoading(false);
      }
    },
    [shopId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCostTelemetry(controller.signal);
    void loadComplianceScan(controller.signal);
    return () => controller.abort();
  }, [loadCostTelemetry, loadComplianceScan]);

  const triggerMediation = async () => {
    if (mediating || externalBusy) return;
    setMediating(true);
    setMediateError(null);
    setConfirmError(null);
    try {
      const res = await fetch("/v1/agents/dispute-mediate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          karigar_id: karigarId,
          claim_text: claimText,
        }),
      });
      if (!res.ok) {
        setMediateError(await readApiError(res, "ADK mediation failed"));
        return;
      }
      const next = (await res.json()) as AdkMediateResponse;
      setLocalTrace(next);
      setDrawerOpen(true);
      onTraceChange?.(next);
    } catch (err) {
      setMediateError(err instanceof Error ? err.message : "Unable to reach ADK mediator");
    } finally {
      setMediating(false);
    }
  };

  const submitHitlDecision = async (decision: "approved" | "rejected") => {
    if (!activeTrace || confirmBusy) return;
    setConfirmBusy(decision);
    setConfirmError(null);
    try {
      const res = await fetch(`/v1/agents/dispute-mediate/${encodeURIComponent(activeTrace.trace_id)}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) {
        setConfirmError(await readApiError(res, "Failed to persist HITL decision"));
        return;
      }
      const data = (await res.json()) as { trace_id: string; human_decision: string };
      const persisted = data.human_decision === "rejected" ? "rejected" : "approved";
      setDecisionByTrace((prev) => ({ ...prev, [activeTrace.trace_id]: persisted }));
      setLocalTrace((prev) => (prev ? { ...prev, human_decision: persisted } : prev));
      onHumanDecision?.(activeTrace.trace_id, persisted);
    } catch (err) {
      setConfirmError(err instanceof Error ? err.message : "Failed to persist HITL decision");
    } finally {
      setConfirmBusy(null);
    }
  };

  const toggleTool = (idx: number) => {
    setExpandedTools((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleAllTools = () => {
    const calls = activeTrace?.tool_calls ?? [];
    const anyCollapsed = calls.some((_, idx) => !expandedTools[idx]);
    const next: Record<number, boolean> = {};
    calls.forEach((_, idx) => {
      next[idx] = anyCollapsed;
    });
    setExpandedTools(next);
  };

  const isBusy = externalBusy || mediating;
  const displayError = externalError ?? mediateError;

  const toolCalls = activeTrace?.tool_calls ?? [];
  const allExpanded = toolCalls.length > 0 && toolCalls.every((_, idx) => Boolean(expandedTools[idx]));

  const guardrailOk =
    activeTrace !== null &&
    (activeTrace.guardrail_status === undefined || activeTrace.guardrail_status === "PASS") &&
    !activeTrace.prompt_injection_blocked;

  const persistedDecision = activeTrace
    ? decisionByTrace[activeTrace.trace_id] ??
      (activeTrace.human_decision === "approved" || activeTrace.human_decision === "rejected"
        ? activeTrace.human_decision
        : null)
    : null;

  const ceilingPaise = costTelemetry?.ceiling_paise_per_karigar_month ?? 3800;
  const optimizedPaise = costTelemetry?.optimized_projected_paise_per_karigar_month ?? 1648;
  const costPct = ceilingPaise > 0 ? Math.min(100, Math.round((optimizedPaise * 100) / ceilingPaise)) : 0;

  return (
    <VelvetCard
      variant="gold"
      padding="md"
      data-testid={testId}
      className={cn(
        "border-2 border-[var(--tola-gold-border)]/70 bg-[var(--card)] text-[var(--fg)]",
        className,
      )}
    >
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex size-7 shrink-0 items-center justify-center border-2 border-[var(--tola-gold-border)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]">
              <ShieldCheck width={14} height={14} aria-hidden="true" />
            </span>
            <p className="font-mono text-xs font-bold tracking-[0.06em] text-[var(--tola-gold-ink)] uppercase">
              {activeTrace ? activeTrace.agent : "TolaDisputeMediationLoop"}
            </p>
            {activeTrace && (
              <StatusPill tone="gold">
                <span className="font-mono">{activeTrace.mode}</span>
              </StatusPill>
            )}
            {activeTrace?.latency_ms !== undefined && (
              <span className="num font-mono text-[11px] text-[var(--ink-3)] tabular-nums">
                {activeTrace.latency_ms} ms
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-[11px] text-[var(--ink-3)] tabular-nums">
            {activeTrace
              ? `Trace ${activeTrace.trace_id} · ${toolCalls.length} LoopAgent tool calls · HITL gate active`
              : "Google ADK forensic drawer · deterministic ledger-core tools + HITL gate"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showTriggerButton && (
            <NeoButton
              size="sm"
              variant="gold"
              disabled={isBusy}
              onClick={() => void triggerMediation()}
              data-testid="adk-inspector-trigger"
            >
              {isBusy ? "Running LoopAgent…" : activeTrace ? "Re-run ADK Mediator" : "Run ADK Mediator"}
            </NeoButton>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-expanded={drawerOpen}
            data-testid="adk-drawer-toggle"
            className="inline-flex min-h-[44px] items-center gap-2 border-2 border-[var(--pop-border)] bg-[var(--card-2)] px-3.5 py-2 font-mono text-xs font-bold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)]"
          >
            <span>{drawerOpen ? "Collapse drawer" : "Inspect forensic trace"}</span>
            {drawerOpen ? (
              <ChevronUp width={14} height={14} aria-hidden="true" />
            ) : (
              <ChevronDown width={14} height={14} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Guardrail status pills */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusPill tone={guardrailOk || !activeTrace ? "sealed" : "danger"} data-testid="guardrail-zero-digit">
          <CircleCheckFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
          Zero-Unsanctioned-Digit · {activeTrace ? (guardrailOk ? "PASS" : activeTrace.guardrail_status ?? "BLOCKED") : "ARMED"}
        </StatusPill>
        <StatusPill tone={guardrailOk || !activeTrace ? "assay" : "danger"} data-testid="guardrail-neutrality">
          6-Lang Neutrality · {activeTrace ? (guardrailOk ? "PASS" : "FALLBACK") : "ARMED"}
        </StatusPill>
        {activeTrace?.prompt_injection_blocked && (
          <StatusPill tone="danger" data-testid="guardrail-injection-blocked">
            <TriangleExclamationFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
            Prompt injection blocked
          </StatusPill>
        )}
      </div>

      {displayError && (
        <div
          role="alert"
          data-testid="adk-mediate-error"
          className="mt-3 flex items-start justify-between gap-3 border-2 border-[var(--danger)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]"
        >
          <div className="flex items-start gap-2">
            <TriangleExclamationFill width={14} height={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{displayError}</span>
          </div>
          {showTriggerButton && (
            <button
              type="button"
              onClick={() => void triggerMediation()}
              className="min-h-[44px] shrink-0 border-2 border-[var(--danger)] px-3 font-mono text-[11px] font-bold"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {drawerOpen && (
        <div className="mt-4 flex flex-col gap-4 border-t border-[var(--hairline-strong)] pt-4" data-testid="adk-forensic-drawer">
          {/* Proposal rationale summary */}
          {activeTrace && (
            <div className="border-2 border-[var(--hairline-strong)] bg-[var(--card-2)] p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="eyebrow">ADK Mediation Proposal</span>
                <span className="num font-mono text-xs font-bold text-[var(--tola-gold-ink)] tabular-nums">
                  Recommended: {formatGrams(activeTrace.proposal.recommended_allowance_mg)}
                  {activeTrace.proposal.remaining_variance_mg !== undefined &&
                    ` · Remaining: ${formatGrams(activeTrace.proposal.remaining_variance_mg)}`}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">{activeTrace.proposal.rationale_en}</p>
              {activeTrace.proposal.rationale_bn && (
                <p lang="bn" className="mt-1.5 text-sm leading-relaxed text-[var(--fg-2)]">
                  {activeTrace.proposal.rationale_bn}
                </p>
              )}
            </div>
          )}

          {/* LoopAgent Tool-Call Timeline */}
          <div className="border-2 border-[var(--hairline-strong)] bg-[var(--pop-void)] p-3.5" data-testid="adk-tool-timeline">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow">LoopAgent Tool-Call Timeline</p>
              {toolCalls.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAllTools}
                  data-testid="adk-toggle-all-json"
                  className="min-h-[44px] border-2 border-[var(--pop-border)] bg-[var(--card-2)] px-3 font-mono text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--tola-gold-border)]"
                >
                  {allExpanded ? "Collapse all JSON" : "Expand all JSON"}
                </button>
              )}
            </div>

            {toolCalls.length === 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ink-3)]">
                {CANONICAL_LOOP_STEPS.map((step, i) => (
                  <span key={step} className="inline-flex items-center gap-1.5 border border-[var(--hairline-strong)] bg-[var(--card)] px-2 py-1">
                    <span className="text-[var(--tola-gold-ink)]">{String(i + 1).padStart(2, "0")}</span>
                    <span>{step}</span>
                  </span>
                ))}
              </div>
            ) : (
              <ol className="mt-3 flex flex-col gap-2">
                {toolCalls.map((tc, idx) => {
                  const isExpanded = Boolean(expandedTools[idx]);
                  const hasJson = tc.args !== undefined || tc.result !== undefined;
                  return (
                    <li
                      key={`${tc.tool}-${idx}`}
                      className="border-2 border-[var(--hairline-strong)] bg-[var(--card)]"
                      data-testid={`adk-tool-step-${idx}`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleTool(idx)}
                        aria-expanded={isExpanded}
                        data-testid={`adk-tool-toggle-${idx}`}
                        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-[var(--card-2)]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="num inline-flex size-6 shrink-0 items-center justify-center border border-[var(--tola-gold-border)] bg-[var(--gold-bg)] font-mono text-[11px] font-bold text-[var(--tola-gold-ink)] tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate font-mono text-xs font-semibold text-[var(--fg)]">{tc.tool}</span>
                          <span className="hidden text-xs text-[var(--ink-3)] sm:inline">
                            {STEP_LABELS[tc.tool] ?? "Tool call"}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[var(--tola-gold-ink)]">
                          <span>{hasJson ? (isExpanded ? "Hide JSON" : "View JSON") : "Logged"}</span>
                          {isExpanded ? (
                            <ChevronUp width={14} height={14} aria-hidden="true" />
                          ) : (
                            <ChevronDown width={14} height={14} aria-hidden="true" />
                          )}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          className="grid gap-3 border-t border-[var(--hairline)] bg-[var(--pop-void)] p-3 sm:grid-cols-2"
                          data-testid={`adk-tool-json-${idx}`}
                        >
                          <div>
                            <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--ink-3)] uppercase">
                              Args (JSON)
                            </p>
                            <pre className="num mt-1.5 max-h-48 overflow-auto border border-[var(--hairline)] bg-[var(--card)] p-2 font-mono text-[11px] leading-relaxed text-[var(--fg-2)] tabular-nums">
                              {JSON.stringify(tc.args ?? {}, null, 2)}
                            </pre>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--ink-3)] uppercase">
                              Result (JSON)
                            </p>
                            <pre className="num mt-1.5 max-h-48 overflow-auto border border-[var(--hairline)] bg-[var(--card)] p-2 font-mono text-[11px] leading-relaxed text-[var(--paccha-text)] tabular-nums">
                              {JSON.stringify(tc.result ?? {}, null, 2)}
                            </pre>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Unit economics & compliance telemetry grid */}
          <div className="grid gap-3 md:grid-cols-2">
            {/* Monthly AI Unit-Economics Bar */}
            <div className="border-2 border-[var(--hairline-strong)] bg-[var(--card-2)] p-3.5" data-testid="adk-cost-telemetry">
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow">Monthly AI Unit Economics</span>
                {costTelemetry?.within_budget_gate !== false && (
                  <StatusPill tone="sealed">Under ₹38 gate</StatusPill>
                )}
              </div>

              {costLoading ? (
                <p className="mt-2 font-mono text-xs text-[var(--ink-3)]">Loading cost telemetry…</p>
              ) : costError ? (
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--danger-text)]">
                  <span>{costError}</span>
                  <button
                    type="button"
                    onClick={() => void loadCostTelemetry()}
                    className="min-h-[44px] border-2 border-[var(--danger)] px-2.5 font-mono text-[11px] font-bold"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="num font-mono text-sm font-bold text-[var(--fg)] tabular-nums">
                      {formatInr(optimizedPaise)} / {formatInr(ceilingPaise)}
                    </span>
                    <span className="num font-mono text-[11px] text-[var(--ink-3)] tabular-nums">
                      {costPct}% of ceiling
                    </span>
                  </div>
                  <div
                    className="mt-2 h-3 w-full border-2 border-[var(--pop-border)] bg-[var(--pop-void)]"
                    role="progressbar"
                    aria-label="Monthly AI cost vs ceiling"
                    aria-valuemin={0}
                    aria-valuemax={ceilingPaise}
                    aria-valuenow={optimizedPaise}
                  >
                    <div
                      className="h-full bg-[var(--neo-paccha)] transition-[width] duration-200"
                      style={{ width: `${costPct}%` }}
                    />
                  </div>
                  <p className="num mt-2 font-mono text-[11px] text-[var(--ink-3)] tabular-nums">
                    Active karigar / mo · Traces logged: {costTelemetry?.recorded_traces_count ?? 0}
                    {costTelemetry?.uncached_stress_paise_per_karigar_month !== undefined &&
                      ` · Uncached stress: ${formatInr(costTelemetry.uncached_stress_paise_per_karigar_month)}`}
                  </p>
                </>
              )}
            </div>

            {/* Statutory Compliance Scan */}
            <div className="border-2 border-[var(--hairline-strong)] bg-[var(--card-2)] p-3.5" data-testid="adk-compliance-scan">
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow">Statutory Compliance Scan</span>
                {compliance && (
                  <span className="num font-mono text-[11px] text-[var(--ink-3)] tabular-nums">
                    {compliance.open_rule55_challans} Rule 55 · {compliance.trade_scales_registered} trade scales
                  </span>
                )}
              </div>

              {complianceLoading ? (
                <p className="mt-2 font-mono text-xs text-[var(--ink-3)]">Scanning Rule 55 &amp; 43B(h) clocks…</p>
              ) : complianceError ? (
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--danger-text)]">
                  <span>{complianceError}</span>
                  <button
                    type="button"
                    onClick={() => void loadComplianceScan()}
                    className="min-h-[44px] border-2 border-[var(--danger)] px-2.5 font-mono text-[11px] font-bold"
                  >
                    Retry
                  </button>
                </div>
              ) : compliance && compliance.alerts.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {compliance.alerts.map((al, i) => (
                    <li
                      key={`${al.code}-${i}`}
                      className="border border-[var(--hairline-strong)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono text-[10px] font-bold text-[var(--tola-gold-ink)]">
                        {al.code} ({al.severity})
                      </span>
                      <p className="mt-0.5 text-[var(--fg-2)]">{al.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[var(--paccha-text)]">
                  All Rule 55 challans, Legal Metrology stamps, and MSMED 43B(h) clocks clear.
                </p>
              )}
            </div>
          </div>

          {/* HITL Confirm / Reject Controls */}
          {activeTrace && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--tola-gold-border)]/60 bg-[var(--card-2)] p-3.5"
              data-testid="adk-hitl-controls"
            >
              <div className="min-w-0 flex-1">
                <p className="eyebrow">Human-in-the-Loop (HITL) Decision</p>
                <p className="mt-1 text-xs text-[var(--fg-2)]">
                  ADK proposals stay advisory until a human confirms. Persisted on trace{" "}
                  <span className="font-mono text-[var(--fg)]">{activeTrace.trace_id}</span>.
                </p>
                {persistedDecision && (
                  <div className="mt-2" data-testid="adk-hitl-decision">
                    <StatusPill tone={persistedDecision === "approved" ? "sealed" : "danger"}>
                      Human decision: {persistedDecision}
                    </StatusPill>
                  </div>
                )}
                {confirmError && (
                  <p role="alert" data-testid="adk-hitl-error" className="mt-2 text-xs text-[var(--danger-text)]">
                    {confirmError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <NeoButton
                  variant="paccha"
                  size="sm"
                  className="min-h-[44px]"
                  disabled={confirmBusy !== null}
                  onClick={() => void submitHitlDecision("approved")}
                  data-testid="adk-hitl-approve"
                >
                  {confirmBusy === "approved" ? "Saving…" : "Approve HITL Proposal"}
                </NeoButton>
                <NeoButton
                  variant="danger"
                  size="sm"
                  className="min-h-[44px]"
                  disabled={confirmBusy !== null}
                  onClick={() => void submitHitlDecision("rejected")}
                  data-testid="adk-hitl-reject"
                >
                  {confirmBusy === "rejected" ? "Saving…" : "Reject HITL Proposal"}
                </NeoButton>
              </div>
            </div>
          )}
        </div>
      )}
    </VelvetCard>
  );
}
