"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { CircleCheckFill, TriangleExclamationFill } from "@gravity-ui/icons";
import { StatusPill, VelvetCard } from "@/components/ui";
import { formatGrams } from "@/lib/units";
import { cn } from "@/lib/utils";
import { loadTolaWasm, type WasmLedgerRuntime } from "@/lib/wasmVerifier";

export type MassBalanceSegmentKey =
  | "net_piece"
  | "katran"
  | "nyara_dust"
  | "agreed_norm"
  | "rework_allowance"
  | "remaining_variance";

export interface MassBalanceSegment {
  key: MassBalanceSegmentKey;
  label: string;
  mg: number;
  barClass: string;
  dotClass: string;
}

export interface MassBalanceChangePayload {
  allowanceMg: number;
  remainingVarianceMg: number;
  allowanceFineMg: number;
  remainingFineMg: number;
  allowanceInrDelta: number;
  remainingInr: number;
}

export interface MassBalanceWaterfallProps {
  orderCode: string;
  karigarName?: string;
  issuedMg: number;
  pieceMg: number;
  scrapMg: number;
  dustMg: number;
  allowedMg: number;
  varianceMg: number;
  fineness?: number;
  rate24kPerGramInr?: number;
  /** Controlled allowance in integer mg (`0 .. varianceMg`). */
  allowanceMg?: number;
  /** Initial allowance for uncontrolled usage. */
  initialAllowanceMg?: number;
  /** Optional ADK recommended allowance to offer a 1-tap snap action. */
  recommendedAllowanceMg?: number | null;
  readOnly?: boolean;
  onAllowanceChange?: (next: MassBalanceChangePayload) => void;
  className?: string;
  testId?: string;
}

export function computeFloorFineMg(
  mg: number,
  fineness = 916,
  wasm?: WasmLedgerRuntime | null,
): number {
  const safeFineness = Number.isInteger(fineness) && fineness > 0 && fineness <= 1000 ? fineness : 916;
  const intMg = Math.trunc(mg);
  if (intMg < 0) {
    const absFine = wasm
      ? wasm.fineMg(Math.abs(intMg), safeFineness)
      : Math.floor((Math.abs(intMg) * safeFineness) / 1000);
    return -absFine;
  }
  return wasm ? wasm.fineMg(intMg, safeFineness) : Math.floor((intMg * safeFineness) / 1000);
}

export function computeInrDelta(
  mg: number,
  fineness = 916,
  rate24kPerGramInr = 14904,
): number {
  const safeFineness = Number.isInteger(fineness) && fineness > 0 && fineness <= 1000 ? fineness : 916;
  const absMg = Math.abs(Math.trunc(mg));
  return Math.floor((absMg * safeFineness * rate24kPerGramInr + 500_000) / 1_000_000);
}

export function computeMassBalanceSegments(params: {
  issuedMg: number;
  pieceMg: number;
  scrapMg: number;
  dustMg: number;
  allowedMg: number;
  varianceMg: number;
  allowanceMg: number;
}): {
  issuedMg: number;
  maxAllowanceMg: number;
  clampedAllowanceMg: number;
  remainingVarianceMg: number;
  segments: MassBalanceSegment[];
  totalAccountedMg: number;
  conserved: boolean;
} {
  const issuedMg = Math.max(0, Math.trunc(params.issuedMg));
  const pieceMg = Math.max(0, Math.trunc(params.pieceMg));
  const scrapMg = Math.max(0, Math.trunc(params.scrapMg));
  const dustMg = Math.max(0, Math.trunc(params.dustMg));
  const allowedMg = Math.max(0, Math.trunc(params.allowedMg));
  const rawVariance = Math.trunc(params.varianceMg);
  const maxAllowanceMg = Math.max(0, rawVariance);
  const clampedAllowanceMg = Math.min(maxAllowanceMg, Math.max(0, Math.trunc(params.allowanceMg)));
  const remainingVarianceMg = rawVariance > 0 ? rawVariance - clampedAllowanceMg : 0;

  const segments: MassBalanceSegment[] = [
    {
      key: "net_piece",
      label: "Net Piece",
      mg: pieceMg,
      barClass: "bg-[var(--tola-gold)] text-[#0d0d0f]",
      dotClass: "bg-[var(--tola-gold)]",
    },
    {
      key: "katran",
      label: "Katran",
      mg: scrapMg,
      barClass: "bg-[var(--assay-blue)] text-[#0d0d0f]",
      dotClass: "bg-[var(--assay-blue)]",
    },
    {
      key: "nyara_dust",
      label: "Nyara Dust",
      mg: dustMg,
      barClass: "bg-[var(--fg-2)] text-[#0d0d0f]",
      dotClass: "bg-[var(--fg-2)]",
    },
    {
      key: "agreed_norm",
      label: "Agreed Norm",
      mg: allowedMg,
      barClass: "bg-[var(--neo-paccha)] text-[#0d0d0f]",
      dotClass: "bg-[var(--neo-paccha)]",
    },
    {
      key: "rework_allowance",
      label: "Rework Allowance",
      mg: clampedAllowanceMg,
      barClass: "bg-[var(--tola-gold-hi)] text-[#0d0d0f]",
      dotClass: "bg-[var(--tola-gold-hi)]",
    },
    {
      key: "remaining_variance",
      label: "Remaining Variance",
      mg: remainingVarianceMg,
      barClass: "bg-[var(--danger)] text-[#0d0d0f]",
      dotClass: "bg-[var(--danger)]",
    },
  ];

  const totalAccountedMg = segments.reduce((acc, seg) => acc + seg.mg, 0);
  const conserved = rawVariance >= 0 ? totalAccountedMg === issuedMg : true;

  return {
    issuedMg,
    maxAllowanceMg,
    clampedAllowanceMg,
    remainingVarianceMg,
    segments,
    totalAccountedMg,
    conserved,
  };
}

const MONO_CLS = "font-['DM_Mono',var(--font-mono),monospace] num tabular-nums";

/**
 * Interactive integer-mg mass-balance waterfall & rework allowance scrubber.
 * Displays deterministic integer conservation across Net Piece + Katran + Nyara Dust +
 * Agreed Norm + Rework Allowance + Remaining Variance = Issued Gross, backed by Rust WASM `fineMg()`.
 */
export function MassBalanceWaterfall({
  orderCode,
  karigarName,
  issuedMg,
  pieceMg,
  scrapMg,
  dustMg,
  allowedMg,
  varianceMg,
  fineness = 916,
  rate24kPerGramInr = 14904,
  allowanceMg,
  initialAllowanceMg = 0,
  recommendedAllowanceMg = null,
  readOnly = false,
  onAllowanceChange,
  className,
  testId = "mass-balance-waterfall",
}: MassBalanceWaterfallProps) {
  const sliderId = useId();
  const [wasm, setWasm] = useState<WasmLedgerRuntime | null>(null);
  const maxAllowance = Math.max(0, Math.trunc(varianceMg));
  const [internalAllowance, setInternalAllowance] = useState(() =>
    Math.min(maxAllowance, Math.max(0, Math.trunc(initialAllowanceMg))),
  );

  useEffect(() => {
    let active = true;
    loadTolaWasm()
      .then((runtime) => {
        if (active) setWasm(runtime);
      })
      .catch(() => {
        // Fallback integer floor formula remains active when WASM binary isn't served
      });
    return () => {
      active = false;
    };
  }, []);

  const currentAllowance = allowanceMg !== undefined ? allowanceMg : internalAllowance;

  const model = useMemo(
    () =>
      computeMassBalanceSegments({
        issuedMg,
        pieceMg,
        scrapMg,
        dustMg,
        allowedMg,
        varianceMg,
        allowanceMg: currentAllowance,
      }),
    [issuedMg, pieceMg, scrapMg, dustMg, allowedMg, varianceMg, currentAllowance],
  );

  const allowanceFineMg = computeFloorFineMg(model.clampedAllowanceMg, fineness, wasm);
  const remainingFineMg = computeFloorFineMg(model.remainingVarianceMg, fineness, wasm);
  const allowanceInrDelta = computeInrDelta(model.clampedAllowanceMg, fineness, rate24kPerGramInr);
  const remainingInr = computeInrDelta(model.remainingVarianceMg, fineness, rate24kPerGramInr);

  const applyAllowance = (rawNext: number) => {
    if (readOnly) return;
    const clamped = Math.min(model.maxAllowanceMg, Math.max(0, Math.trunc(rawNext)));
    if (allowanceMg === undefined) {
      setInternalAllowance(clamped);
    }
    const nextRemaining = Math.max(0, Math.trunc(varianceMg)) - clamped;
    onAllowanceChange?.({
      allowanceMg: clamped,
      remainingVarianceMg: nextRemaining,
      allowanceFineMg: computeFloorFineMg(clamped, fineness, wasm),
      remainingFineMg: computeFloorFineMg(nextRemaining, fineness, wasm),
      allowanceInrDelta: computeInrDelta(clamped, fineness, rate24kPerGramInr),
      remainingInr: computeInrDelta(nextRemaining, fineness, rate24kPerGramInr),
    });
  };

  const clampedRecommended =
    recommendedAllowanceMg !== null && recommendedAllowanceMg !== undefined
      ? Math.min(model.maxAllowanceMg, Math.max(0, Math.trunc(recommendedAllowanceMg)))
      : null;

  const lossSegments = model.segments.filter(
    (s) => s.key === "agreed_norm" || s.key === "rework_allowance" || s.key === "remaining_variance",
  );
  const lossTotalMg = Math.max(1, (model.segments[3]?.mg ?? 0) + model.clampedAllowanceMg + model.remainingVarianceMg);
  const barDenominator = Math.max(1, model.totalAccountedMg);

  return (
    <VelvetCard
      variant="raised"
      padding="md"
      data-testid={testId}
      className={cn("border-2 border-[var(--hairline-strong)] bg-[var(--card)] text-[var(--fg)]", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="eyebrow">
            Integer-mg Mass-Balance Waterfall · {orderCode}
            {karigarName ? ` · ${karigarName}` : ""}
          </p>
          <p className={cn("mt-1 text-xs text-[var(--ink-3)]", MONO_CLS)}>
            Issued {formatGrams(model.issuedMg)} ({fineness}‰) · Sum {formatGrams(model.totalAccountedMg)} ·{" "}
            {wasm ? "Rust WASM fineMg()" : "Exact integer floor"}
          </p>
        </div>

        <StatusPill
          tone={model.conserved ? "sealed" : "gold"}
          data-testid="waterfall-conservation-pill"
        >
          {model.conserved ? (
            <CircleCheckFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
          ) : (
            <TriangleExclamationFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
          )}
          <span className={MONO_CLS}>
            {formatGrams(model.totalAccountedMg)} / {formatGrams(model.issuedMg)}
          </span>
        </StatusPill>
      </div>

      {/* Full Issued-Mass Proportional Waterfall Bar */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ink-3)]">
          <span className="font-semibold">Full issued mass distribution</span>
          <span className={MONO_CLS}>{model.issuedMg.toLocaleString("en-IN")} mg total</span>
        </div>
        <div
          className="flex h-7 w-full overflow-hidden border-2 border-[var(--pop-border)] bg-[var(--pop-void)]"
          role="img"
          aria-label={`Mass balance waterfall for ${orderCode} summing to ${formatGrams(model.totalAccountedMg)}`}
          data-testid="waterfall-bar"
        >
          {model.segments.map((seg) => {
            if (seg.mg <= 0) return null;
            const pct = ((seg.mg / barDenominator) * 100).toFixed(2);
            return (
              <div
                key={seg.key}
                data-testid={`waterfall-seg-${seg.key}`}
                title={`${seg.label}: ${formatGrams(seg.mg)} (${pct}%)`}
                className={cn(
                  "h-full min-w-[3px] border-r border-[#0d0d0f]/70 last:border-r-0 transition-[flex-grow] duration-150",
                  seg.barClass,
                )}
                style={{ flexGrow: seg.mg, flexBasis: 0 }}
              />
            );
          })}
        </div>
      </div>

      {/* Zoomed Loss & Variance Strip */}
      {model.maxAllowanceMg > 0 && (
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--ink-3)]">
            <span>Loss &amp; rework zoom (Norm + Rework + Remaining)</span>
            <span className={MONO_CLS}>{formatGrams(lossTotalMg)}</span>
          </div>
          <div className="flex h-3.5 w-full overflow-hidden border-2 border-[var(--pop-border)] bg-[var(--pop-void)]">
            {lossSegments.map((seg) => {
              if (seg.mg <= 0) return null;
              return (
                <div
                  key={seg.key}
                  className={cn("h-full min-w-[4px] border-r border-[#0d0d0f]/70 last:border-r-0", seg.barClass)}
                  style={{ flexGrow: seg.mg, flexBasis: 0 }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* 6-segment legend with DM Mono tabular-nums */}
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {model.segments.map((seg) => (
          <div
            key={seg.key}
            data-testid={`waterfall-legend-${seg.key}`}
            className="border-2 border-[var(--hairline-strong)] bg-[var(--card-2)] px-2.5 py-2"
          >
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-3)]">
              <span className={cn("inline-block size-2.5 shrink-0 border border-[#0d0d0f]", seg.dotClass)} aria-hidden="true" />
              <span className="truncate">{seg.label}</span>
            </dt>
            <dd className={cn("mt-1 text-xs font-bold text-[var(--fg)]", MONO_CLS)}>
              {formatGrams(seg.mg)}
            </dd>
          </div>
        ))}
      </dl>

      {/* Interactive Rework Allowance Scrubber */}
      <div className="mt-4 border-2 border-[var(--pop-border)] bg-[var(--pop-void)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={sliderId} className="eyebrow text-[var(--fg-2)]">
            Interactive Rework Allowance Scrubber (0 .. {model.maxAllowanceMg} mg)
          </label>
          {clampedRecommended !== null && !readOnly && (
            <button
              type="button"
              onClick={() => applyAllowance(clampedRecommended)}
              data-testid="waterfall-apply-adk"
              className={cn(
                "min-h-[44px] border-2 border-[var(--tola-gold-border)] bg-[var(--gold-bg)] px-3 text-xs font-bold text-[var(--tola-gold-ink)] transition-colors hover:bg-[var(--tola-gold)] hover:text-[#0d0d0f]",
                MONO_CLS,
              )}
            >
              Snap ADK {formatGrams(clampedRecommended)}
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={readOnly || model.clampedAllowanceMg <= 0}
            onClick={() => applyAllowance(model.clampedAllowanceMg - 10)}
            aria-label="Decrease rework allowance by 10 mg"
            data-testid="waterfall-step-minus"
            className={cn(
              "min-h-[44px] min-w-[44px] border-2 border-[var(--pop-border)] bg-[var(--card-2)] px-3 text-xs font-bold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] disabled:cursor-not-allowed disabled:opacity-45",
              MONO_CLS,
            )}
          >
            -10mg
          </button>

          <div className="flex min-h-[44px] min-w-[160px] flex-1 items-center px-1">
            <input
              id={sliderId}
              type="range"
              min={0}
              max={model.maxAllowanceMg}
              step={1}
              disabled={readOnly || model.maxAllowanceMg === 0}
              value={model.clampedAllowanceMg}
              onChange={(e) => applyAllowance(Number(e.target.value))}
              aria-label="Rework allowance in milligrams"
              aria-valuemin={0}
              aria-valuemax={model.maxAllowanceMg}
              aria-valuenow={model.clampedAllowanceMg}
              aria-valuetext={`${formatGrams(model.clampedAllowanceMg)} rework allowance, ${formatGrams(model.remainingVarianceMg)} remaining variance`}
              data-testid="waterfall-scrubber"
              className="h-2 w-full cursor-pointer accent-[var(--tola-gold)] disabled:cursor-not-allowed"
            />
          </div>

          <button
            type="button"
            disabled={readOnly || model.clampedAllowanceMg >= model.maxAllowanceMg}
            onClick={() => applyAllowance(model.clampedAllowanceMg + 10)}
            aria-label="Increase rework allowance by 10 mg"
            data-testid="waterfall-step-plus"
            className={cn(
              "min-h-[44px] min-w-[44px] border-2 border-[var(--pop-border)] bg-[var(--card-2)] px-3 text-xs font-bold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] disabled:cursor-not-allowed disabled:opacity-45",
              MONO_CLS,
            )}
          >
            +10mg
          </button>
        </div>

        {/* Live Fine-Gold & INR Delta Readouts */}
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <div
            className="border-2 border-[var(--tola-gold-border)]/60 bg-[var(--card)] px-3 py-2.5"
            data-testid="waterfall-allowance-readout"
          >
            <p className="text-[11px] font-semibold text-[var(--ink-3)]">Rework Allowance</p>
            <p className={cn("mt-1 text-sm font-bold text-[var(--tola-gold-ink)]", MONO_CLS)}>
              {formatGrams(model.clampedAllowanceMg)} · {formatGrams(allowanceFineMg, false)} g fine · −₹
              {allowanceInrDelta.toLocaleString("en-IN")}
            </p>
          </div>

          <div
            className="border-2 border-[var(--hairline-strong)] bg-[var(--card)] px-3 py-2.5"
            data-testid="waterfall-remaining-readout"
          >
            <p className="text-[11px] font-semibold text-[var(--ink-3)]">Remaining Variance</p>
            <p className={cn("mt-1 text-sm font-bold text-[var(--fg)]", MONO_CLS)}>
              {formatGrams(model.remainingVarianceMg)} · {formatGrams(remainingFineMg, false)} g fine · ≈ ₹
              {remainingInr.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>
    </VelvetCard>
  );
}
