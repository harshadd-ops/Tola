import { Check, Minus, X } from "lucide-react";
import { VelvetCard } from "@/components/ui";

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
    tag: "Two-sided architecture",
    title: "Shared receipt, not owner-only",
    detail:
      "Every jewellery ERP gives only the shop owner a login. Tola gives both the jeweller and the karigar the exact same confirmed receipt — eliminating month-end friction without policing.",
  },
  {
    index: "02",
    tag: "Metallurgy native",
    title: "Built for real gold counters",
    detail:
      "Unlike general rupee ledgers like Khatabook, Tola speaks 22K-to-999 fine gold, wastage norms, scrap returns, weighing scales, and CGST Rule 55 transit challans out of the box.",
  },
  {
    index: "03",
    tag: "Compounding credit file",
    title: "Everyday khata becomes proof",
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
      className={`inline-flex items-center gap-2 text-[13px] leading-snug ${
        highlight
          ? "font-semibold text-[var(--fg)]"
          : level === "no"
            ? "text-[var(--ink-3)]"
            : "text-[var(--fg-2)]"
      }`}
    >
      {level === "yes" ? (
        <Check
          className={`size-4 shrink-0 ${highlight ? "text-[var(--paccha-text)]" : "text-[var(--tola-gold-ink)]"}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : level === "partial" ? (
        <Minus className="size-4 shrink-0 text-[var(--ink-3)]" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <X className="size-4 shrink-0 text-[var(--ink-3)]" strokeWidth={1.75} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

/**
 * Clean CRED-minimalist comparison table: tonal hierarchy & neutral 1px hairlines,
 * zero colored box borders or yellow background fills.
 */
export function CompetitorComparison() {
  return (
    <div className="flex flex-col gap-6" data-testid="competitor-comparison">
      {/* Desktop table (>= 768px) */}
      <VelvetCard variant="default" padding="none" className="hidden overflow-clip md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              How Tola compares with paper notebooks, owner-only jewellery ERPs, and general rupee ledgers
            </caption>
            <thead>
              <tr className="border-b border-[var(--hairline-strong)] bg-[var(--card-2)]">
                <th scope="col" className="px-5 py-4 text-[12.5px] font-semibold text-[var(--ink-3)]">
                  What matters on the shop floor
                </th>
                <th scope="col" className="px-4 py-4 text-[12.5px] font-semibold text-[var(--ink-3)]">
                  Paper / WhatsApp
                </th>
                <th scope="col" className="px-4 py-4 text-[12.5px] font-semibold text-[var(--ink-3)]">
                  Jewellery ERPs
                  <span className="mt-0.5 block text-[11.5px] font-normal text-[var(--ink-3)]">
                    Marg, Jwelly, Online Munim
                  </span>
                </th>
                <th scope="col" className="px-4 py-4 text-[12.5px] font-semibold text-[var(--ink-3)]">
                  Khatabook / OkCredit
                </th>
                <th
                  scope="col"
                  className="border-l border-[var(--hairline-strong)] bg-[var(--card-3)] px-5 py-4 text-[13px] font-bold text-[var(--fg)]"
                >
                  Tola
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {ROWS.map((row) => (
                <tr key={row.feature} className="transition-colors hover:bg-[var(--card-2)]/50">
                  <th scope="row" className="px-5 py-4 align-middle text-[13.5px] font-medium text-[var(--fg)]">
                    {row.feature}
                  </th>
                  <td className="px-4 py-4 align-middle">
                    <CellBadge {...row.paper} />
                  </td>
                  <td className="px-4 py-4 align-middle">
                    <CellBadge {...row.erp} />
                  </td>
                  <td className="px-4 py-4 align-middle">
                    <CellBadge {...row.khata} />
                  </td>
                  <td className="border-l border-[var(--hairline-strong)] bg-[var(--card-2)] px-5 py-4 align-middle">
                    <CellBadge {...row.tola} highlight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </VelvetCard>

      {/* Mobile stacked cards (< 768px) */}
      <div className="flex flex-col gap-3 md:hidden">
        {ROWS.map((row) => (
          <VelvetCard key={row.feature} variant="default" padding="sm">
            <p className="text-[14px] leading-snug font-semibold text-[var(--fg)]">{row.feature}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--hairline)] pt-3">
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-[var(--ink-3)]">Paper / WhatsApp</p>
                <div className="mt-1">
                  <CellBadge {...row.paper} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-[var(--ink-3)]">Jewellery ERPs</p>
                <div className="mt-1">
                  <CellBadge {...row.erp} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-[var(--ink-3)]">Khatabook</p>
                <div className="mt-1">
                  <CellBadge {...row.khata} />
                </div>
              </div>
              <div className="min-w-0 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2.5 py-2">
                <p className="text-[11.5px] font-bold text-[var(--fg)]">Tola</p>
                <div className="mt-1">
                  <CellBadge {...row.tola} highlight />
                </div>
              </div>
            </div>
          </VelvetCard>
        ))}
      </div>

      {/* 3 crisp differentiator cards — zero colored borders or repetitive badge spam */}
      <div className="grid gap-4 md:grid-cols-3">
        {DIFFERENTIATORS.map((item) => (
          <VelvetCard key={item.index} variant="default" padding="md" className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
              <span className="num font-mono text-xs font-bold text-[var(--tola-gold-ink)]">{item.index}</span>
              <span className="text-[12px] font-medium text-[var(--ink-3)]">{item.tag}</span>
            </div>
            <h3 className="text-[16px] leading-[1.35] font-semibold text-[var(--fg)]">{item.title}</h3>
            <p className="text-[13.5px] leading-[1.6] text-[var(--fg-2)]">{item.detail}</p>
          </VelvetCard>
        ))}
      </div>
    </div>
  );
}
