"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@heroui/react";
import { ArrowRight, CircleCheckFill, Clock, ScalesBalanced, ShieldCheck, TriangleExclamationFill } from "@gravity-ui/icons";
import { Smartphone } from "lucide-react";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { PhoneFrame } from "@/components/tola/Devices";
import { Gram } from "@/components/tola/Gram";
import { WipInventoryShieldCard } from "@/components/tola/WipInventoryShieldCard";
import { ListGroup, ListRow, NeoButton, SlantedTabs, StatusPill, VelvetCard, type StatusPillTone } from "@/components/ui";
import {
  JEWELLER_LANG_OPTIONS,
  JewellerPhone,
  getJewellerLangOption,
  type JewellerPhoneLang,
} from "@/features/jeweller/JewellerPhone";
import { useStoryState } from "@/features/story/useStory";
import { fineMg, formatGrams, formatInr } from "@/lib/units";
import { SmartKhataTools } from "./SmartKhataTools";

const STATUS: Record<string, { label: string; tone: StatusPillTone }> = {
  ISSUED: { label: "Awaiting yes", tone: "live" },
  IN_PROGRESS: { label: "With karigar", tone: "neutral" },
  RETURNED: { label: "Returned", tone: "assay" },
  FLAGGED: { label: "Over norm", tone: "danger" },
  DISPUTED: { label: "Open dispute", tone: "danger" },
  RECONCILED: { label: "Agreed", tone: "sealed" },
  SETTLED: { label: "Settled", tone: "sealed" },
  DRAFT: { label: "Draft", tone: "neutral" },
};

const KARIGAR_NAME: Record<string, string> = {
  "p-rafiq": "Rafiq Sheikh",
  "p-manju": "Manjunath Achar",
  "p-subrata": "Subrata Pal",
};

interface ApiOrder {
  id: string;
  code: string;
  title: string;
  karigar_id: string;
  karigar_name: string;
  issued_gold_mg: number;
  returned_total_mg: number | null;
  norm_bp: number;
  status: string;
  due_date: string;
}

interface ScaleDeviceDto {
  id: string;
  make_model: string;
  accuracy_class: string;
  verification_cert_ref: string | null;
  verified_until: string | null;
  for_trade: boolean;
}

type OrderTab = "all" | "awaiting" | "sealed";

function OrderStatusPill({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? { label: status, tone: "neutral" as const };
  return (
    <StatusPill tone={s.tone} className={className}>
      {s.tone === "danger" ? (
        <TriangleExclamationFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
      ) : s.tone === "sealed" ? (
        <CircleCheckFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
      ) : s.tone === "live" ? (
        <Clock width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
      ) : null}
      {s.label}
    </StatusPill>
  );
}

const pct = (bp: number) => `${Math.floor(bp / 100)}.${String(bp % 100).padStart(2, "0")}%`;

const isAwaitingStatus = (status: string) =>
  status === "ISSUED" || status === "DRAFT" || status === "FLAGGED" || status === "DISPUTED";

/** /jeweller (F-13): Suresh's live Merchant Vault Cockpit with Hero Bullion Summary & SlantedTabs drawer. */
export function JewellerDashboard() {
  const { data: s } = useStoryState(true);
  const [liveOrders, setLiveOrders] = useState<ApiOrder[] | null>(null);
  const [devices, setDevices] = useState<ScaleDeviceDto[]>([]);
  const [activeTab, setActiveTab] = useState<OrderTab>("all");
  const [phoneLang, setPhoneLang] = useState<JewellerPhoneLang>("en");

  const [orderRefreshTick, setOrderRefreshTick] = useState(0);

  useEffect(() => {
    fetch("/v1/orders")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.orders) setLiveOrders(d.orders as ApiOrder[]);
      })
      .catch(() => undefined);
    fetch("/v1/shops/shop-shetty/devices")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.devices) setDevices(d.devices as ScaleDeviceDto[]);
      })
      .catch(() => undefined);
  }, [s?.done.length, orderRefreshTick]);

  if (!s) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const flags = s.karigars.flatMap((k) => k.flagged);
  const totalOpenMg = s.karigars.reduce((acc, k) => acc + k.open_mg, 0);
  // Pure gold summed per order by the server (each order at its own purity); 22K fallback for old payloads.
  const totalOpenFineMg = s.karigars.reduce((acc, k) => acc + (k.open_fine_mg ?? fineMg(k.open_mg, 916)), 0);
  const totalCarriedMg = s.karigars.reduce((acc, k) => acc + k.carried_mg, 0);
  const orders: ApiOrder[] = (
    liveOrders ??
    s.orders.map((o) => ({
      id: o.id,
      code: o.code,
      title: o.title,
      karigar_id: o.karigar_id,
      karigar_name: KARIGAR_NAME[o.karigar_id] ?? o.karigar_id,
      issued_gold_mg: o.issued_mg,
      returned_total_mg: o.returned_total_mg,
      norm_bp: o.norm_bp,
      status: o.status,
      due_date: o.due_date,
    }))
  ).filter((o) => o.code !== "#11");

  const awaitingOrders = orders.filter((o) => isAwaitingStatus(o.status));
  const sealedOrders = orders.filter((o) => !isAwaitingStatus(o.status));
  const visibleOrders =
    activeTab === "awaiting" ? awaitingOrders : activeTab === "sealed" ? sealedOrders : orders;

  const primaryScale = devices.find((d) => d.for_trade);
  const phoneLangMeta = getJewellerLangOption(phoneLang);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          {/* Hero Bullion Vault Summary */}
      <VelvetCard variant="gold" padding="md" className="overflow-clip sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="min-w-0 lg:flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">SHOP OWNER VIEW · Shetty Jewellers · Avenue Road</span>
              <StatusPill tone="gold">ONLINE GOLD KHATA</StatusPill>
            </div>
            <h1 className="t-section mt-3 text-[var(--fg)]">Week 42 at the counter</h1>
            <p className="mt-1.5 text-sm text-[var(--ink-3)]">
              Suresh Shetty · Live karigar gold balances, GST Rule 55 transit slips &amp; 5-minute weekly hisab
            </p>
            {primaryScale && (
              <div className="mt-3">
                <StatusPill
                  tone="sealed"
                  multiline
                  className="rounded-[10px] text-left leading-snug tracking-[0.06em]"
                >
                  <ShieldCheck width={12} height={12} className="mr-1.5 inline-block shrink-0 align-[-2px]" aria-hidden="true" />
                  Legal Metrology {primaryScale.accuracy_class}: {primaryScale.verification_cert_ref} · valid until{" "}
                  {primaryScale.verified_until}
                </StatusPill>
              </div>
            )}
          </div>

          <div className="w-full border-t border-[var(--hairline)] pt-4 lg:w-auto lg:min-w-[220px] lg:shrink-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <p className="eyebrow">Gold out with karigars</p>
            <p className="t-num-xl mt-2 font-mono text-[var(--tola-gold-ink)]" title="Computed by ledger-core, not AI">
              {formatGrams(totalOpenMg, false)}
              <span className="ml-1.5 text-[0.42em] font-semibold text-[var(--ink-3)]">g</span>
            </p>
            <p className="num mt-1.5 font-mono text-xs text-[var(--fg-2)]">
              {formatGrams(totalOpenFineMg, false)} g pure gold · all purities
              {totalCarriedMg > 0 ? ` · +${formatGrams(totalCarriedMg)} carried` : ""}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[var(--hairline)] pt-5 sm:gap-3">
          <NeoButton href="/jeweller/issue" variant="gold" size="md" data-testid="dash-issue">
            Issue gold
          </NeoButton>
          <NeoButton href="/jeweller/returns" variant="white" size="md" data-testid="dash-returns">
            Receive return
          </NeoButton>
          <NeoButton href="/jeweller/reconcile" variant="ghost" size="md" data-testid="dash-reconcile">
            Reconcile week
          </NeoButton>
          <NeoButton href="/transit/TP-SHETTY-ORD14-DEMO" variant="ghost" size="md">
            Rule 55 QR pass
          </NeoButton>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <NeoButton
              href="/karigar"
              variant="ghost"
              size="sm"
              iconRight={<ArrowRight width={14} height={14} />}
            >
              Karigar phone view
            </NeoButton>
            <NeoButton
              href="/stage"
              variant="ghost"
              size="sm"
              iconRight={<ArrowRight width={14} height={14} />}
            >
              Dual-screen demo
            </NeoButton>
          </div>
        </div>

        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3 text-xs text-[var(--ink-3)]"
          data-testid="dash-commercial-privacy-strip"
        >
          <span>
            <strong className="font-mono text-[var(--tola-gold-ink)]">₹10/day</strong> (₹299/mo · up to 3 karigars · Karigar app ₹0 forever)
          </span>
          <span>
            CGST Sec 143 milligram bailment only · Zero retail sales bills · Zero govt portal auto-push
          </span>
        </div>
      </VelvetCard>

      {/* Karigar Balance Cards */}
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {s.karigars.map((k) => (
          <VelvetCard
            key={k.id}
            variant={k.flagged.length ? "gold" : "raised"}
            padding="md"
            className="flex min-w-0 flex-col"
          >
            <div className="flex items-center gap-3">
              <PersonaAvatar
                archetype="karigar"
                name={k.name}
                haloState={k.flagged.length ? "idle" : "signed"}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[var(--fg)]">{k.name}</p>
                <p className="text-xs text-[var(--ink-3)]">
                  {k.orders_this_week} {k.orders_this_week === 1 ? "order" : "orders"} on the ledger
                </p>
              </div>
            </div>
            <p className="eyebrow mt-5">Gold with him on open orders</p>
            <div className="mt-1.5">
              <Gram mg={k.open_mg} size="lg" fine={916} fineMgValue={k.open_fine_mg} />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 pt-1">
              {k.open_orders.map((c) => (
                <StatusPill key={c} tone="neutral">
                  {c}
                </StatusPill>
              ))}
              {k.carried_mg > 0 && (
                <StatusPill tone="live">+ {formatGrams(k.carried_mg)} carried</StatusPill>
              )}
              {k.flagged.length > 0 && (
                <StatusPill tone="danger">Flag on {k.flagged.join(", ")}</StatusPill>
              )}
            </div>
          </VelvetCard>
        ))}
      </div>

      {/* Live WIP Inventory Valuation & Bank Audit Shield */}
      <WipInventoryShieldCard shopId="shop-shetty" refreshKey={orderRefreshTick + s.done.length} />

      {/* Orders Ledger Folder-Tab Drawer */}
      <section className="mt-10" aria-label="Orders ledger">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Dual-signed workshop book</p>
            <h2 className="t-h2 mt-1 text-[var(--fg)]">Orders</h2>
          </div>
          <StatusPill tone={flags.length ? "danger" : "sealed"}>
            {flags.length ? `${flags.length} flagged` : "No open flags"}
          </StatusPill>
        </div>

        <div className="mt-4">
          <SlantedTabs<OrderTab>
            ariaLabel="Filter orders"
            value={activeTab}
            onChange={setActiveTab}
            items={[
              { id: "all", label: "ALL ORDERS", count: orders.length },
              { id: "awaiting", label: "AWAITING CO-SIGN", count: awaitingOrders.length },
              { id: "sealed", label: "SEALED", count: sealedOrders.length },
            ]}
          />
          <ListGroup className="rounded-tl-none border-t-0">
            {visibleOrders.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-[var(--ink-3)]">
                No orders in this drawer right now.
              </div>
            ) : (
              visibleOrders.map((o) => {
                const statusInfo = STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
                const returnedText =
                  o.returned_total_mg !== null
                    ? `Returned ${formatGrams(o.returned_total_mg)}`
                    : `Due ${o.due_date.slice(8)} Oct`;
                return (
                  <ListRow
                    key={o.id}
                    href={`/orders/${o.code.slice(1)}`}
                    icon={<ScalesBalanced width={18} height={18} />}
                    title={`${o.code} · ${o.title}`}
                    subtitle={`${o.karigar_name || KARIGAR_NAME[o.karigar_id] || o.karigar_id} · Norm ${pct(o.norm_bp)} · ${returnedText}`}
                    value={formatGrams(o.issued_gold_mg)}
                    delta={statusInfo.label}
                    deltaTone={
                      statusInfo.tone === "danger"
                        ? "danger"
                        : statusInfo.tone === "live"
                          ? "warn"
                          : statusInfo.tone === "sealed"
                            ? "paccha"
                            : "neutral"
                    }
                    status={<OrderStatusPill status={o.status} className="hidden sm:inline-flex" />}
                  />
                );
              })
            )}
          </ListGroup>
        </div>
      </section>

      {s.settlement && (
        <VelvetCard
          variant="raised"
          padding="md"
          className="mt-8 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <p className="eyebrow">Week 42 settlement · Rafiq</p>
            <p className="mt-1.5 text-sm font-medium text-[var(--fg-2)]">
              Payable <span className="num font-mono font-bold text-[var(--tola-gold-ink)]">{formatInr(s.settlement.summary.payable_paise)}</span> ·{" "}
              {s.settlement.sealed ? "both approved" : "waiting for approvals"}
            </p>
          </div>
          <NeoButton
            href={`/settlements/${s.settlement.id}`}
            variant="white"
            size="sm"
            iconRight={<ArrowRight width={14} height={14} />}
          >
            Open statement
          </NeoButton>
        </VelvetCard>
      )}

      <SmartKhataTools onOrderSent={() => setOrderRefreshTick((t) => t + 1)} />
        </div>

        {/* Dedicated Jeweller Mobile Companion (under /jeweller only) */}
        <aside
          aria-label="Jeweller mobile companion preview"
          data-testid="jeweller-phone-panel"
          className="flex w-full flex-col items-center gap-3 xl:sticky xl:top-20 xl:w-[368px]"
        >
          <div className="flex w-full max-w-[368px] flex-col gap-2.5 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--card)] text-[var(--tola-gold-ink)]">
                  <Smartphone className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--fg)] uppercase">
                    JEWELLER&apos;S PHONE
                  </p>
                  <p className="truncate text-xs text-[var(--fg-2)]">
                    Suresh · Owner Mobile ({phoneLangMeta.englishName})
                  </p>
                </div>
              </div>
              <StatusPill tone="gold">LIVE SYNCED</StatusPill>
            </div>

            <div
              role="group"
              aria-label="Jeweller phone language selector"
              data-testid="jeweller-phone-lang-bar"
              className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2"
            >
              <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                Phone language
              </span>
              <div className="inline-flex items-center rounded-full border border-[var(--hairline-strong)] bg-[var(--pop-black)]/70 p-0.5">
                {JEWELLER_LANG_OPTIONS.map((opt) => {
                  const active = phoneLang === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      lang={opt.code}
                      aria-pressed={active}
                      aria-label={`Switch jeweller phone language to ${opt.englishName}`}
                      data-testid={`jeweller-phone-bar-lang-${opt.code}`}
                      onClick={() => setPhoneLang(opt.code)}
                      className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${
                        active
                          ? "bg-[var(--tola-gold)] text-[var(--text-on-gold)]"
                          : "text-[var(--fg-2)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex w-full max-w-[368px] justify-center">
            <PhoneFrame
              time="10:03"
              highlighted
              caption={`Suresh's Phone · Jeweller Mobile (${phoneLangMeta.englishName})`}
            >
              <JewellerPhone
                karigars={s.karigars}
                orders={orders}
                settlement={s.settlement}
                primaryScale={primaryScale}
                lang={phoneLang}
                onLangChange={setPhoneLang}
              />
            </PhoneFrame>
          </div>
        </aside>
      </div>
    </div>
  );
}
