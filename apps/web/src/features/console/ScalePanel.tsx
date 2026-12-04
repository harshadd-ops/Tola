"use client";

import { useEffect } from "react";
import { CircleCheckFill, PlugConnection, ScalesBalanced } from "@gravity-ui/icons";
import { SimChip } from "@/components/tola/Chips";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { useSimulatedScale } from "@/features/scale/useSimulatedScale";
import { useWebSerialScale } from "@/features/scale/useWebSerialScale";
import { fineMg, formatGrams } from "@/lib/units";
import { useScaleStore } from "@/stores/scale";

/**
 * F-01 Precision ZPLP-1 Vault Balance Instrument.
 * The figure comes from the scale and is never typed (EC-2: three readings within 10 mg over 1.5 s
 * before Capture unlocks). Simulated by default; a USB balance works through Web Serial.
 */
export function ScalePanel({
  targetMg,
  what,
  capturedMg,
  onCapture,
  cue,
  testId = "scale",
}: {
  targetMg: number;
  /** What sits on the pan, e.g. "40.000 g 22K bar". */
  what: string;
  /** Set once this reading is part of the record (from the server, or from this beat). */
  capturedMg: number | null;
  onCapture: (mg: number) => void;
  cue: boolean;
  testId?: string;
}) {
  const { currentMg, stable, source, resetScale } = useScaleStore();
  const { dropOnPan, running } = useSimulatedScale(targetMg);
  const serial = useWebSerialScale();

  useEffect(() => {
    resetScale();
  }, [resetScale, targetMg]);

  const locked = capturedMg !== null;
  const shownMg = locked ? capturedMg : currentMg;
  const onPan = shownMg > 0;
  const settling = onPan && !stable && !locked;
  const status = locked ? "Captured" : !onPan ? "Pan empty" : stable ? "Stable" : "Settling";
  const statusTone = locked || stable ? "sealed" : settling ? "live" : "neutral";
  const gramsText = formatGrams(shownMg, false);
  const fineText = onPan ? `${formatGrams(fineMg(shownMg, 916), false)} g fine` : null;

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
          {source === "serial" ? (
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
            <span className="num text-[var(--ink-3)]">916 ppt</span>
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
        <div className="mt-5 flex flex-wrap items-center gap-3">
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
