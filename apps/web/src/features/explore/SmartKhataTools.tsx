"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileSpreadsheet,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Gram } from "@/components/tola/Gram";
import { NeoButton, SegmentedControl, StatusPill, VelvetCard } from "@/components/ui";
import { formatGrams, parseGramsToMg, purityLabel } from "@/lib/units";

type ToolTab = "watchdog" | "onboarding";

type ValidWastageMode = "PercentOfGross" | "PercentOfFine" | "ExtraTouchPpt" | "SetharamInKind";

const VALID_WASTAGE_MODES = new Set<string>([
  "PercentOfGross",
  "PercentOfFine",
  "ExtraTouchPpt",
  "SetharamInKind",
]);

interface AgentEngineStatus {
  ai_mode: string;
  gemini_key_configured: boolean;
  gemini_model: string;
  vertex_ai: boolean;
  engine: string;
  breaker_open_seconds: number;
  last_live_error: string;
  live_failures: number;
  live_successes: number;
}

interface GuardrailProofResult {
  case: string;
  text: string;
  allowed: boolean;
  verdict: string;
}

interface GuardrailProofResponse {
  rule: string;
  allowed_figures_mg: number[];
  results: GuardrailProofResult[];
  blocked: number;
}

interface WatchdogKarigar {
  karigar_id: string;
  name: string;
  lang: string;
  open_order_count: number;
  open_orders: string[];
  open_gross_mg: number;
  open_fine_mg: number;
  flagged_orders: string[];
  earliest_due: string | null;
  polite_reminder: string;
}

interface WatchdogResponse {
  trace_id: string;
  mode: string;
  guardrail_status: string;
  total_open_mg: number;
  total_open_fine_mg: number;
  open_order_count: number;
  summary_en: string;
  karigars: WatchdogKarigar[];
  attention: Array<{ karigar_id: string; name: string; open_gross_mg: number; reason: string }>;
}

interface DraftRow {
  row_no: number;
  raw_line: string;
  karigar_name: string;
  matched_karigar_id: string | null;
  weight_g_raw: string;
  weight_mg: number | null;
  purity_ppt: number | null;
  wastage_mode: string;
  kharchi_inr: number;
  note: string;
  needs_review: boolean;
  flag_reason: string;
  photo_sha256?: string;
  ocr_unavailable?: boolean;
  source_row?: number;
}

interface ParchiPhoto {
  photo_sha256: string;
  url: string;
  size_bytes: number;
}

interface OnboardingResponse {
  trace_id?: string;
  agent?: string;
  mode: string;
  status: string;
  writes_to_ledger: boolean;
  requires_dual_confirm: boolean;
  summary: { total_rows: number; ready_rows: number; needs_review_rows: number };
  rows: DraftRow[];
  /** Original parchi photo, EXIF-stripped and kept as proof next to the draft. */
  parchi_photo?: ParchiPhoto;
  file_sha256?: string;
  filename?: string;
  sheet?: { sheet?: string | null; header_row?: number | null; columns?: Record<string, number> };
  latency_ms?: number;
  ai?: AgentEngineStatus;
}

interface SentRowReceipt {
  order_id: string;
  order_code: string;
  event_id: string;
  karigar_name: string;
}

const SUM_FLAG_MARKER = "shows a sum";

function extractSumFlag(flagReason: string): string {
  return (
    flagReason
      .split(" | ")
      .find((part) => part.toLowerCase().includes(SUM_FLAG_MARKER)) ?? ""
  );
}

/** Flags left on a row after the jeweller fixes something. A row is ready only when none remain. */
function remainingFlags(r: DraftRow, keepSumFlag = false): string[] {
  return [
    r.weight_mg === null ? "Type the weight from the parchi photo" : "",
    keepSumFlag ? extractSumFlag(r.flag_reason) : "",
    r.purity_ppt === null ? "Pick the purity" : "",
    !r.matched_karigar_id ? `Map karigar '${r.karigar_name || "blank"}' before signing` : "",
    r.kharchi_inr > 0 ? `Separate cash kharchi ₹${r.kharchi_inr.toLocaleString("en-IN")}` : "",
  ].filter(Boolean);
}

function resolveWastageMode(rawMode: string, purityPpt: number): ValidWastageMode {
  if (VALID_WASTAGE_MODES.has(rawMode)) {
    return rawMode as ValidWastageMode;
  }
  return purityPpt >= 995 ? "PercentOfFine" : "PercentOfGross";
}

function isXlsxFile(file: File): boolean {
  return (
    file.name.toLowerCase().endsWith(".xlsx") ||
    file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
}

async function fetchJson<T>(url: string, init: RequestInit, fallbackError: string): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as { detail?: unknown };
      if (typeof body?.detail === "string") detail = body.detail.trim();
    } catch {
      // Non-JSON error body
    }
    throw new Error(detail || `${fallbackError} (HTTP ${res.status}).`);
  }
  return (await res.json()) as T;
}

function postJson<T>(url: string, body: unknown, fallbackError: string): Promise<T> {
  return fetchJson<T>(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    fallbackError,
  );
}

const SAMPLE_PARCHI_CSV = [
  "Karigar,Weight,Purity,Note",
  "Rafiq Sheikh,40.000,22K,Plain bangles 2.5% norm",
  "Manjunath,25.500,91.6+3,Temple haar extra touch",
  "Raju,42.5,,Opening balance unclear purity",
  "Subrata,18.200,22K,Bangles kharchi ₹2000",
].join("\n");

const TOOL_TABS = [
  { value: "watchdog", label: "Gold Watchdog", ariaLabel: "Where is my gold stuck watchdog" },
  { value: "onboarding", label: "Import Parchi / Excel", ariaLabel: "Import old parchi or CSV draft parser" },
] as const;

const GUARDRAIL_CASE_LABEL: Record<string, string> = {
  safe: "Ledger-backed note",
  invented_gram: "Invented gram (2.750 g)",
  accusation: "Blame word (English)",
  accusation_bn: "Blame word (Bengali)",
  indic_digit_smuggle: "Smuggled Bengali digits (৩.৫০০)",
  your_text: "Your live probe",
};

/**
 * Practical AI assistant tools on /jeweller:
 * 1) "Where is my gold stuck?" Shop Gold Watchdog (read-only DB math + Gemini summary behind digit guardrails).
 * 2) Read-Only Opening-Balance Importer (Parchi photo -> /v1/intake/parchi-draft, .xlsx -> /v1/intake/excel-opening,
 *    CSV -> /v1/agents/onboarding-parse) with explicit "Send ready row to Karigar" handoff.
 * 3) Live Engine Badge (/v1/agents/status) & Live Guardrail Test (/v1/agents/guardrail-proof).
 */
export function SmartKhataTools({ onOrderSent }: { onOrderSent?: () => void } = {}) {
  const [tab, setTab] = useState<ToolTab>("watchdog");

  // Live engine badge state
  const [engineStatus, setEngineStatus] = useState<AgentEngineStatus | null>(null);
  const [engineChecked, setEngineChecked] = useState(false);

  // Guardrail proof state
  const [gpBusy, setGpBusy] = useState(false);
  const [gpError, setGpError] = useState<string | null>(null);
  const [gpData, setGpData] = useState<GuardrailProofResponse | null>(null);
  const [gpCandidate, setGpCandidate] = useState("");

  // Watchdog state
  const [wdBusy, setWdBusy] = useState(false);
  const [wdError, setWdError] = useState<string | null>(null);
  const [wdData, setWdData] = useState<WatchdogResponse | null>(null);

  // Onboarding Draft Parser state
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState("");
  const [xlsxFile, setXlsxFile] = useState<File | null>(null);
  const [imageB64, setImageB64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState("image/jpeg");
  const [parseBusy, setParseBusy] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [draft, setDraft] = useState<OnboardingResponse | null>(null);
  const [editedRows, setEditedRows] = useState<DraftRow[]>([]);

  // Per-row Send to Karigar state
  const [sendingRows, setSendingRows] = useState<Record<number, boolean>>({});
  const [sentRows, setSentRows] = useState<Record<number, SentRowReceipt>>({});
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const refreshEngineStatus = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/v1/agents/status", { signal });
      if (res.ok) {
        setEngineStatus((await res.json()) as AgentEngineStatus);
      }
    } catch {
      // Ignore abort or transient offline network during status poll
    } finally {
      if (!signal?.aborted) setEngineChecked(true);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshEngineStatus(controller.signal);
    return () => controller.abort();
  }, [refreshEngineStatus]);

  const runGuardrailTest = async (customText?: string) => {
    setGpBusy(true);
    setGpError(null);
    try {
      const trimmed = (customText ?? gpCandidate).trim();
      const data = await postJson<GuardrailProofResponse>(
        "/v1/agents/guardrail-proof",
        trimmed ? { candidate_text: trimmed } : {},
        "Could not run live guardrail test",
      );
      setGpData(data);
    } catch (err) {
      setGpError(err instanceof Error ? err.message : "Network error reaching guardrail proof.");
    } finally {
      setGpBusy(false);
    }
  };

  const runWatchdog = async () => {
    setWdBusy(true);
    setWdError(null);
    try {
      const data = await postJson<WatchdogResponse>(
        "/v1/agents/shop-watchdog",
        {
          shop_id: "shop-shetty",
          question: "Where is my gold stuck right now?",
          lang: "en",
        },
        "Could not run gold watchdog",
      );
      setWdData(data);
      void refreshEngineStatus();
    } catch (err) {
      setWdError(err instanceof Error ? err.message : "Network error reaching shop watchdog.");
    } finally {
      setWdBusy(false);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParseError(null);
    if (isXlsxFile(file)) {
      setXlsxFile(file);
      setImageB64(null);
      setRawText("");
    } else if (file.type.startsWith("image/")) {
      setXlsxFile(null);
      setRawText("");
      setImageMime(file.type);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImageB64(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setXlsxFile(null);
      setImageB64(null);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setRawText(reader.result);
        }
      };
      reader.readAsText(file);
    }
  };

  const parseDraft = async () => {
    if (!xlsxFile && !rawText.trim() && !imageB64) {
      setParseError("Load the sample parchi, paste CSV lines, or upload an .xlsx workbook or parchi photo first.");
      return;
    }
    setParseBusy(true);
    setParseError(null);
    try {
      let parsed: OnboardingResponse;
      if (xlsxFile) {
        const form = new FormData();
        form.append("file", xlsxFile, xlsxFile.name);
        parsed = await fetchJson<OnboardingResponse>(
          "/v1/intake/excel-opening",
          { method: "POST", body: form },
          "Could not parse draft",
        );
      } else if (imageB64) {
        parsed = await postJson<OnboardingResponse>(
          "/v1/intake/parchi-draft",
          { image_b64: imageB64, image_mime: imageMime, filename: fileName || "parchi.jpg" },
          "Could not parse draft",
        );
      } else {
        parsed = await postJson<OnboardingResponse>(
          "/v1/agents/onboarding-parse",
          {
            raw_text: rawText,
            image_b64: null,
            image_mime: imageMime,
            filename: fileName || "inline_parchi.csv",
          },
          "Could not parse draft",
        );
      }
      setDraft(parsed);
      setEditedRows(parsed.rows);
      setSentRows({});
      setRowErrors({});
      if (parsed.ai) {
        setEngineStatus(parsed.ai);
        setEngineChecked(true);
      } else {
        void refreshEngineStatus();
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Network error reaching draft parser.");
    } finally {
      setParseBusy(false);
    }
  };

  const updateRowWeight = (rowNo: number, grams: string) => {
    let mg: number | null = null;
    try {
      const parsed = parseGramsToMg(grams);
      mg = parsed > 0 ? parsed : null;
    } catch {
      mg = null;
    }
    setEditedRows((prev) =>
      prev.map((r) => {
        if (r.row_no !== rowNo) return r;
        const next = { ...r, weight_mg: mg, weight_g_raw: grams };
        const flags = remainingFlags(next, false);
        return { ...next, needs_review: flags.length > 0, flag_reason: flags.join(" | ") };
      }),
    );
  };

  const updateRowPurity = (rowNo: number, purity: number) => {
    setEditedRows((prev) =>
      prev.map((r) => {
        if (r.row_no !== rowNo) return r;
        const nextWastage = resolveWastageMode(r.wastage_mode, purity);
        const flags = remainingFlags({ ...r, purity_ppt: purity }, true);
        return {
          ...r,
          purity_ppt: purity,
          wastage_mode: nextWastage,
          needs_review: flags.length > 0,
          flag_reason: flags.join(" | "),
        };
      }),
    );
  };

  const sendReadyRowToKarigar = async (row: DraftRow) => {
    if (row.needs_review || !row.matched_karigar_id || !row.weight_mg || !row.purity_ppt) {
      return;
    }
    setSendingRows((prev) => ({ ...prev, [row.row_no]: true }));
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[row.row_no];
      return next;
    });
    try {
      const titleSuffix = row.note?.trim() ? row.note.trim().slice(0, 60) : row.karigar_name;
      const createdOrder = await postJson<{ id: string; code: string }>(
        "/v1/orders",
        {
          shop_id: "shop-shetty",
          karigar_id: row.matched_karigar_id,
          title: `Opening balance · ${titleSuffix}`,
          order_type: "plain",
          fineness: row.purity_ppt,
          target_fineness_ppt: row.purity_ppt,
          target_gross_mg: row.weight_mg,
          labour_paise: 0,
        },
        "Could not create opening order",
      );

      const noteParts = [
        row.photo_sha256 ? `Parchi proof SHA-256 ${row.photo_sha256.slice(0, 16)}` : "Opening balance import",
        row.note?.trim() || "",
      ].filter(Boolean);

      const createdEvent = await postJson<{ id: string }>(
        "/v1/events",
        {
          event_type: "ISSUE",
          order_id: createdOrder.id,
          karigar_id: row.matched_karigar_id,
          actor_id: "p-suresh",
          gold_mg: row.weight_mg,
          fineness: row.purity_ppt,
          fineness_ppt: row.purity_ppt,
          wastage_mode: resolveWastageMode(row.wastage_mode, row.purity_ppt),
          note: noteParts.join(" · "),
          auto_sign_jeweller: true,
          auto_sign_karigar: false,
        },
        "Order created, but could not send ISSUE event",
      );

      setSentRows((prev) => ({
        ...prev,
        [row.row_no]: {
          order_id: createdOrder.id,
          order_code: createdOrder.code,
          event_id: createdEvent.id,
          karigar_name: row.karigar_name,
        },
      }));
      onOrderSent?.();
    } catch (err) {
      setRowErrors((prev) => ({
        ...prev,
        [row.row_no]: err instanceof Error ? err.message : "Network error sending row to karigar.",
      }));
    } finally {
      setSendingRows((prev) => ({ ...prev, [row.row_no]: false }));
    }
  };

  const isLiveEngine = Boolean(
    engineStatus &&
      engineStatus.engine.startsWith("google-adk") &&
      engineStatus.breaker_open_seconds === 0,
  );
  const isBreakerOpen = Boolean(engineStatus && engineStatus.breaker_open_seconds > 0);
  const engineTone = isBreakerOpen ? "danger" : isLiveEngine ? "sealed" : "neutral";
  const engineLabel = engineStatus
    ? isBreakerOpen
      ? `BREAKER ${engineStatus.breaker_open_seconds}s · ${engineStatus.engine}`
      : isLiveEngine
        ? `LIVE ENGINE · ${engineStatus.engine}`
        : `ENGINE · ${engineStatus.engine}`
    : engineChecked
      ? "ENGINE · standby"
      : "CHECKING ENGINE…";

  return (
    <section className="mt-10" aria-label="Smart Gold Khata AI Tools" data-testid="smart-khata-tools">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow">PRACTICAL AI ASSISTANTS · ZERO AI MATH</p>
            <StatusPill
              tone={engineTone}
              pulse={isLiveEngine}
              data-testid="agent-engine-badge"
              title={
                engineStatus
                  ? `Model: ${engineStatus.gemini_model} · Live ok: ${engineStatus.live_successes} · Failures: ${engineStatus.live_failures}${engineStatus.last_live_error ? ` · Last error: ${engineStatus.last_live_error}` : ""}`
                  : "Fetching live agent engine status"
              }
            >
              <Cpu size={11} strokeWidth={2} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
              {engineLabel}
            </StatusPill>
          </div>
          <h2 className="t-h2 mt-1 text-[var(--fg)]">Smart khata tools</h2>
          <p className="mt-1 text-xs text-[var(--ink-3)]">
            Google ADK + Gemini 2.5 Flash read balances and messy parchis — deterministic code owns 100% of gram math.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NeoButton
            variant="ghost"
            size="sm"
            disabled={gpBusy}
            onClick={() => void runGuardrailTest()}
            iconLeft={<ShieldCheck size={14} strokeWidth={2} />}
            data-testid="guardrail-proof-btn"
          >
            {gpBusy ? "Testing guardrails…" : "Live Guardrail Test"}
          </NeoButton>
          <SegmentedControl
            ariaLabel="Select smart khata tool"
            options={TOOL_TABS}
            value={tab}
            onChange={(v) => setTab(v as ToolTab)}
            size="sm"
          />
        </div>
      </div>

      {(gpError || gpData) && (
        <VelvetCard
          variant="raised"
          padding="md"
          className="mt-4"
          data-testid="guardrail-proof-result"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">ZERO-UNSANCTIONED-DIGIT &amp; NEUTRAL-TONE PROOF</p>
                {gpData && (
                  <>
                    <StatusPill tone="danger">{gpData.blocked} BLOCKED</StatusPill>
                    <StatusPill tone="sealed">
                      {gpData.results.length - gpData.blocked} ALLOWED
                    </StatusPill>
                  </>
                )}
              </div>
              {gpData && (
                <p className="mt-1 text-xs text-[var(--ink-3)]">{gpData.rule}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setGpData(null);
                setGpError(null);
              }}
              className="text-xs font-medium text-[var(--ink-3)] hover:text-[var(--fg)]"
            >
              Hide
            </button>
          </div>

          {gpError && (
            <p role="alert" className="mt-2 text-xs font-medium text-[var(--danger-text)]">
              {gpError}
            </p>
          )}

          {gpData && (
            <div className="mt-3 flex flex-col gap-2">
              {gpData.results.map((item) => (
                <div
                  key={`${item.case}-${item.text}`}
                  className={`flex flex-wrap items-start justify-between gap-2 rounded-[12px] border px-3 py-2.5 ${
                    item.allowed
                      ? "border-[var(--paccha-border)]/45 bg-[var(--vault-bg)]"
                      : "border-[var(--variance-flag)]/45 bg-[var(--freeze-bg)]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] font-semibold text-[var(--ink-3)] uppercase">
                      {GUARDRAIL_CASE_LABEL[item.case] ?? item.case}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--fg)]">{item.text}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--fg-2)]">
                      Verdict: {item.verdict}
                    </p>
                  </div>
                  <StatusPill tone={item.allowed ? "sealed" : "danger"}>
                    {item.allowed ? (
                      <CheckCircle2 size={11} strokeWidth={2} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                    ) : (
                      <ShieldAlert size={11} strokeWidth={2} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                    )}
                    {item.allowed ? "ALLOWED" : "BLOCKED"}
                  </StatusPill>
                </div>
              ))}

              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3">
                <input
                  type="text"
                  value={gpCandidate}
                  onChange={(e) => setGpCandidate(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && gpCandidate.trim() && !gpBusy) {
                      void runGuardrailTest(gpCandidate);
                    }
                  }}
                  placeholder="Try breaking it: e.g. 'Rafiq stole 5.250 g' or 'আরও ২.৫০০ গ্রাম'"
                  aria-label="Custom candidate text for live guardrail test"
                  className="h-9 min-w-[220px] flex-1 rounded-[8px] border border-[var(--pop-border)] bg-[var(--card-2)] px-3 text-xs text-[var(--fg)] placeholder:text-[var(--ink-3)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus)]"
                />
                <NeoButton
                  variant="gold"
                  size="sm"
                  disabled={gpBusy || !gpCandidate.trim()}
                  onClick={() => void runGuardrailTest(gpCandidate)}
                  data-testid="guardrail-proof-custom-btn"
                >
                  Test custom text
                </NeoButton>
              </div>
            </div>
          )}
        </VelvetCard>
      )}

      {tab === "watchdog" ? (
        <VelvetCard variant="raised" padding="md" className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="eyebrow">MONDAY MORNING WATCHDOG</p>
              <p className="mt-1 text-sm font-semibold text-[var(--fg)]">
                “Where is my gold stuck right now?”
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-3)]">
                Checks real open orders across every karigar, flags heavy balances, and drafts polite local-language reminders.
              </p>
            </div>
            <NeoButton
              variant="gold"
              size="md"
              disabled={wdBusy}
              onClick={() => void runWatchdog()}
              iconLeft={<Search size={15} strokeWidth={2} />}
              data-testid="watchdog-run"
            >
              {wdBusy ? "Checking ledger…" : "Check where gold is stuck"}
            </NeoButton>
          </div>

          {wdError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[var(--danger-text)]">
              {wdError}
            </p>
          )}

          {wdData && (
            <div className="mt-5 flex flex-col gap-4 border-t border-[var(--hairline)] pt-4" data-testid="watchdog-result">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="sealed">
                    <ShieldCheck size={11} strokeWidth={2} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                    GUARDRAIL {wdData.guardrail_status}
                  </StatusPill>
                  <StatusPill tone="neutral">{wdData.mode.toUpperCase()}</StatusPill>
                </div>
                <span className="num font-mono text-xs text-[var(--ink-3)]">
                  Trace {wdData.trace_id}
                </span>
              </div>

              <p className="text-sm leading-relaxed font-medium text-[var(--fg)]">{wdData.summary_en}</p>

              <div className="grid gap-3 md:grid-cols-3">
                {wdData.karigars.map((k) => (
                  <div
                    key={k.karigar_id}
                    className="flex min-w-0 flex-col justify-between gap-2 rounded-[16px] border border-[var(--hairline)] bg-[var(--card-2)] p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[var(--fg)]">{k.name}</p>
                        <StatusPill tone={k.flagged_orders.length > 0 ? "danger" : "neutral"}>
                          {k.open_order_count} open
                        </StatusPill>
                      </div>
                      <div className="mt-2">
                        <Gram mg={k.open_gross_mg} size="md" fine={916} fineMgValue={k.open_fine_mg} />
                      </div>
                      {k.earliest_due && (
                        <p className="mt-1 font-mono text-[11px] text-[var(--ink-3)]">
                          Orders: {k.open_orders.join(", ")} · Due {k.earliest_due}
                        </p>
                      )}
                    </div>
                    {k.polite_reminder && (
                      <div className="mt-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] px-2.5 py-2 text-xs text-[var(--fg-2)]">
                        <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                          POLITE REMINDER ({k.lang.toUpperCase()})
                        </p>
                        <p lang={k.lang} className="mt-1 leading-snug">
                          {k.polite_reminder}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </VelvetCard>
      ) : (
        <VelvetCard variant="raised" padding="md" className="mt-4" data-testid="onboarding-importer">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">OPENING-BALANCE DRAFT IMPORTER</p>
                <StatusPill tone="gold">READ-ONLY DRAFT · NEVER AUTO-SIGNS</StatusPill>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[var(--fg)]">
                Upload an .xlsx khata, snap an old bahi-khata photo, or paste messy CSV rows
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-3)]">
                Flags unclear rows (e.g. missing 22K vs 24K purity, handwritten sums like 75+3, or mixed kharchi cash) for human review. Send only ready rows to the karigar for voice co-sign.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <NeoButton
              size="sm"
              variant="ghost"
              onClick={() => {
                setXlsxFile(null);
                setImageB64(null);
                setFileName("sample_old_bahi.csv");
                setRawText(SAMPLE_PARCHI_CSV);
                setParseError(null);
              }}
              iconLeft={<FileSpreadsheet size={14} strokeWidth={1.75} />}
              data-testid="onboarding-load-sample"
            >
              Load sample messy parchi / CSV
            </NeoButton>
            <label className="neopop-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)]">
              <Upload size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Upload .xlsx / CSV / Parchi Photo</span>
              <input
                type="file"
                accept=".xlsx,.csv,.txt,image/*"
                onChange={handleFileUpload}
                className="sr-only"
                aria-label="Upload Excel, CSV, or parchi photo"
              />
            </label>
            {fileName && (
              <span className="font-mono text-xs text-[var(--ink-3)]">
                Selected: <strong className="text-[var(--fg)]">{fileName}</strong>
                {xlsxFile
                  ? " (.xlsx workbook -> /v1/intake/excel-opening)"
                  : imageB64
                    ? " (photo proof -> /v1/intake/parchi-draft)"
                    : ""}
              </span>
            )}
          </div>

          <div className="mt-3">
            <label htmlFor="parchi-raw-input" className="eyebrow block">
              PARCHI / CSV ROWS (EDITABLE)
            </label>
            <textarea
              id="parchi-raw-input"
              rows={4}
              value={rawText}
              onChange={(e) => {
                setXlsxFile(null);
                setImageB64(null);
                setRawText(e.target.value);
              }}
              placeholder="Example: Rafiq Sheikh, 40.000, 22K, Plain bangles"
              className="mt-1.5 w-full rounded-[12px] border border-[var(--pop-border)] bg-[var(--card-2)] p-3 font-mono text-xs leading-relaxed text-[var(--fg)] placeholder:text-[var(--ink-3)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus)]"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <NeoButton
              variant="gold"
              size="md"
              disabled={parseBusy}
              onClick={() => void parseDraft()}
              data-testid="onboarding-parse-btn"
            >
              {parseBusy ? "Parsing draft…" : "Parse into Draft Table"}
            </NeoButton>
            <p className="text-xs text-[var(--ink-3)]">
              Safe sandbox preview: <span className="font-mono font-semibold text-[var(--fg-2)]">writes_to_ledger = false</span>
            </p>
          </div>

          {parseError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[var(--danger-text)]">
              {parseError}
            </p>
          )}

          {draft && (
            <div className="mt-5 flex flex-col gap-3 border-t border-[var(--hairline)] pt-4" data-testid="onboarding-draft-table">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="gold">{draft.status}</StatusPill>
                  <StatusPill tone="sealed">{editedRows.filter((r) => !r.needs_review).length} READY</StatusPill>
                  <StatusPill tone="danger">
                    {editedRows.filter((r) => r.needs_review).length} NEEDS REVIEW
                  </StatusPill>
                </div>
                <span className="font-mono text-xs text-[var(--ink-3)]">
                  {draft.mode}
                  {draft.sheet?.sheet ? ` · Sheet "${draft.sheet.sheet}"` : ""}
                  {draft.trace_id
                    ? ` · ${draft.trace_id}`
                    : draft.file_sha256
                      ? ` · SHA ${draft.file_sha256.slice(0, 12)}`
                      : ""}
                </span>
              </div>

              {draft.parchi_photo && (
                <figure
                  className="flex flex-col gap-3 rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-3 sm:flex-row sm:items-start"
                  data-testid="parchi-photo-proof"
                >
                  <img
                    src={draft.parchi_photo.url}
                    alt="Original parchi photo kept as proof"
                    className="max-h-56 w-full rounded-[10px] border border-[var(--hairline)] object-contain sm:w-64"
                  />
                  <figcaption className="min-w-0 text-xs text-[var(--fg-2)]">
                    <p className="font-semibold text-[var(--fg)]">Original parchi kept as proof</p>
                    <p className="mt-1">
                      Every entry from this photo carries its fingerprint. If there is ever a doubt, open the photo.
                    </p>
                    <p className="num mt-2 font-mono text-[11px] break-all text-[var(--ink-3)]">
                      SHA-256 {draft.parchi_photo.photo_sha256}
                    </p>
                  </figcaption>
                </figure>
              )}

              <div className="flex flex-col gap-2.5">
                {editedRows.map((row) => {
                  const receipt = sentRows[row.row_no];
                  const isSending = Boolean(sendingRows[row.row_no]);
                  const sendErr = rowErrors[row.row_no];
                  const canSend =
                    !row.needs_review &&
                    Boolean(row.matched_karigar_id) &&
                    Boolean(row.weight_mg) &&
                    Boolean(row.purity_ppt);
                  const hasSumFlag = Boolean(extractSumFlag(row.flag_reason));
                  const rowKey = `${draft.trace_id ?? draft.file_sha256 ?? draft.mode}-${row.row_no}`;

                  return (
                    <div
                      key={rowKey}
                      className={`rounded-[14px] border p-3.5 ${
                        row.needs_review
                          ? "border-[var(--variance-flag)]/50 bg-[var(--freeze-bg)]"
                          : "border-[var(--paccha-border)]/45 bg-[var(--vault-bg)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[var(--fg)]">
                            Row {row.row_no}: {row.karigar_name || "Karigar not read"}{" "}
                            <span className="num font-mono text-[var(--tola-gold-ink)]">
                              · {row.weight_mg ? formatGrams(row.weight_mg) : row.weight_g_raw || "—"}
                            </span>
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-3)]">
                            Purity: {row.purity_ppt ? purityLabel(row.purity_ppt) : "Unclear"} · Mode: {row.wastage_mode}
                            {row.note ? ` · ${row.note}` : ""}
                          </p>
                        </div>
                        <StatusPill tone={row.needs_review ? "danger" : "sealed"}>
                          {row.needs_review ? (
                            <AlertTriangle size={11} strokeWidth={2} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 size={11} strokeWidth={2} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                          )}
                          {row.needs_review ? "NEEDS REVIEW" : receipt ? "SENT TO KARIGAR" : "READY FOR DUAL-SIGN"}
                        </StatusPill>
                      </div>

                      {row.flag_reason && (
                        <p className="mt-2 text-xs font-medium text-[var(--fg-2)]">
                          Clarify: {row.flag_reason}
                        </p>
                      )}

                      {(row.ocr_unavailable || row.weight_mg === null || hasSumFlag) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <label className="font-mono text-[11px] text-[var(--ink-3)]" htmlFor={`draft-weight-${row.row_no}`}>
                            {hasSumFlag ? "Confirm total weight (g):" : "Weight from photo (g):"}
                          </label>
                          <input
                            id={`draft-weight-${row.row_no}`}
                            inputMode="decimal"
                            placeholder="40.000"
                            defaultValue={row.weight_mg === null ? "" : formatGrams(row.weight_mg, false)}
                            onBlur={(e) => updateRowWeight(row.row_no, e.target.value)}
                            className="num h-9 w-28 rounded-[8px] border border-[var(--pop-border)] bg-[var(--card)] px-2 font-mono text-sm text-[var(--fg)]"
                          />
                          {hasSumFlag && row.weight_mg !== null && (
                            <button
                              type="button"
                              onClick={() => updateRowWeight(row.row_no, formatGrams(row.weight_mg!, false))}
                              className="inline-flex min-h-[36px] items-center border border-[var(--tola-gold-border)] bg-[var(--card)] px-2.5 font-mono text-xs font-semibold text-[var(--tola-gold-ink)]"
                            >
                              Confirm {formatGrams(row.weight_mg)}
                            </button>
                          )}
                        </div>
                      )}

                      {row.purity_ppt === null && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[var(--ink-3)]">Quick-pick purity:</span>
                          {[916, 999, 833, 750, 780].map((ppt) => ({ ppt, lbl: purityLabel(ppt) })).map((opt) => (
                            <button
                              key={opt.ppt}
                              type="button"
                              onClick={() => updateRowPurity(row.row_no, opt.ppt)}
                              className="inline-flex min-h-[36px] items-center border border-[var(--pop-border)] bg-[var(--card)] px-2.5 font-mono text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)]"
                            >
                              {opt.lbl}
                            </button>
                          ))}
                        </div>
                      )}

                      {canSend && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
                          {receipt ? (
                            <div
                              className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-2)]"
                              data-testid={`sent-draft-row-${row.row_no}`}
                            >
                              <StatusPill tone="gold">
                                Order {receipt.order_code} · Event {receipt.event_id}
                              </StatusPill>
                              <span>Awaiting {receipt.karigar_name}&apos;s voice co-sign.</span>
                              <Link
                                href="/karigar"
                                className="font-semibold text-[var(--tola-gold-ink)] underline underline-offset-2"
                              >
                                Open Karigar phone →
                              </Link>
                            </div>
                          ) : (
                            <NeoButton
                              variant="gold"
                              size="sm"
                              disabled={isSending}
                              onClick={() => void sendReadyRowToKarigar(row)}
                              iconLeft={<Send size={13} strokeWidth={2} />}
                              data-testid={`send-draft-row-${row.row_no}`}
                            >
                              {isSending ? "Sending to karigar…" : "Send ready row to Karigar"}
                            </NeoButton>
                          )}
                        </div>
                      )}

                      {sendErr && (
                        <p role="alert" className="mt-2 text-xs font-medium text-[var(--danger-text)]">
                          {sendErr}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="rounded-[12px] border border-[var(--gold-hairline)] bg-[var(--gold-bg)] px-3 py-2 text-xs font-medium text-[var(--fg-2)]">
                UNVERIFIED DRAFT ONLY — Parsing never writes to the ledger. Clicking &ldquo;Send ready row to Karigar&rdquo; creates a jeweller-signed ISSUE awaiting the karigar&apos;s Bengali/Hindi/Kannada voice confirmation before sealing.
              </p>
            </div>
          )}
        </VelvetCard>
      )}
    </section>
  );
}
