"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw, ShieldCheck } from "lucide-react";
import { NeoButton, SegmentedControl, StatusPill, VelvetCard } from "@/components/ui";
import { formatGrams, formatInr } from "@/lib/units";

interface GoldRateDto {
  source: string;
  benchmark_date: string;
  ibja_999_prev_paise_g: number;
  ibja_999_30d_avg_paise_g: number;
  rbi_para17_paise_g: number;
  local_bhav_override_paise_g: number | null;
  active_rate_paise_g: number;
}

interface WipShieldDto {
  shop_id: string;
  shop_name: string;
  gold_rate: GoldRateDto;
  open_orders_count: number;
  signed_custody_orders_count: number;
  open_gross_mg: number;
  non_gold_deductions_mg: number;
  open_fine_mg: number;
  gml_270d_eligible_fine_mg: number;
  metal_for_metal_count: number;
  metal_for_metal_fine_mg: number;
  rupee_rate_lock_count: number;
  rupee_rate_lock_fine_mg: number;
  shock_bps: number;
  rbi_benchmark_paise_per_g: number;
  intrinsic_value_paise: number;
  stressed_value_paise: number;
  stress_delta_paise: number;
  bank_cc_dp_65_paise: number;
  rbi_ltv_75_ceiling_paise: number;
}

const SHOCK_OPTIONS = [
  { value: "0", label: "Live (0%)" },
  { value: "500", label: "−5% drop" },
  { value: "1000", label: "−10% drop" },
] as const;

export function WipInventoryShieldCard({
  shopId = "shop-shetty",
  refreshKey = 0,
}: {
  shopId?: string;
  refreshKey?: number;
}) {
  const [shockBps, setShockBps] = useState(0);
  const [data, setData] = useState<WipShieldDto | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [rateMsg, setRateMsg] = useState<string | null>(null);
  const [editingBhav, setEditingBhav] = useState(false);
  const [bhavInputInr10g, setBhavInputInr10g] = useState("");
  const [savingBhav, setSavingBhav] = useState(false);

  const loadShield = useCallback(
    async (bps: number) => {
      try {
        const res = await fetch(
          `/v1/shops/${encodeURIComponent(shopId)}/inventory-ltv-shield?shock_bps=${bps}`,
        );
        if (res.ok) {
          const next = (await res.json()) as WipShieldDto;
          setData(next);
          setBhavInputInr10g(String(Math.round((next.gold_rate.active_rate_paise_g * 10) / 100)));
        }
      } catch {
        // Keep last loaded state cleanly
      }
    },
    [shopId],
  );

  useEffect(() => {
    void loadShield(shockBps);
  }, [loadShield, shockBps, refreshKey]);

  const handleRefreshIbja = async () => {
    setRefreshing(true);
    setRateMsg(null);
    try {
      const res = await fetch(`/v1/shops/${encodeURIComponent(shopId)}/gold-rate/refresh`, {
        method: "POST",
      });
      if (res.ok) {
        const body = (await res.json()) as { message?: string };
        setRateMsg(body.message ?? "Benchmark checked.");
        await loadShield(shockBps);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveBhav = async (clearOverride = false) => {
    setSavingBhav(true);
    setRateMsg(null);
    try {
      const rate10gInr = Math.trunc(Number(bhavInputInr10g));
      const ratePaisePerG = clearOverride ? null : rate10gInr * 10;
      const res = await fetch(`/v1/shops/${encodeURIComponent(shopId)}/gold-rate/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rate_paise_per_g: ratePaisePerG }),
      });
      if (res.ok) {
        setEditingBhav(false);
        setRateMsg(clearOverride ? "Reset to official IBJA benchmark." : "Applied local sarafa bhav.");
        await loadShield(shockBps);
      } else {
        setRateMsg("Enter a valid 10g gold rate between ₹10,000 and ₹5,00,000.");
      }
    } finally {
      setSavingBhav(false);
    }
  };

  if (!data) {
    return null;
  }

  const rate10gPaise = data.gold_rate.active_rate_paise_g * 10;
  const sourceLabel =
    data.gold_rate.source === "local_bhav_override"
      ? "LOCAL BHAV"
      : data.gold_rate.source === "ibja_live"
        ? "IBJA LIVE"
        : `IBJA CACHED · ${data.gold_rate.benchmark_date}`;

  return (
    <VelvetCard
      as="section"
      variant="raised"
      padding="md"
      className="mt-7 flex flex-col gap-4"
      aria-label="Live WIP Inventory Valuation and Bank Audit Shield"
      data-testid="wip-inventory-shield-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">VOLATILE WIP VALUATION &amp; BANK AUDIT SHIELD</span>
            <StatusPill tone={data.gold_rate.source === "local_bhav_override" ? "gold" : "sealed"} data-testid="wip-rate-source">
              {sourceLabel}
            </StatusPill>
          </div>
          <p className="mt-1 text-sm text-[var(--ink-3)]">
            Net pure-gold karigar WIP (stripped of stones, lac &amp; dori) valued at RBI Para 17 benchmark for Bank CC Drawing Power &amp; 270-day GML audits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="num rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--fg)]" data-testid="wip-active-rate">
            24K 999: {formatInr(rate10gPaise, false)}/10g
          </span>
          <NeoButton
            size="sm"
            variant="ghost"
            disabled={refreshing}
            onClick={() => void handleRefreshIbja()}
            iconLeft={<RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />}
            data-testid="wip-refresh-ibja"
          >
            {refreshing ? "Checking…" : "Refresh IBJA"}
          </NeoButton>
          <NeoButton
            size="sm"
            variant="ghost"
            onClick={() => setEditingBhav((v) => !v)}
            data-testid="wip-edit-bhav-toggle"
          >
            {editingBhav ? "Cancel" : "Local bhav"}
          </NeoButton>
        </div>
      </div>

      {editingBhav && (
        <div
          className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-3 text-xs"
          data-testid="wip-bhav-editor"
        >
          <label className="eyebrow" htmlFor="wip-bhav-input">Local 24K rate (₹ / 10g)</label>
          <input
            id="wip-bhav-input"
            type="number"
            min={10000}
            max={500000}
            value={bhavInputInr10g}
            onChange={(e) => setBhavInputInr10g(e.target.value)}
            className="h-9 w-32 rounded-[8px] border border-[var(--pop-border)] bg-[var(--card)] px-2.5 num font-mono text-sm text-[var(--fg)]"
          />
          <NeoButton
            size="sm"
            variant="gold"
            disabled={savingBhav}
            onClick={() => void handleSaveBhav(false)}
            data-testid="wip-bhav-save"
          >
            Apply bhav
          </NeoButton>
          {data.gold_rate.local_bhav_override_paise_g !== null && (
            <NeoButton
              size="sm"
              variant="ghost"
              disabled={savingBhav}
              onClick={() => void handleSaveBhav(true)}
              data-testid="wip-bhav-reset"
            >
              Reset to IBJA
            </NeoButton>
          )}
        </div>
      )}

      {rateMsg && (
        <p className="font-mono text-xs text-[var(--tola-gold-ink)]" data-testid="wip-rate-message">
          {rateMsg}
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--card-2)] p-3.5">
          <p className="eyebrow">NET PURE GOLD WIP · PARA 17</p>
          <p className="num mt-1.5 font-mono text-xl font-extrabold text-[var(--tola-gold-ink)]" data-testid="wip-stressed-value">
            {formatInr(data.stressed_value_paise, false)}
          </p>
          <p className="num mt-1 font-mono text-xs text-[var(--fg-2)]">
            {formatGrams(data.open_fine_mg)} fine · −{formatGrams(data.non_gold_deductions_mg)} non-gold
          </p>
          {data.shock_bps > 0 && (
            <p className="num mt-0.5 font-mono text-[11px] text-[var(--danger-text)]" data-testid="wip-stress-delta">
              {formatInr(data.stress_delta_paise, false)} under −{data.shock_bps / 100}% shock
            </p>
          )}
        </div>

        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--card-2)] p-3.5">
          <p className="eyebrow">CONTRACT EXPOSURE SPLIT</p>
          <p className="mt-1.5 text-sm font-bold text-[var(--fg)]" data-testid="wip-contract-split">
            {data.metal_for_metal_count} Metal-for-Metal · {data.rupee_rate_lock_count} Rate-Lock
          </p>
          <p className="num mt-1 font-mono text-xs text-[var(--ink-3)]">
            Price-neutral: {formatGrams(data.metal_for_metal_fine_mg)} fine
          </p>
          <p className="num mt-0.5 font-mono text-xs text-[var(--fg-2)]">
            Watch margin: {formatGrams(data.rupee_rate_lock_fine_mg)} fine
          </p>
        </div>

        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--card-2)] p-3.5">
          <p className="eyebrow">BANK CC DP (65%) &amp; 270D GML</p>
          <p className="num mt-1.5 font-mono text-xl font-extrabold text-[var(--paccha-text)]" data-testid="wip-bank-dp">
            {formatInr(data.bank_cc_dp_65_paise, false)}
          </p>
          <p className="num mt-1 font-mono text-xs text-[var(--ink-3)]">
            RBI 75% cap: {formatInr(data.rbi_ltv_75_ceiling_paise, false)}
          </p>
          <p className="num mt-0.5 font-mono text-xs text-[var(--fg-2)]">
            {data.signed_custody_orders_count}/{data.open_orders_count} orders dual-signed for GML
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">Price-drop stress test</span>
          <SegmentedControl
            ariaLabel="Gold price-drop stress test"
            size="sm"
            value={String(shockBps)}
            onChange={(v) => setShockBps(Number(v))}
            options={SHOCK_OPTIONS}
          />
        </div>

        <NeoButton
          href={`/v1/shops/${encodeURIComponent(shopId)}/bank-wip-audit.pdf?shock_bps=${shockBps}`}
          prefetch={false}
          target="_blank"
          rel="noreferrer"
          variant="white"
          size="sm"
          iconLeft={<Download size={14} strokeWidth={1.75} />}
          data-testid="wip-bank-audit-pdf"
        >
          Export Bank WIP &amp; 270d GML Audit PDF
        </NeoButton>
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-[var(--ink-3)]">
        <ShieldCheck size={13} className="shrink-0 text-[var(--paccha-text)]" aria-hidden="true" />
        Factual karigar custody valuation only (zero credit score, zero loan brokerage). Existing retail sales books stay separate.
      </p>
    </VelvetCard>
  );
}
