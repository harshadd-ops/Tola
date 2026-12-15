import { fineMg, formatGrams, formatSignedGrams, formatTola, type WeightDisplayUnit } from "@/lib/units";

type Size = "sm" | "md" | "lg" | "xl" | "phone";

const SIZE: Record<Size, string> = {
  sm: "text-sm font-semibold",
  md: "text-lg font-bold",
  lg: "text-[1.75rem] font-bold tracking-[-0.02em]",
  xl: "text-[clamp(2.5rem,4vw,3.5rem)] font-extrabold tracking-[-0.03em]",
  phone: "text-[2.625rem] font-extrabold tracking-[-0.03em]",
};

/**
 * A gram/tola figure (DESIGN §7): JetBrains Mono, tabular slashed-zero, three decimals from integer milligrams.
 * "Computed, not AI": every figure comes from ledger-core on the server.
 */
export function Gram({
  mg,
  size = "md",
  signed = false,
  unit = "g",
  fine,
  fineMgValue,
  tone,
  strike = false,
  className = "",
}: {
  mg: number;
  size?: Size;
  signed?: boolean;
  /** Pure read-only display unit (`g` metric or `tola` = 11.664 g statutory). Underlying `mg` never mutates. */
  unit?: WeightDisplayUnit;
  /** Show the fine-gold line under the figure, from this fineness (‰). */
  fine?: number;
  /** Pure gold already summed by the server (mixed purities). Takes priority over `fine`. */
  fineMgValue?: number;
  tone?: "flag" | "ok" | "muted" | "gold" | "danger";
  /** Superseded figure: kept visible, struck through, never deleted (F-06). */
  strike?: boolean;
  className?: string;
}) {
  const color =
    tone === "flag"
      ? "text-[var(--orange-sunshine)]"
      : tone === "ok"
        ? "text-[var(--paccha-text)]"
        : tone === "gold"
          ? "text-[var(--tola-gold-ink)]"
          : tone === "danger"
            ? "text-[var(--danger-text)]"
            : tone === "muted"
              ? "text-[var(--ink-3)]"
              : "text-[var(--fg)]";

  const isTola = unit === "tola";
  const text = isTola
    ? formatTola(mg, false)
    : signed
      ? formatSignedGrams(mg, false)
      : formatGrams(mg, false);
  const unitSuffix = isTola ? "tola" : "g";

  return (
    <span className={`inline-flex flex-col ${className}`}>
      <span
        className={`t-metric num whitespace-nowrap ${SIZE[size]} ${color} ${strike ? "line-through decoration-1 opacity-60" : ""}`}
        title={isTola ? "Statutory Tola (11.664 g exact) · canonical ledger stored in integer mg" : "Computed by ledger-core, not AI"}
        data-tabular="true"
      >
        {text}
        <span className="ml-[0.18em] text-[0.58em] font-semibold text-[var(--ink-3)]">{unitSuffix}</span>
      </span>
      {isTola && (
        <span className="num mt-0.5 font-mono text-[11px] text-[var(--ink-3)]">
          {formatGrams(mg)} metric (1 tola = 11.664 g)
        </span>
      )}
      {(fineMgValue !== undefined || fine !== undefined) && (
        <span className="num mt-1 font-mono text-xs font-medium text-[var(--tola-gold-ink)]">
          {formatGrams(fineMgValue ?? fineMg(mg, fine ?? 916), false)} g fine
        </span>
      )}
    </span>
  );
}
