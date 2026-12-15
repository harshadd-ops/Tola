"use client";

import { ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { StatusPill, TolaSelect } from "@/components/ui";
import {
  formatGrams,
  isBisHallmarkGrade,
  predictSolderMeltPpt,
  type SolderType,
} from "@/lib/units";

export interface OrnamentAnatomyState {
  stoneMg: number;
  lacWaxMg: number;
  doriMg: number;
  bareShellMg: number | null;
  solderType: SolderType;
  solderPpt: number;
  solderMg: number;
}

const INPUT_CLS =
  "mt-1 h-10 w-full rounded-[10px] border border-[var(--pop-border)] bg-[var(--card)] px-3 num font-mono text-sm text-[var(--fg)] focus-visible:border-[var(--tola-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]";

const SOLDER_PRESETS: Array<{ value: string; label: string; type: SolderType; ppt: number }> = [
  { value: "IS3095_PLUMB:918", label: "IS 3095 Plumb (918‰ · 0 dilution)", type: "IS3095_PLUMB", ppt: 918 },
  { value: "NON_KDM_AG_CU_ZN:750", label: "Non-KDM Ag-Cu-Zn Tanka (750‰)", type: "NON_KDM_AG_CU_ZN", ppt: 750 },
  { value: "NON_KDM_AG_CU_ZN:700", label: "Non-KDM Ag-Cu-Zn Tanka (700‰)", type: "NON_KDM_AG_CU_ZN", ppt: 700 },
  { value: "BANNED_CADMIUM_KDM:920", label: "Legacy Cadmium KDM (Blocked on BIS)", type: "BANNED_CADMIUM_KDM", ppt: 920 },
];

export function OrnamentAnatomyDrawer({
  idPrefix,
  open,
  onToggle,
  grossMg,
  fineness,
  value,
  onChange,
  showBareShell = true,
}: {
  idPrefix: string;
  open: boolean;
  onToggle: () => void;
  grossMg: number | null;
  fineness: number;
  value: OrnamentAnatomyState;
  onChange: (next: OrnamentAnatomyState) => void;
  showBareShell?: boolean;
}) {
  const totalDeductions = value.stoneMg + value.lacWaxMg + value.doriMg;
  const effectiveGross = grossMg ?? 40_000;
  const netGoldMg = Math.max(0, effectiveGross - totalDeductions);
  const deductionsExceed = grossMg !== null && totalDeductions >= grossMg;
  const kdmBlocked = value.solderType === "BANNED_CADMIUM_KDM" && isBisHallmarkGrade(fineness);
  const audit = predictSolderMeltPpt(netGoldMg, fineness, value.solderMg, value.solderPpt);

  const solderSelectVal =
    SOLDER_PRESETS.find((p) => p.type === value.solderType && p.ppt === value.solderPpt)?.value ??
    SOLDER_PRESETS.find((p) => p.type === value.solderType)?.value ??
    "IS3095_PLUMB:918";

  return (
    <div
      className="min-w-0 overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--card-2)]"
      data-testid={`${idPrefix}-anatomy-drawer`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        data-testid={`${idPrefix}-anatomy-toggle`}
        className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="eyebrow">Ornament anatomy &amp; IS 3095 solder</span>
          {totalDeductions > 0 && (
            <StatusPill tone="neutral">−{formatGrams(totalDeductions)} non-gold</StatusPill>
          )}
          {audit.dilutionDeltaPpt < 0 && !kdmBlocked && (
            <StatusPill tone="gold">Melt {audit.predictedMeltPpt}‰ ({audit.dilutionDeltaPpt} ppt)</StatusPill>
          )}
          {kdmBlocked && <StatusPill tone="danger">KDM BLOCKED</StatusPill>}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--tola-gold-ink)]">
          {open ? "Hide" : "Stones / Lac / Solder"}
          {open ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
        </span>
      </button>

      {open && (
        <div className="flex min-w-0 flex-col gap-3 border-t border-[var(--hairline)] px-3.5 py-3">
          <div className={`grid grid-cols-2 gap-3 ${showBareShell ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
            <div className="min-w-0">
              <label className="eyebrow block" htmlFor={`${idPrefix}-stone`}>Stones (mg)</label>
              <input
                id={`${idPrefix}-stone`}
                type="number"
                min={0}
                value={value.stoneMg}
                onChange={(e) => onChange({ ...value, stoneMg: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })}
                className={INPUT_CLS}
              />
            </div>
            <div className="min-w-0">
              <label className="eyebrow block" htmlFor={`${idPrefix}-lac`}>Lac / wax (mg)</label>
              <input
                id={`${idPrefix}-lac`}
                type="number"
                min={0}
                value={value.lacWaxMg}
                onChange={(e) => onChange({ ...value, lacWaxMg: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })}
                className={INPUT_CLS}
              />
            </div>
            <div className="min-w-0">
              <label className="eyebrow block" htmlFor={`${idPrefix}-dori`}>Dori / spring (mg)</label>
              <input
                id={`${idPrefix}-dori`}
                type="number"
                min={0}
                value={value.doriMg}
                onChange={(e) => onChange({ ...value, doriMg: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })}
                className={INPUT_CLS}
              />
            </div>
            {showBareShell && (
              <div className="min-w-0">
                <label className="eyebrow block" htmlFor={`${idPrefix}-bare-shell`}>Bare shell (mg)</label>
                <input
                  id={`${idPrefix}-bare-shell`}
                  type="number"
                  min={0}
                  placeholder="Optional"
                  value={value.bareShellMg ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    onChange({ ...value, bareShellMg: raw === "" ? null : Math.max(0, Math.trunc(Number(raw)) || 0) });
                  }}
                  className={INPUT_CLS}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
            <div className="min-w-0">
              <label className="eyebrow block" htmlFor={`${idPrefix}-solder-type`}>Solder class (IS 3095)</label>
              <TolaSelect
                id={`${idPrefix}-solder-type`}
                ariaLabel="Solder class"
                size="sm"
                value={solderSelectVal}
                onChange={(nextVal) => {
                  const preset = SOLDER_PRESETS.find((p) => p.value === nextVal);
                  if (!preset) return;
                  const nextMass =
                    preset.type === "IS3095_PLUMB"
                      ? 0
                      : value.solderMg > 0
                        ? value.solderMg
                        : 1200;
                  onChange({
                    ...value,
                    solderType: preset.type,
                    solderPpt: preset.ppt,
                    solderMg: nextMass,
                  });
                }}
                options={SOLDER_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
                className="mt-1"
              />
            </div>
            <div>
              <label className="eyebrow block" htmlFor={`${idPrefix}-solder-mg`}>Solder mass (mg)</label>
              <input
                id={`${idPrefix}-solder-mg`}
                type="number"
                min={0}
                value={value.solderMg}
                onChange={(e) => onChange({ ...value, solderMg: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })}
                className={INPUT_CLS}
              />
            </div>
          </div>

          {kdmBlocked && (
            <div
              role="alert"
              data-testid={`${idPrefix}-kdm-alert`}
              className="flex items-start gap-2 rounded-[10px] border border-[var(--danger)]/50 bg-[var(--danger-bg)] p-2.5 text-xs font-medium text-[var(--danger-text)]"
            >
              <ShieldAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                BIS IS 1417 &amp; IS 3095 ban Cadmium (KDM) solder on hallmark grades ({fineness} ppt) due to toxic 767°C fumes. Switch to KDM-free Zn/In solder or non-BIS old-gold melt intake.
              </span>
            </div>
          )}

          {deductionsExceed && (
            <div
              role="alert"
              data-testid={`${idPrefix}-deduction-alert`}
              className="flex items-start gap-2 rounded-[10px] border border-[var(--danger)]/50 bg-[var(--danger-bg)] p-2.5 text-xs font-medium text-[var(--danger-text)]"
            >
              <ShieldAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Non-gold deductions ({formatGrams(totalDeductions)}) cannot equal or exceed captured gross weight ({formatGrams(grossMg ?? 0)}).
              </span>
            </div>
          )}

          {!kdmBlocked && !deductionsExceed && (
            <div
              data-testid={`${idPrefix}-solder-preview`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--card)] px-3 py-2 text-xs"
            >
              <span className="text-[var(--ink-3)]">
                Net gold: <strong className="num font-mono text-[var(--fg)]">{formatGrams(netGoldMg)}</strong>
              </span>
              <span className="num font-mono text-[var(--tola-gold-ink)]">
                {audit.dilutionDeltaPpt < 0
                  ? `Predicted melt: ${audit.predictedMeltPpt}‰ (${audit.dilutionDeltaPpt} ppt expected solder dilution — NOT theft)`
                  : `Predicted melt: ${audit.predictedMeltPpt}‰ (0 ppt dilution)`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
