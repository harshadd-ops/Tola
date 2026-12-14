"use client";

import { useState, type ChangeEvent } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Search, ShieldCheck, Upload } from "lucide-react";
import { Gram } from "@/components/tola/Gram";
import { NeoButton, SegmentedControl, StatusPill, VelvetCard } from "@/components/ui";
import { formatGrams, parseGramsToMg, purityLabel } from "@/lib/units";

type ToolTab = "watchdog" | "onboarding";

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
}

interface ParchiPhoto {
  photo_sha256: string;
  url: string;
  size_bytes: number;
}

interface OnboardingResponse {
  trace_id: string;
  mode: string;
  status: string;
  writes_to_ledger: boolean;
  requires_dual_confirm: boolean;
  summary: { total_rows: number; ready_rows: number; needs_review_rows: number };
  rows: DraftRow[];
  /** Original parchi photo, EXIF-stripped and kept as proof next to the draft. */
  parchi_photo?: ParchiPhoto;
}

/** Flags left on a row after the jeweller fixes something. A row is ready only when none remain. */
function remainingFlags(r: DraftRow): string[] {
  return [
    r.weight_mg === null ? "Type the weight from the parchi photo" : "",
    r.purity_ppt === null ? "Pick the purity" : "",
    !r.matched_karigar_id ? `Map karigar '${r.karigar_name || "blank"}' before signing` : "",
    r.kharchi_inr > 0 ? `Separate cash kharchi ₹${r.kharchi_inr.toLocaleString("en-IN")}` : "",
  ].filter(Boolean);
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
  { value: "onboarding", label: "Import Parchi / CSV", ariaLabel: "Import old parchi or CSV draft parser" },
] as const;

/**
 * Practical AI assistant tools on /jeweller:
 * 1) "Where is my gold stuck?" Shop Gold Watchdog (read-only DB math + Gemini summary behind digit guardrails).
 * 2) Read-Only Opening-Balance Importer (Parchi photo / CSV -> editable UNVERIFIED_DRAFT preview; never auto-writes to ledger).
 */
export function SmartKhataTools() {
  const [tab, setTab] = useState<ToolTab>("watchdog");

  // Watchdog state
  const [wdBusy, setWdBusy] = useState(false);
  const [wdError, setWdError] = useState<string | null>(null);
  const [wdData, setWdData] = useState<WatchdogResponse | null>(null);

  // Onboarding Draft Parser state
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState("");
  const [imageB64, setImageB64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState("image/jpeg");
  const [parseBusy, setParseBusy] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [draft, setDraft] = useState<OnboardingResponse | null>(null);
  const [editedRows, setEditedRows] = useState<DraftRow[]>([]);

  const runWatchdog = async () => {
    setWdBusy(true);
    setWdError(null);
    try {
      const res = await fetch("/v1/agents/shop-watchdog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shop_id: "shop-shetty",
          question: "Where is my gold stuck right now?",
          lang: "en",
        }),
      });
      if (!res.ok) {
        setWdError(`Could not run gold watchdog (HTTP ${res.status}).`);
        return;
      }
      setWdData((await res.json()) as WatchdogResponse);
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
    if (file.type.startsWith("image/")) {
      setImageMime(file.type);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImageB64(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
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
    if (!rawText.trim() && !imageB64) {
      setParseError("Load the sample parchi, paste CSV lines, or upload a photo first.");
      return;
    }
    setParseBusy(true);
    setParseError(null);
    try {
      const res = await fetch("/v1/agents/onboarding-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw_text: rawText,
          image_b64: imageB64,
          image_mime: imageMime,
          filename: fileName || "inline_parchi.csv",
        }),
      });
      if (!res.ok) {
        setParseError(`Could not parse draft (HTTP ${res.status}).`);
        return;
      }
      const parsed = (await res.json()) as OnboardingResponse;
      setDraft(parsed);
      setEditedRows(parsed.rows);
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
        const flags = remainingFlags(next);
        return { ...next, needs_review: flags.length > 0, flag_reason: flags.join(" | ") };
      }),
    );
  };

  const updateRowPurity = (rowNo: number, purity: number) => {
    setEditedRows((prev) =>
      prev.map((r) => {
        if (r.row_no !== rowNo) return r;
        const flags = remainingFlags({ ...r, purity_ppt: purity });
        return {
          ...r,
          purity_ppt: purity,
          needs_review: flags.length > 0,
          flag_reason: flags.join(" | "),
        };
      }),
    );
  };

  return (
    <section className="mt-10" aria-label="Smart Gold Khata AI Tools" data-testid="smart-khata-tools">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">PRACTICAL AI ASSISTANTS · ZERO AI MATH</p>
          <h2 className="t-h2 mt-1 text-[var(--fg)]">Smart khata tools</h2>
          <p className="mt-1 text-xs text-[var(--ink-3)]">
            Google ADK + Gemini 2.5 Flash read balances and messy parchis — deterministic code owns 100% of gram math.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Select smart khata tool"
          options={TOOL_TABS}
          value={tab}
          onChange={(v) => setTab(v as ToolTab)}
          size="sm"
        />
      </div>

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
                        <Gram mg={k.open_gross_mg} size="md" fine={916} />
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
                Snap an old bahi-khata photo or paste messy CSV rows
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-3)]">
                Flags unclear rows (e.g. missing 22K vs 24K purity or mixed kharchi cash) for human review. Nothing enters the signed ledger until both shop owner and karigar confirm.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <NeoButton
              size="sm"
              variant="ghost"
              onClick={() => {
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
              <span>Upload CSV / Parchi Photo</span>
              <input
                type="file"
                accept=".csv,.txt,image/*"
                onChange={handleFileUpload}
                className="sr-only"
                aria-label="Upload CSV or parchi photo"
              />
            </label>
            {fileName && (
              <span className="font-mono text-xs text-[var(--ink-3)]">
                Selected: <strong className="text-[var(--fg)]">{fileName}</strong>
                {imageB64 ? " (photo attached)" : ""}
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
              onChange={(e) => setRawText(e.target.value)}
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
                  {draft.mode} · {draft.trace_id}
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
                {editedRows.map((row) => (
                  <div
                    key={row.row_no}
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
                        {row.needs_review ? "NEEDS REVIEW" : "READY FOR DUAL-SIGN"}
                      </StatusPill>
                    </div>

                    {row.flag_reason && (
                      <p className="mt-2 text-xs font-medium text-[var(--fg-2)]">
                        Clarify: {row.flag_reason}
                      </p>
                    )}

                    {(row.ocr_unavailable || row.weight_mg === null) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <label className="font-mono text-[11px] text-[var(--ink-3)]" htmlFor={`draft-weight-${row.row_no}`}>
                          Weight from photo (g):
                        </label>
                        <input
                          id={`draft-weight-${row.row_no}`}
                          inputMode="decimal"
                          placeholder="40.000"
                          defaultValue={row.weight_mg === null ? "" : formatGrams(row.weight_mg, false)}
                          onBlur={(e) => updateRowWeight(row.row_no, e.target.value)}
                          className="num h-9 w-28 rounded-[8px] border border-[var(--pop-border)] bg-[var(--card)] px-2 font-mono text-sm text-[var(--fg)]"
                        />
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
                  </div>
                ))}
              </div>

              <p className="rounded-[12px] border border-[var(--gold-hairline)] bg-[var(--gold-bg)] px-3 py-2 text-xs font-medium text-[var(--fg-2)]">
                UNVERIFIED DRAFT ONLY — No ledger events were created. In production, each approved opening balance is sent to the karigar&apos;s phone for Bengali/Hindi/Kannada voice confirmation before signing.
              </p>
            </div>
          )}
        </VelvetCard>
      )}
    </section>
  );
}
