"use client";

import { useEffect, useId, useState } from "react";
import { CircleCheckFill, Keyboard, PlugConnection, ScalesBalanced } from "@gravity-ui/icons";
import { SimChip } from "@/components/tola/Chips";
import { NeoButton, SegmentedControl, StatusPill, VelvetCard } from "@/components/ui";
import { useSimulatedScale } from "@/features/scale/useSimulatedScale";
import { useWebSerialScale } from "@/features/scale/useWebSerialScale";
import { fineMg, formatGrams, parseGramsToMg } from "@/lib/units";
import { useScaleStore } from "@/stores/scale";

/** Largest weight a jeweller may type in one entry (10 kg), to catch a slipped decimal point. */
const MAX_TYPED_MG = 10_000_000;

type EntryMode = "scale" | "type";

const ENTRY_MODE_OPTIONS = [
  { value: "scale", label: "Read scale" },
  { value: "type", label: "Type weight" },
] as const;

/**
 * F-01 weighing panel. Two ways to get the figure:
 * - "Read scale": a stable reading (EC-2: three readings within 10 mg over 1.5 s before Capture
 *   unlocks). Simulated by default; a USB balance works through Web Serial.
 * - "Type weight": the jeweller types what the scale display shows. The karigar hears it read back
 *   and must co-sign before anything is recorded, which is the check on a typed figure.
 * The typed string is parsed to integer mg with string slicing only (no floats).
 */
export function ScalePanel({
  targetMg,
  what,
  capturedMg,
  onCapture,
  cue,
  testId = "scale",
  requiredMg,
  fineness = 916,
}: {
  targetMg: number;
  /** What sits on the pan, e.g. "40.000 g 22K bar". */
  what: string;
  /** Set once this reading is part of the record (from the server, or from this beat). */
  capturedMg: number | null;
  onCapture: (mg: number) => void;
  cue: boolean;
  testId?: string;
  /**
   * Scripted demo only: a typed weight must equal this figure, so the fixed story numbers
   * (Order #14) cannot drift.
   */
  requiredMg?: number;
  /** Purity of the gold on the pan (ppt), for the pure-gold line. */
  fineness?: number;
}) {
  const { currentMg, stable, source, resetScale, setSource, setTypedReading } = useScaleStore();
  const { dropOnPan, running } = useSimulatedScale(targetMg);
  const serial = useWebSerialScale();
  const [mode, setMode] = useState<EntryMode>("scale");
  const [typed, setTyped] = useState("");
  const [typedError, setTypedError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = `${inputId}-error`;

  useEffect(() => {
    resetScale();
    setTyped("");
    setTypedError(null);
  }, [resetScale, targetMg]);

  const switchMode = (next: EntryMode) => {
    setMode(next);
    setTypedError(null);
    if (next === "scale" && useScaleStore.getState().source === "manual") {
      setSource("simulated");
    } else {
      resetScale();
    }
  };

  const submitTyped = () => {
    let mg: number;
    try {
      mg = parseGramsToMg(typed);
    } catch {
      setTypedError("Enter grams with up to 3 decimals, e.g. 40.000");
      return;
    }
    if (mg <= 0) {
      setTypedError("Weight must be more than 0 g");
      return;
    }
    if (mg > MAX_TYPED_MG) {
      setTypedError("That is over 10 kg. Check the decimal point.");
      return;
    }
    if (requiredMg !== undefined && mg !== requiredMg) {
      setTypedError(`This demo story uses ${formatGrams(requiredMg)}. Type that to continue.`);
      return;
    }
    setTypedError(null);
    setTypedReading(mg);
    onCapture(mg);
  };

  const locked = capturedMg !== null;
  const shownMg = locked ? capturedMg : currentMg;
  const onPan = shownMg > 0;
  const settling = onPan && !stable && !locked;
  const typing = mode === "type";
  const status = locked
    ? typing
      ? "Typed"
      : "Captured"
    : typing
      ? "Enter weight"
      : !onPan
        ? "Pan empty"
        : stable
          ? "Stable"
          : "Settling";
  const statusTone = locked || stable ? "sealed" : settling ? "live" : "neutral";
  const gramsText = formatGrams(shownMg, false);
  const fineText = onPan ? `${formatGrams(fineMg(shownMg, fineness), false)} g fine` : null;

  return (
    <VelvetCard
      variant="grid"
      padding="md"
      className="bg-[var(--card-2)]"
      data-testid={testId}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">ZPLP-1 Precision Balance</span>
        <div className="flex flex-wrap items-center gap-2">
          {typing ? (
            <StatusPill tone="neutral">Typed · karigar confirms</StatusPill>
          ) : source === "serial" ? (
            <StatusPill tone="sealed">Serial balance</StatusPill>
          ) : (
            <SimChip>Simulated scale</SimChip>
          )}
          <StatusPill
            tone={statusTone}
            pulse={settling}
            data-testid={`${testId}-status`}
          >
            {locked && <CircleCheckFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />}
            {status}
          </StatusPill>
        </div>
      </div>

      <div className="mt-6 flex min-h-[92px] items-end justify-between gap-4">
        <div
          className={`min-w-0 transition-opacity duration-200 ${settling ? "opacity-65" : "opacity-100"}`}
          data-testid={`${testId}-readout`}
        >
          <p
            className="t-num-xl font-mono text-[var(--fg)]"
            title="Computed by ledger-core, not AI"
          >
            <span>{gramsText}</span>
            <span className="ml-1.5 text-[0.45em] font-semibold text-[var(--ink-3)]">g</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
            <span className="num text-[var(--ink-3)]">{shownMg.toLocaleString("en-IN")} mg</span>
            <span className="text-[var(--dim)]" aria-hidden="true">·</span>
            <span className="num text-[var(--ink-3)]">{fineness} ppt</span>
            {fineText && (
              <>
                <span className="text-[var(--dim)]" aria-hidden="true">·</span>
                <span className="num font-semibold text-[var(--tola-gold-ink)]">{fineText}</span>
              </>
            )}
          </div>
        </div>
        <div
          className="hidden size-12 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--card)] text-[var(--tola-gold-ink)] sm:flex"
          aria-hidden="true"
        >
          <ScalesBalanced width={22} height={22} />
        </div>
      </div>

      <div
        className={`mt-5 h-[2px] w-full transition-colors duration-300 ${
          locked || stable ? "bg-[var(--tola-gold)]" : "bg-[var(--hairline-strong)]"
        }`}
        aria-hidden="true"
      />

      {!locked && (
        <div className="mt-5">
          <SegmentedControl
            ariaLabel="How to enter the weight"
            size="sm"
            options={ENTRY_MODE_OPTIONS}
            value={mode}
            onChange={switchMode}
            data-testid={`${testId}-mode`}
          />
        </div>
      )}

      {!locked && typing && (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            submitTyped();
          }}
        >
          <label htmlFor={inputId} className="eyebrow block">
            Weight shown on the scale
          </label>
          <div className="mt-1.5 flex flex-wrap items-stretch gap-3">
            <div className="relative min-w-[10rem] flex-1">
              <input
                id={inputId}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                placeholder={formatGrams(targetMg, false)}
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  if (typedError) setTypedError(null);
                }}
                aria-invalid={typedError !== null}
                aria-describedby={typedError ? errorId : undefined}
                className="num h-12 w-full rounded-[12px] border border-[var(--pop-border)] bg-[var(--card)] pr-9 pl-3.5 font-mono text-base text-[var(--fg)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--neo-paccha)]"
                data-testid={`${testId}-typed-input`}
              />
              <span
                className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-mono text-sm text-[var(--ink-3)]"
                aria-hidden="true"
              >
                g
              </span>
            </div>
            <NeoButton
              type="submit"
              variant="gold"
              size="sm"
              disabled={typed.trim() === ""}
              className={cue ? "cue" : undefined}
              iconLeft={<Keyboard width={14} height={14} />}
              data-testid={`${testId}-typed-use`}
            >
              Use this weight
            </NeoButton>
          </div>
          {typedError ? (
            <p id={errorId} role="alert" className="mt-2 text-xs text-[var(--variance-flag)]">
              {typedError}
            </p>
          ) : (
            <p className="mt-2 text-xs text-[var(--ink-3)]">
              The karigar hears this weight on his phone and must confirm it before it is recorded.
            </p>
          )}
        </form>
      )}

      {!locked && !typing && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <NeoButton
            variant="white"
            size="sm"
            onClick={() => dropOnPan(targetMg)}
            disabled={running}
            className={cue && !onPan ? "cue" : undefined}
            data-testid={`${testId}-place`}
          >
            Place {what}
          </NeoButton>
          <NeoButton
            variant="gold"
            size="sm"
            disabled={!stable}
            onClick={() => onCapture(currentMg)}
            className={cue && stable ? "cue" : undefined}
            data-testid={`${testId}-capture`}
          >
            Capture reading
          </NeoButton>
          <NeoButton
            variant="ghost"
            size="sm"
            onClick={() => void serial.connectSerial()}
            className="sm:ml-auto"
            iconLeft={<PlugConnection width={14} height={14} />}
          >
            USB balance
          </NeoButton>
        </div>
      )}
      {serial.error && <p className="mt-3 text-xs text-[var(--ink-3)]">{serial.error}</p>}
    </VelvetCard>
  );
}
