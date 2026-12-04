import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdkForensicInspector, type AdkMediateResponse } from "@/components/tola/AdkForensicInspector";
import {
  MassBalanceWaterfall,
  computeFloorFineMg,
  computeMassBalanceSegments,
} from "@/components/tola/MassBalanceWaterfall";
import { LiveReconcileCounter } from "@/features/explore/CounterOps";
import { WeekScene } from "@/features/console/WeekScene";
import type { WasmLedgerRuntime } from "@/lib/wasmVerifier";

const { loadTolaWasmMock } = vi.hoisted(() => ({
  loadTolaWasmMock: vi.fn(),
}));

vi.mock("@/lib/wasmVerifier", () => ({
  loadTolaWasm: loadTolaWasmMock,
}));

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    m: new Proxy(
      {},
      {
        get: (_target, tag: string) =>
          function MotionStub({
            children,
            ...rest
          }: React.HTMLAttributes<HTMLElement> & Record<string, unknown>) {
            const cleanRest = { ...rest };
            delete cleanRest.initial;
            delete cleanRest.animate;
            delete cleanRest.exit;
            delete cleanRest.transition;
            return React.createElement(tag, cleanRest, children);
          },
      },
    ),
  };
});

const SAMPLE_TRACE: AdkMediateResponse = {
  trace_id: "tr-adk-14",
  agent: "TolaDisputeMediationLoop",
  mode: "adk-deterministic-tools",
  hitl_required: true,
  guardrail_status: "PASS",
  prompt_injection_blocked: false,
  proposal: {
    status: "proposed_hitl_ready",
    order_id: "order-14",
    recommended_allowance_mg: 130,
    remaining_variance_mg: 250,
    remaining_fine_mg: 229,
    rationale_en: "Checked 15 prior orders (0 prior flags). Solder rework aligns with 0.130 g allowance.",
    rationale_bn: "আগের ১৫টি অর্ডার যাচাই করা হয়েছে। ঝালাই মেরামতের জন্য 0.130 g ছাড় প্রস্তাবিত।",
  },
  tool_calls: [
    {
      tool: "get_order_ledger_trace",
      args: { order_id: "order-14" },
      result: { issued_mg: 40000, returned_net_mg: 38000, scrap_mg: 600, dust_mg: 20, variance_mg: 380 },
    },
    {
      tool: "get_karigar_baseline",
      args: { karigar_id: "p-rafiq", order_type: "plain" },
      result: { history_orders_count: 15, prior_over_norm_count: 0, robust_z_x100: 340 },
    },
    {
      tool: "check_nyara_dust_pool",
      args: { karigar_id: "p-rafiq" },
      result: { unallocated_nyara_estimate_mg: 45 },
    },
    {
      tool: "simulate_rework_adjustment",
      args: { order_id: "order-14", allowance_mg: 130 },
      result: { allowance_mg: 130, remaining_variance_mg: 250, remaining_fine_mg: 229, remaining_inr: 3413 },
    },
    {
      tool: "propose_mediation_option",
      args: { order_id: "order-14", recommended_allowance_mg: 130 },
      result: { status: "proposed_hitl_ready", recommended_allowance_mg: 130, remaining_variance_mg: 250 },
    },
  ],
  latency_ms: 14,
};

function makeWasmStub(): WasmLedgerRuntime {
  return {
    fineMg: vi.fn((mg: number, fineness: number) => Math.floor((mg * fineness) / 1000)),
    allowedWastageMg: (issued: number, bps: number) => Math.floor((issued * bps) / 10000),
    parseScaleFrameMg: () => null,
    sha256Hex: () => "0".repeat(64),
    computeChainHashHex: () => "0".repeat(64),
    verifyEventEd25519Strict: () => true,
  };
}

function makeStandardFetchMock(overrides?: {
  onConfirm?: (traceId: string, decision: string) => void;
  failCost?: boolean;
  failCompliance?: boolean;
}) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/v1/ai/cost-telemetry")) {
      if (overrides?.failCost) {
        return new Response(JSON.stringify({ detail: "Telemetry timeout" }), { status: 503 });
      }
      return new Response(
        JSON.stringify({
          ceiling_paise_per_karigar_month: 3800,
          optimized_projected_paise_per_karigar_month: 1648,
          uncached_stress_paise_per_karigar_month: 3152,
          within_budget_gate: true,
          recorded_traces_count: 4,
        }),
        { status: 200 },
      );
    }
    if (url.includes("/v1/agents/compliance-scan")) {
      if (overrides?.failCompliance) {
        return new Response(JSON.stringify({ detail: "Scanner offline" }), { status: 502 });
      }
      return new Response(
        JSON.stringify({
          shop_id: "shop-shetty",
          open_rule55_challans: 3,
          trade_scales_registered: 2,
          alerts: [
            {
              code: "MSMED_43BH_CLOCK_PAUSED",
              severity: "INFO",
              detail: "Dispute disp-14 recorded inside 14-day window; MSMED Sec 2(b) / 43B(h) clock paused.",
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes("/v1/agents/dispute-mediate/") && url.endsWith("/confirm")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as { decision?: string };
      const rawId = url.split("/v1/agents/dispute-mediate/")[1] ?? "";
      const traceId = decodeURIComponent(rawId.replace("/confirm", ""));
      const decision = body.decision ?? "approved";
      overrides?.onConfirm?.(traceId, decision);
      return new Response(JSON.stringify({ trace_id: traceId, human_decision: decision }), { status: 200 });
    }
    if (url.endsWith("/v1/agents/dispute-mediate")) {
      return new Response(JSON.stringify(SAMPLE_TRACE), { status: 200 });
    }
    if (url.endsWith("/v1/reconciliation/runs")) {
      return new Response(
        JSON.stringify({
          id: "REC-2026-W43-1",
          explanation: "Checked 1 returned order: 1 flagged.",
          rows: [
            {
              order_id: "order-14",
              order: "#14",
              karigar_id: "p-rafiq",
              issued_mg: 40000,
              returned_mg: 38620,
              piece_mg: 38000,
              scrap_mg: 600,
              dust_mg: 20,
              allowed_mg: 1000,
              variance_mg: 380,
              variance_inr: 5188,
              fineness: 916,
              flagged: true,
            },
          ],
        }),
        { status: 201 },
      );
    }
    if (url.includes("/v1/demo/state")) {
      return new Response(
        JSON.stringify({
          last_done: "S06",
          audio_source: "placeholder",
          karigars: [],
          done: ["S01", "S02", "S03", "S04", "S05", "S06"],
          scale_readings: {},
          orders: [
            {
              id: "order-14",
              code: "#14",
              title: "Floral necklace",
              karigar_id: "p-rafiq",
              type: "plain",
              fineness: 916,
              norm_bp: 250,
              issued_mg: 40000,
              issued_fine_mg: 36640,
              allowed_mg: 1000,
              piece_mg: 38000,
              scrap_mg: 600,
              dust_mg: 20,
              returned_total_mg: 38620,
              loss_mg: 1380,
              labour_paise: 480000,
              issued_on: "2026-10-12",
              due_date: "2026-10-17",
              returned_on: "2026-10-15",
              status: "RETURNED",
            },
          ],
          events: [],
          chain: { valid: true, length: 8, head_hash: "a".repeat(64), broken_at: null },
          voice_notes: {},
          reconcile: {
            id: "REC-2026-W42",
            week: "2026-W42",
            ran_at: "2026-10-17T18:00:00+05:30",
            cached: true,
            explanation: "Order #14 is +0.380 g over agreed norm.",
            rows: [
              {
                order: "#14",
                karigar_id: "p-rafiq",
                issued_mg: 40000,
                returned_mg: 38620,
                piece_mg: 38000,
                scrap_mg: 600,
                dust_mg: 20,
                loss_mg: 1380,
                norm_bp: 250,
                allowed_mg: 1000,
                variance_mg: 380,
                variance_fine_mg: 348,
                variance_inr: 5188,
                flag: true,
              },
            ],
          },
          dispute: {
            id: "disp-14",
            status: "OPEN",
            disputed_mg: 380,
            allowance_mg: null,
            resolved_mg: null,
            resolved_fine_mg: null,
            opened_at: "2026-10-17T18:20:00+05:30",
            resolved_at: null,
            messages: [
              {
                id: "dm-1",
                author_id: "p-rafiq",
                kind: "voice",
                transcript: "আংটার ঝালাই ফেটে গিয়েছিল",
                text: "Solder joint cracked during sizing, required rework",
                created_at: "2026-10-17T18:20:00+05:30",
              },
            ],
          },
          settlement: null,
          payment: null,
          passport_preview: {
            window: "90d",
            orders: 14,
            grams_handled_mg: 194000,
            grams_handled_fine_mg: 177704,
            returned: 14,
            on_time: 13,
            on_time_pct_str: "92.9%",
            allowed_wastage_mg: 4850,
            actual_wastage_mg: 4060,
            approved_adjustment_mg: 0,
            net_variance_mg: 0,
            allowance_used_bps: 8371,
            allowance_used_pct_str: "83.7%",
            disputes_opened: 1,
            disputes_resolved: 0,
            dispute_resolution_minutes: 0,
            jewellers_on_tola: 1,
            jewellers_total_declared: 3,
          },
          passport: null,
        }),
        { status: 200 },
      );
    }
    return new Response("{}", { status: 200 });
  });
}

describe("MassBalanceWaterfall & AdkForensicInspector", () => {
  beforeEach(() => {
    loadTolaWasmMock.mockResolvedValue(makeWasmStub());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("conserves integer milligrams across all 6 segments for any scrubber value in 0..variance_mg", () => {
    for (const allowance of [0, 1, 130, 250, 380, -25, 999]) {
      const model = computeMassBalanceSegments({
        issuedMg: 40000,
        pieceMg: 38000,
        scrapMg: 600,
        dustMg: 20,
        allowedMg: 1000,
        varianceMg: 380,
        allowanceMg: allowance,
      });
      expect(model.conserved).toBe(true);
      expect(model.totalAccountedMg).toBe(40000);
      expect(model.clampedAllowanceMg + model.remainingVarianceMg).toBe(380);
    }

    // Pre-WASM fallback matches exact Math.floor((mg * fineness) / 1000)
    expect(computeFloorFineMg(130, 916, null)).toBe(Math.floor((130 * 916) / 1000));
    expect(computeFloorFineMg(250, 916, null)).toBe(Math.floor((250 * 916) / 1000));
  });

  it("updates scrubber via slider and -10mg/+10mg buttons, calls WASM fineMg(), computes INR delta, and triggers onAllowanceChange", async () => {
    const wasmStub = makeWasmStub();
    let resolveWasm!: (rt: WasmLedgerRuntime) => void;
    loadTolaWasmMock.mockReturnValue(
      new Promise<WasmLedgerRuntime>((resolve) => {
        resolveWasm = resolve;
      }),
    );

    const onAllowanceChange = vi.fn();
    render(
      <MassBalanceWaterfall
        orderCode="#14"
        karigarName="Rafiq Sheikh"
        issuedMg={40000}
        pieceMg={38000}
        scrapMg={600}
        dustMg={20}
        allowedMg={1000}
        varianceMg={380}
        fineness={916}
        initialAllowanceMg={0}
        onAllowanceChange={onAllowanceChange}
      />,
    );

    // Pre-WASM fallback is active immediately and conservation pill shows 40.000 g / 40.000 g
    expect(screen.getByTestId("waterfall-conservation-pill")).toHaveTextContent("40.000 g / 40.000 g");
    expect(screen.getByTestId("waterfall-legend-net_piece")).toHaveTextContent("38.000 g");
    expect(screen.getByTestId("waterfall-legend-katran")).toHaveTextContent("0.600 g");
    expect(screen.getByTestId("waterfall-legend-nyara_dust")).toHaveTextContent("0.020 g");
    expect(screen.getByTestId("waterfall-legend-agreed_norm")).toHaveTextContent("1.000 g");

    // Resolve WASM runtime
    await act(async () => {
      resolveWasm(wasmStub);
    });
    await waitFor(() => {
      expect(wasmStub.fineMg).toHaveBeenCalled();
    });

    // Click +10mg step button
    fireEvent.click(screen.getByTestId("waterfall-step-plus"));
    expect(onAllowanceChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        allowanceMg: 10,
        remainingVarianceMg: 370,
        allowanceFineMg: 9,
        remainingFineMg: 338,
      }),
    );
    expect(screen.getByTestId("waterfall-allowance-readout")).toHaveTextContent("0.010 g");
    expect(screen.getByTestId("waterfall-remaining-readout")).toHaveTextContent("0.370 g");

    // Scrub slider to 130 mg
    fireEvent.change(screen.getByTestId("waterfall-scrubber"), { target: { value: "130" } });
    expect(onAllowanceChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        allowanceMg: 130,
        remainingVarianceMg: 250,
        allowanceFineMg: 119,
        remainingFineMg: 229,
        allowanceInrDelta: 1775,
        remainingInr: 3413,
      }),
    );
    expect(screen.getByTestId("waterfall-allowance-readout")).toHaveTextContent("0.130 g · 0.119 g fine · −₹1,775");
    expect(screen.getByTestId("waterfall-remaining-readout")).toHaveTextContent("0.250 g · 0.229 g fine · ≈ ₹3,413");
    expect(screen.getByTestId("waterfall-conservation-pill")).toHaveTextContent("40.000 g / 40.000 g");

    // Step -10mg -> 120 mg
    fireEvent.click(screen.getByTestId("waterfall-step-minus"));
    expect(onAllowanceChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ allowanceMg: 120, remainingVarianceMg: 260 }),
    );
  });

  it("renders ADK tool-call timeline JSON expansion, guardrail pills, cost telemetry, and HITL approve/reject POSTs", async () => {
    const confirmCalls: Array<{ traceId: string; decision: string }> = [];
    vi.stubGlobal(
      "fetch",
      makeStandardFetchMock({
        onConfirm: (traceId, decision) => confirmCalls.push({ traceId, decision }),
      }),
    );

    render(<AdkForensicInspector trace={SAMPLE_TRACE} />);

    // Guardrail status pills + monthly AI unit-economics bar
    expect(screen.getByTestId("guardrail-zero-digit")).toHaveTextContent("Zero-Unsanctioned-Digit · PASS");
    expect(screen.getByTestId("guardrail-neutrality")).toHaveTextContent("6-Lang Neutrality · PASS");
    await waitFor(() => {
      expect(screen.getByTestId("adk-cost-telemetry")).toHaveTextContent("₹16.48 / ₹38.00");
    });
    expect(screen.getByTestId("adk-compliance-scan")).toHaveTextContent("3 Rule 55 · 2 trade scales");

    // Tool-call timeline expands JSON args & result
    expect(screen.queryByTestId("adk-tool-json-0")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("adk-tool-toggle-0"));
    expect(screen.getByTestId("adk-tool-json-0")).toHaveTextContent('"issued_mg": 40000');

    fireEvent.click(screen.getByTestId("adk-toggle-all-json"));
    expect(screen.getByTestId("adk-tool-json-4")).toHaveTextContent("proposed_hitl_ready");

    // Approve HITL Proposal -> POST /confirm -> persisted badge
    fireEvent.click(screen.getByTestId("adk-hitl-approve"));
    await waitFor(() => {
      expect(screen.getByTestId("adk-hitl-decision")).toHaveTextContent("Human decision: approved");
    });
    expect(confirmCalls).toContainEqual({ traceId: "tr-adk-14", decision: "approved" });

    // Reject HITL Proposal -> POST /confirm -> updated badge
    fireEvent.click(screen.getByTestId("adk-hitl-reject"));
    await waitFor(() => {
      expect(screen.getByTestId("adk-hitl-decision")).toHaveTextContent("Human decision: rejected");
    });
    expect(confirmCalls).toContainEqual({ traceId: "tr-adk-14", decision: "rejected" });
  });

  it("handles telemetry/compliance API failures resiliently and wires into LiveReconcileCounter & WeekScene", async () => {
    vi.stubGlobal("fetch", makeStandardFetchMock({ failCost: true, failCompliance: true }));

    const { unmount } = render(<LiveReconcileCounter />);
    fireEvent.click(screen.getByTestId("adk-drawer-toggle"));
    await waitFor(() => {
      expect(screen.getByTestId("adk-cost-telemetry")).toHaveTextContent("Telemetry timeout");
      expect(screen.getByTestId("adk-compliance-scan")).toHaveTextContent("Scanner offline");
    });

    fireEvent.click(screen.getByTestId("live-run-reconcile"));
    await waitFor(() => {
      expect(screen.getByTestId("live-mass-balance-waterfall")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /ADK Investigate/i }));
    await waitFor(() => {
      expect(screen.getByTestId("adk-forensic-drawer")).toBeInTheDocument();
      expect(screen.getByTestId("adk-tool-step-4")).toHaveTextContent("propose_mediation_option");
    });
    unmount();

    // Verify WeekScene preserves canonical testids and integrates both components
    vi.stubGlobal("fetch", makeStandardFetchMock());
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <WeekScene />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("variance-table")).toBeInTheDocument();
      expect(screen.getByTestId("week-mass-balance-waterfall")).toBeInTheDocument();
      expect(screen.getByTestId("propose-130")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("run-adk-mediator"));
    await waitFor(() => {
      expect(screen.getByTestId("adk-trace-box")).toBeInTheDocument();
      expect(screen.getByTestId("adk-hitl-approve")).toBeInTheDocument();
    });
  });
});
