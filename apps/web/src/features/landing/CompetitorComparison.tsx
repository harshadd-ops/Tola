import { Check, Minus, X } from "lucide-react";
import { StatusPill, VelvetCard } from "@/components/ui";

type SupportLevel = "yes" | "partial" | "no";

interface ComparisonRow {
  feature: string;
  paper: { level: SupportLevel; label: string };
  erp: { level: SupportLevel; label: string };
  khata: { level: SupportLevel; label: string };
  tola: { level: SupportLevel; label: string };
}

const ROWS: readonly ComparisonRow[] = [
  {
    feature: "Built for gold (grams, 22K/999 fine, wastage, scrap)",
    paper: { level: "partial", label: "Manual math" },
    erp: { level: "yes", label: "Yes" },
    khata: { level: "no", label: "Rupees only" },
    tola: { level: "yes", label: "100% automatic" },
  },
  {
    feature: "Reads directly from weighing scale (zero typing)",
    paper: { level: "no", label: "Handwritten" },
    erp: { level: "partial", label: "Rare / complex" },
    khata: { level: "no", label: "No" },
    tola: { level: "yes", label: "10-sec lock" },
  },
  {
    feature: "Instant GST Rule 55 transit slip & CA ITC-04 export",
    paper: { level: "partial", label: "Paper slips" },
    erp: { level: "partial", label: "Desktop only" },
    khata: { level: "no", label: "No" },
    tola: { level: "yes", label: "1-click QR + PDF" },
  },
  {
    feature: "Karigar gets his own copy & voice confirmation",
    paper: { level: "no", label: "Shop book only" },
    erp: { level: "no", label: "Owner-only login" },
    khata: { level: "partial", label: "SMS only (₹)" },
    tola: { level: "yes", label: "Free forever" },
  },
  {
    feature: "Builds bank-ready Karigar Work Passport",
    paper: { level: "no", label: "No" },
    erp: { level: "no", label: "No" },
    khata: { level: "no", label: "No" },
    tola: { level: "yes", label: "Consented proof" },
  },
  {
    feature: "Monthly cost for an 8-karigar shop",
    paper: { level: "partial", label: "₹0 + hours lost" },
    erp: { level: "no", label: "₹12k–₹75k+ / yr" },
    khata: { level: "partial", label: "Free / paid" },
    tola: { level: "yes", label: "₹79–₹99 / active karigar" },
  },
] as const;

const DIFFERENTIATORS = [
  {
    index: "01",
    title: "Two-sided, not owner-only",
    detail:
      "Every jewellery ERP gives only the shop owner a login. Tola gives both the jeweller and the karigar the exact same confirmed receipt — eliminating month-end friction without policing.",
  },
  {
    index: "02",
    title: "Built for real gold counters",
    detail:
      "Unlike general rupee ledgers like Khatabook, Tola speaks 22K-to-999 fine gold, wastage norms, scrap returns, weighing scales, and CGST Rule 55 transit challans out of the box.",
  },
  {
    index: "03",
    title: "Everyday khata becomes a credit file",
    detail:
      "Every karigar works for 2–4 shops. Normal daily confirmations quietly compound into a verified Work Passport that helps him unlock 5% PM Vishwakarma and co-op bank loans.",
  },
] as const;

function CellBadge({
  level,
  label,
  highlight = false,
}: {
  level: SupportLevel;
  label: string;
  highlight?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12.5px] leading-snug ${
        highlight
          ? "font-semibold text-[var(--fg)]"
          : level === "no"
            ? "text-[var(--ink-3)]"
            : "text-[var(--fg-2)]"
      }`}
    >
      {level === "yes" ? (
        <Check
          className={`size-3.5 shrink-0 ${highlight ? "text-[var(--paccha-text)]" : "text-[var(--tola-gold-ink)]"}`}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      ) : level === "partial" ? (
        <Minus className="size-3.5 shrink-0 text-[var(--ink-3)]" strokeWidth={2} aria-hidden="true" />
      ) : (
        <X className="size-3.5 shrink-0 text-[var(--ink-3)]" strokeWidth={2} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

/**
 * Plain-English competitive whitespace section: Paper vs Owner-Only ERPs vs Khatabook vs Tola.
 * Renders stacked cards on narrow screens (<768px) and a crisp comparison table on desktop so
 * viewports down to 320px never trigger horizontal overflow.
 */
export function CompetitorComparison() {
  return (
    <div className="flex flex-col gap-6" data-testid="competitor-comparison">
      {/* Desktop table (>= 768px) */}
      <VelvetCard variant="raised" padding="none" className="hidden overflow-clip md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              How Tola compares with paper notebooks, owner-only jewellery ERPs, and general rupee ledgers
            </caption>
            <thead>
              <tr className="border-b border-[var(--hairline-strong)] bg-[var(--card-2)]">
                <th scope="col" className="px-5 py-4 text-xs font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  What matters on the shop floor
                </th>
                <th scope="col" className="px-4 py-4 text-xs font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Paper / WhatsApp
                </th>
                <th scope="col" className="px-4 py-4 text-xs font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Jewellery ERPs
                  <span className="mt-0.5 block font-normal tracking-normal text-[11px] normal-case text-[var(--ink-3)]">
                    Marg, Jwelly, Online Munim
                  </span>
                </th>
                <th scope="col" className="px-4 py-4 text-xs font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Khatabook / OkCredit
                </th>
                <th
                  scope="col"
                  className="border-l border-[var(--gold-hairline)] bg-[var(--gold-bg)] px-5 py-4 text-xs font-bold tracking-[0.08em] text-[var(--tola-gold-ink)] uppercase"
                >
                  Tola
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {ROWS.map((row) => (
                <tr key={row.feature} className="transition-colors hover:bg-[var(--card-2)]/60">
                  <th scope="row" className="px-5 py-3.5 text-[13.5px] font-medium text-[var(--fg)]">
                    {row.feature}
                  </th>
                  <td className="px-4 py-3.5">
                    <CellBadge {...row.paper} />
                  </td>
                  <td className="px-4 py-3.5">
                    <CellBadge {...row.erp} />
                  </td>
                  <td className="px-4 py-3.5">
                    <CellBadge {...row.khata} />
                  </td>
                  <td className="border-l border-[var(--gold-hairline)] bg-[var(--gold-bg)]/55 px-5 py-3.5">
                    <CellBadge {...row.tola} highlight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </VelvetCard>

      {/* Mobile stacked cards (< 768px — guaranteed zero horizontal overflow at 320px/360px/390px) */}
      <div className="flex flex-col gap-3 md:hidden">
        {ROWS.map((row) => (
          <VelvetCard key={row.feature} variant="raised" padding="sm">
            <p className="text-[13.5px] font-semibold text-[var(--fg)]">{row.feature}</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[var(--hairline)] pt-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Paper
                </p>
                <div className="mt-1">
                  <CellBadge {...row.paper} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Jewellery ERPs
                </p>
                <div className="mt-1">
                  <CellBadge {...row.erp} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Khatabook
                </p>
                <div className="mt-1">
                  <CellBadge {...row.khata} />
                </div>
              </div>
              <div className="min-w-0 rounded-xl border border-[var(--gold-hairline)] bg-[var(--gold-bg)] px-2.5 py-1.5">
                <p className="font-mono text-[10px] font-bold tracking-[0.08em] text-[var(--tola-gold-ink)] uppercase">
                  Tola
                </p>
                <div className="mt-1">
                  <CellBadge {...row.tola} highlight />
                </div>
              </div>
            </div>
          </VelvetCard>
        ))}
      </div>

      {/* 3 crisp differentiator pillars */}
      <div className="grid gap-4 md:grid-cols-3">
        {DIFFERENTIATORS.map((item) => (
          <VelvetCard key={item.index} variant="default" padding="md" className="flex min-w-0 flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="num font-mono text-xs font-bold text-[var(--tola-gold-ink)]">{item.index}</span>
              <StatusPill tone="neutral">WHY TOLA</StatusPill>
            </div>
            <h3 className="text-[16px] leading-snug font-semibold text-[var(--fg)]">{item.title}</h3>
            <p className="text-[13.5px] leading-relaxed text-[var(--fg-2)]">{item.detail}</p>
          </VelvetCard>
        ))}
      </div>
    </div>
  );
}
