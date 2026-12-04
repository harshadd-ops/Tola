"use client";

import { useEffect, useState } from "react";
import { Button, Chip } from "@heroui/react";
import { ArrowLeft, ArrowRight, CircleCheckFill, ShieldCheck, TriangleExclamationFill } from "@gravity-ui/icons";
import { Gram } from "@/components/tola/Gram";
import { HashChip } from "@/components/tola/Chips";
import { LinkButton } from "@/components/tola/LinkButton";
import { ScaleSourceChip } from "@/components/tola/Avatars";
import { TransitQrCard } from "@/components/tola/TransitQrCard";
import { ScalePanel } from "@/features/console/ScalePanel";
import { formatGrams, formatInr } from "@/lib/units";

interface KarigarItem {
  id: string;
  name: string;
  native_name: string;
  lang: string;
  craft: string;
  gst_registered: boolean;
  norms_bp: Record<string, number>;
}

interface OrderItem {
  id: string;
  code: string;
  title: string;
  karigar_id: string;
  karigar_name: string;
  order_type: string;
  fineness: number;
  norm_bp: number;
  issued_gold_mg: number;
  stone_mg: number;
  labour_paise: number;
  status: string;
}

interface ScaleDeviceItem {
  id: string;
  make_model: string;
  accuracy_class: string;
  interface?: string;
  verification_cert_ref: string | null;
  verified_until: string | null;
  for_trade: boolean;
}

function CounterShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      <LinkButton href="/jeweller" variant="ghost" size="sm" className="-ml-3 mb-4">
        <ArrowLeft />
        Back to counter
      </LinkButton>
      <h1 className="t-section">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--ink-3)]">Shetty Jewellers · {subtitle}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}

/** /jeweller/issue: Live non-scripted gold issuance with Legal Metrology scale, stone/lac, and co-sign queue. */
export function LiveIssueCounter() {
  const [karigars, setKarigars] = useState<KarigarItem[]>([]);
  const [devices, setDevices] = useState<ScaleDeviceItem[]>([]);
  const [karigarId, setKarigarId] = useState("p-manju");
  const [title, setTitle] = useState("Studded temple necklace");
  const [orderType, setOrderType] = useState<"plain" | "studded" | "antique">("studded");
  const [fineness, setFineness] = useState(916);
  const [stoneMg, setStoneMg] = useState(2000);
  const [labourInr, setLabourInr] = useState(4500);
  const [targetMg, setTargetMg] = useState(30000);
  const [capturedMg, setCapturedMg] = useState<number | null>(null);
  const [deviceId, setDeviceId] = useState("scale-shetty-01");
  const [busy, setBusy] = useState(false);
  const [wastageMode, setWastageMode] = useState<"PercentOfGross" | "PercentOfFine" | "ExtraTouchPpt" | "SetharamInKind">("PercentOfGross");
  const [transitPass, setTransitPass] = useState<{
    challan_serial: string;
    qr_verify_token: string;
    shop_name: string;
    shop_gstin: string;
    karigar_name: string;
    order_code: string;
    gross_mg: number;
    fine_mg: number;
    fineness_ppt: number;
    taxable_value_paise: number;
    return_due_by: string;
  } | null>(null);
  const [created, setCreated] = useState<{ orderCode: string; eventId: string; hash: string; sealed: boolean } | null>(null);

  useEffect(() => {
    fetch("/v1/shops/shop-shetty/karigars")
      .then((r) => r.json())
      .then((d) => setKarigars(d.karigars ?? []))
      .catch(() => undefined);
    fetch("/v1/shops/shop-shetty/devices")
      .then((r) => r.json())
      .then((d) => setDevices(d.devices ?? []))
      .catch(() => undefined);
  }, []);

  const selectedKarigar = karigars.find((k) => k.id === karigarId);
  const selectedScale = devices.find((d) => d.id === deviceId);
  const defaultBp = orderType === "studded" ? 350 : orderType === "antique" ? 400 : 250;
  const rawBp = selectedKarigar?.norms_bp[orderType];
  const normBp = typeof rawBp === "number" && rawBp > 0 && rawBp <= 1000 ? rawBp : defaultBp;

  const submitIssue = async () => {
    if (capturedMg === null) return;
    setBusy(true);
    try {
      const ordRes = await fetch("/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karigar_id: karigarId,
          title,
          order_type: orderType,
          fineness,
          target_gross_mg: capturedMg,
          stone_mg: stoneMg,
          labour_paise: labourInr * 100,
        }),
      });
      const ord = await ordRes.json();
      await fetch("/v1/scale/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: ord.id,
          weight_mg: capturedMg,
          source: selectedScale?.interface === "simulated" ? "simulated" : "serial",
          device_id: deviceId,
        }),
      });
      const evRes = await fetch("/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "ISSUE",
          order_id: ord.id,
          karigar_id: karigarId,
          gold_mg: capturedMg,
          stone_mg: stoneMg,
          fineness,
          norm_bp: normBp,
          wastage_mode: wastageMode,
          auto_sign_karigar: false,
        }),
      });
      const ev = await evRes.json();
      setCreated({ orderCode: ord.code, eventId: ev.id, hash: ev.hash, sealed: ev.sealed });
      const tpRes = await fetch(`/v1/events/${encodeURIComponent(ev.id)}/transit-pass`, { method: "POST" });
      if (tpRes.ok) {
        setTransitPass(await tpRes.json());
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <CounterShell
      title="Issue gold to a karigar"
      subtitle="Creates a real order, captures weight from the balance, locks the agreed wastage norm and stone allowance, and queues it for the karigar's voice co-signature."
    >
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="t-label block" htmlFor="issue-scale-device">Legal Metrology balance</label>
              <ScaleSourceChip source={selectedScale?.for_trade === false ? "simulated" : "serial"} zeroPanVerified />
            </div>
            <select
              id="issue-scale-device"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.make_model} ({d.for_trade ? `Cert ${d.verification_cert_ref}` : "NOT FOR TRADE"})
                </option>
              ))}
            </select>
            {selectedScale && !selectedScale.for_trade && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--variance-flag)]">
                <TriangleExclamationFill width={13} height={13} />
                Demo simulator selected (for_trade=false). Real trade requires a Class II 1 mg verified balance.
              </p>
            )}
          </div>

          <ScalePanel
            targetMg={targetMg}
            what={`${(targetMg / 1000).toFixed(3)} g parcel`}
            capturedMg={capturedMg}
            onCapture={(mg) => setCapturedMg(mg)}
            cue={capturedMg === null}
          />

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-3)]">
            <span>Demo pan preset:</span>
            {[20000, 30000, 40000, 50000].map((g) => (
              <Button key={g} size="sm" variant="outline" onPress={() => { setTargetMg(g); setCapturedMg(null); }}>
                {g / 1000} g
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="t-label block" htmlFor="issue-karigar">Karigar</label>
              <select
                id="issue-karigar"
                value={karigarId}
                onChange={(e) => setKarigarId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                {karigars.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} ({k.gst_registered ? "GST reg" : "Unregistered < ₹20L"})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="t-label block" htmlFor="issue-type">Work type & norm</label>
              <select
                id="issue-type"
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as "plain" | "studded" | "antique")}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                <option value="plain">Plain (2.50%)</option>
                <option value="studded">Studded / Kundan (3.50%)</option>
                <option value="antique">Antique / Nakshi (4.00%)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="t-label block" htmlFor="issue-title">Design / item description</label>
            <input
              id="issue-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="t-label block" htmlFor="issue-fineness">Declared tunch (ppt)</label>
              <input
                id="issue-fineness"
                type="number"
                value={fineness}
                onChange={(e) => setFineness(Number(e.target.value) || 916)}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="t-label block" htmlFor="issue-stone">Stone / lac est. (mg)</label>
              <input
                id="issue-stone"
                type="number"
                value={stoneMg}
                onChange={(e) => setStoneMg(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="t-label block" htmlFor="issue-labour">Making charge (₹)</label>
              <input
                id="issue-labour"
                type="number"
                value={labourInr}
                onChange={(e) => setLabourInr(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--bg-2)] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--ink-3)]">Captured gross weight</span>
              {capturedMg !== null ? <Gram mg={capturedMg} fine={fineness} /> : <span>Waiting for scale</span>}
            </div>
            <div className="mt-2 flex justify-between">
              <span className="text-[var(--ink-3)]">Agreed wastage ({(normBp / 100).toFixed(2)}%)</span>
              <span className="font-mono">{capturedMg !== null ? formatGrams(Math.floor((capturedMg * normBp) / 10000)) : "—"}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <label className="text-[var(--ink-3)]" htmlFor="issue-wastage-mode">Wastage regime</label>
              <select
                id="issue-wastage-mode"
                value={wastageMode}
                onChange={(e) => setWastageMode(e.target.value as typeof wastageMode)}
                className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--card)] px-2 py-1 text-xs text-[var(--ink)]"
              >
                <option value="PercentOfGross">Gross weight allowance ({(normBp / 100).toFixed(2)}%)</option>
                <option value="PercentOfFine">24K fine-gold allowance</option>
                <option value="ExtraTouchPpt">Zaveri Fine Hisab (+touch ‰)</option>
                <option value="SetharamInKind">Coimbatore zero-cash Setharam</option>
              </select>
            </div>
            <div className="mt-2 flex justify-between">
              <span className="text-[var(--ink-3)]">GST status</span>
              <span>{selectedKarigar?.gst_registered ? "GST-registered (5% SAC 9988)" : "Unregistered (0% · no Sec 9(4) RCM)"}</span>
            </div>
          </div>

          {created ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-2)] p-4" data-testid="live-issue-created">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                <CircleCheckFill width={16} height={16} className="text-[var(--variance-ok)]" />
                Order {created.orderCode} issued · Event {created.eventId} queued for {selectedKarigar?.name}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <HashChip hash={created.hash} label={created.eventId} />
                <LinkButton href="/karigar" size="sm" variant="secondary">
                  Co-sign on Karigar phone
                </LinkButton>
              </div>
              {transitPass ? (
                <TransitQrCard
                  challanSerial={transitPass.challan_serial}
                  verifyToken={transitPass.qr_verify_token}
                  shopName={transitPass.shop_name}
                  shopGstin={transitPass.shop_gstin}
                  karigarName={transitPass.karigar_name}
                  orderCode={transitPass.order_code}
                  grossMg={transitPass.gross_mg}
                  fineMg={transitPass.fine_mg}
                  finenessPpt={transitPass.fineness_ppt}
                  taxableValuePaise={transitPass.taxable_value_paise}
                  returnDueBy={transitPass.return_due_by}
                  pdfHref={`/v1/transit-passes/${encodeURIComponent(transitPass.qr_verify_token)}/pdf`}
                />
              ) : null}
            </div>
          ) : (
            <Button size="lg" isDisabled={capturedMg === null || busy} onPress={() => void submitIssue()} data-testid="live-issue-submit">
              {busy ? "Signing & chaining…" : "Sign issue & send for karigar co-sign"}
            </Button>
          )}
        </div>
      </div>
    </CounterShell>
  );
}

/** /jeweller/returns: Weigh returned ornament + katran + stone/lac deduction + returned tunch assay + HUID + nyara dust. */
export function LiveReturnsCounter() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [orderId, setOrderId] = useState("");
  const [capturedPieceMg, setCapturedPieceMg] = useState<number | null>(null);
  const [scrapMg, setScrapMg] = useState(250);
  const [stoneMg, setStoneMg] = useState(0);
  const [dustMg, setDustMg] = useState(0);
  const [returnedFineness, setReturnedFineness] = useState(916);
  const [huidLot, setHuidLot] = useState("");
  const [busy, setBusy] = useState(false);
  const [recorded, setRecorded] = useState<{ eventId: string; netMg: number; hash: string; tunchDiff: number } | null>(null);

  useEffect(() => {
    fetch("/v1/orders")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.orders ?? []) as OrderItem[];
        setOrders(list);
        const firstOpen = list.find((o) => o.status === "IN_PROGRESS" || o.status === "ISSUED") ?? list[0];
        if (firstOpen) {
          setOrderId(firstOpen.id);
          setStoneMg(firstOpen.stone_mg || 0);
          setReturnedFineness(firstOpen.fineness || 916);
        }
      })
      .catch(() => undefined);
  }, []);

  const selectedOrder = orders.find((o) => o.id === orderId);
  const targetReturnMg = selectedOrder ? Math.max(1000, selectedOrder.issued_gold_mg - 600 + stoneMg) : 30000;
  const netGoldMg = capturedPieceMg !== null ? Math.max(0, capturedPieceMg - stoneMg) : null;
  const tunchDelta = selectedOrder ? returnedFineness - selectedOrder.fineness : 0;

  const submitReturn = async () => {
    if (!selectedOrder || capturedPieceMg === null) return;
    setBusy(true);
    try {
      const res = await fetch("/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "RETURN",
          order_id: selectedOrder.id,
          karigar_id: selectedOrder.karigar_id,
          gold_mg: capturedPieceMg,
          stone_mg: stoneMg,
          scrap_mg: scrapMg,
          dust_mg: dustMg,
          returned_fineness: returnedFineness,
          huid_lot_ref: huidLot || null,
          auto_sign_karigar: true,
        }),
      });
      const ev = await res.json();
      setRecorded({
        eventId: ev.id,
        netMg: ev.payload?.net_gold_mg ?? (capturedPieceMg - stoneMg),
        hash: ev.hash,
        tunchDiff: tunchDelta,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <CounterShell
      title="Weigh return, tunch & stone deduction"
      subtitle="Captures finished piece weight, deducts stone/lac weight, logs XRF/touchstone returned tunch, credits katran & nyara dust, and links optional BIS HUID lot numbers."
    >
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <ScalePanel
          targetMg={targetReturnMg}
          what={selectedOrder ? `returned ${selectedOrder.code}` : "returned piece"}
          capturedMg={capturedPieceMg}
          onCapture={(mg) => setCapturedPieceMg(mg)}
          cue={capturedPieceMg === null}
        />

        <div className="flex flex-col gap-4 rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
          <div>
            <label className="t-label block" htmlFor="ret-order">Select order</label>
            <select
              id="ret-order"
              value={orderId}
              onChange={(e) => {
                const next = orders.find((o) => o.id === e.target.value);
                setOrderId(e.target.value);
                setCapturedPieceMg(null);
                setRecorded(null);
                if (next) {
                  setStoneMg(next.stone_mg || 0);
                  setReturnedFineness(next.fineness || 916);
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} · {o.title} ({o.karigar_name}) · {o.status}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="t-label block" htmlFor="ret-stone">Stone / lac / meena (mg)</label>
              <input
                id="ret-stone"
                type="number"
                value={stoneMg}
                onChange={(e) => setStoneMg(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="t-label block" htmlFor="ret-tunch">Returned tunch / XRF (ppt)</label>
              <input
                id="ret-tunch"
                type="number"
                value={returnedFineness}
                onChange={(e) => setReturnedFineness(Number(e.target.value) || 916)}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="t-label block" htmlFor="ret-scrap">Katran scrap (mg)</label>
              <input
                id="ret-scrap"
                type="number"
                value={scrapMg}
                onChange={(e) => setScrapMg(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="t-label block" htmlFor="ret-dust">Nyara / bhuka dust credit (mg)</label>
              <input
                id="ret-dust"
                type="number"
                value={dustMg}
                onChange={(e) => setDustMg(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="t-label block" htmlFor="ret-huid">Optional BIS AHC / HUID batch reference</label>
            <input
              id="ret-huid"
              placeholder="e.g. AHC-BLR-HUID-409 (optional)"
              value={huidLot}
              onChange={(e) => setHuidLot(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
            />
          </div>

          {Math.abs(tunchDelta) >= 5 && (
            <p className="flex items-center gap-2 rounded-xl border border-[var(--variance-flag)] bg-[var(--bg-2)] p-3 text-xs text-[var(--variance-flag)]">
              <TriangleExclamationFill width={14} height={14} />
              Tunch shift detected ({selectedOrder?.fineness} → {returnedFineness} ppt). Fine-gold variance will be flagged automatically.
            </p>
          )}

          <div className="rounded-2xl bg-[var(--bg-2)] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--ink-3)]">Net returned metal (Gross − Stone)</span>
              {netGoldMg !== null ? <Gram mg={netGoldMg} fine={returnedFineness} /> : <span>Waiting for scale</span>}
            </div>
          </div>

          {recorded ? (
            <div className="rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-2)] p-4" data-testid="live-return-recorded">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                <CircleCheckFill width={16} height={16} className="text-[var(--variance-ok)]" />
                Return sealed ({recorded.eventId}) · Net gold {formatGrams(recorded.netMg)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <HashChip hash={recorded.hash} label={recorded.eventId} />
                <LinkButton href="/jeweller/reconcile" size="sm" variant="primary">
                  Run reconciliation
                </LinkButton>
              </div>
            </div>
          ) : (
            <Button size="lg" isDisabled={capturedPieceMg === null || !selectedOrder || busy} onPress={() => void submitReturn()} data-testid="live-return-submit">
              {busy ? "Recording return…" : "Sign & record return"}
            </Button>
          )}
        </div>
      </div>
    </CounterShell>
  );
}

/** /jeweller/reconcile: Multi-order reconciliation, Google ADK Forensic LoopAgent, Kharchi advances, & Settlement launcher. */
export function LiveReconcileCounter() {
  const [rows, setRows] = useState<Array<{
    order_id: string;
    order: string;
    karigar_id: string;
    issued_mg: number;
    returned_mg: number;
    variance_mg: number;
    variance_inr: number;
    tunch_mismatch_flag?: boolean;
    flagged: boolean;
  }>>([]);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [adkResult, setAdkResult] = useState<{ trace_id: string; agent: string; mode: string; proposal: { recommended_allowance_mg: number; rationale_en: string }; tool_calls: Array<{ tool: string }> } | null>(null);
  const [kharchiKarigar, setKharchiKarigar] = useState("p-manju");
  const [kharchiInr, setKharchiInr] = useState(1000);
  const [kharchiMsg, setKharchiMsg] = useState<string | null>(null);
  const [settlementId, setSettlementId] = useState<string | null>(null);

  const runLiveReconcile = async () => {
    const res = await fetch("/v1/reconciliation/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week: "2026-W43" }),
    });
    const data = await res.json();
    setRows(data.rows ?? []);
    setExplanation(data.explanation ?? null);
  };

  const runAdk = async (orderId: string, karigarId: string) => {
    const res = await fetch("/v1/agents/dispute-mediate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId, karigar_id: karigarId, claim_text: "Audit tunch & wastage baseline" }),
    });
    if (res.ok) setAdkResult(await res.json());
  };

  const addKharchi = async () => {
    const kName =
      ({ "p-rafiq": "Rafiq Sheikh", "p-manju": "Manjunath Achar", "p-subrata": "Subrata Pal" } as Record<string, string>)[
        kharchiKarigar
      ] ?? kharchiKarigar;
    const res = await fetch("/v1/shops/shop-shetty/kharchi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ karigar_id: kharchiKarigar, amount_paise: kharchiInr * 100, note: "Counter kharchi advance" }),
    });
    if (res.ok) {
      setKharchiMsg(`Recorded ${formatInr(kharchiInr * 100)} kharchi advance for ${kName}.`);
    }
  };

  const draftSettlement = async (karigarId: string) => {
    const res = await fetch("/v1/settlements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ karigar_id: karigarId }),
    });
    if (res.ok) {
      const data = await res.json();
      setSettlementId(data.id);
    }
  };

  return (
    <CounterShell
      title="Weekly reconciliation, Google ADK mediation & kharchi"
      subtitle="Run deterministic integer-mg checks across all returned orders, inspect tunch/wastage flags with Google ADK tools, log mid-week kharchi advances, and draft registered or unregistered settlements."
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" onPress={() => void runLiveReconcile()} data-testid="live-run-reconcile">
            Run live reconciliation
          </Button>
          <Button size="lg" variant="secondary" onPress={() => void draftSettlement(kharchiKarigar)} data-testid="live-draft-settle">
            Draft settlement for{" "}
            {({ "p-rafiq": "Rafiq Sheikh", "p-manju": "Manjunath Achar", "p-subrata": "Subrata Pal" } as Record<string, string>)[
              kharchiKarigar
            ] ?? kharchiKarigar}
          </Button>
          {settlementId && (
            <LinkButton href={`/settlements/${settlementId}`} variant="primary" testId="live-open-settlement">
              Open {settlementId}
              <ArrowRight />
            </LinkButton>
          )}
        </div>

        {explanation && (
          <p className="rounded-2xl border border-[var(--hairline-strong)] bg-[var(--card)] p-4 text-sm text-[var(--ink-2)]">
            {explanation}
          </p>
        )}

        {rows.length > 0 && (
          <div className="rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
            <div className="flex flex-col gap-3">
              {rows.map((r) => (
                <div key={r.order_id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold">
                      {r.order} ·{" "}
                      {({ "p-rafiq": "Rafiq Sheikh", "p-manju": "Manjunath Achar", "p-subrata": "Subrata Pal" } as Record<string, string>)[
                        r.karigar_id
                      ] ?? r.karigar_id}
                    </p>
                    <p className="font-mono text-xs text-[var(--ink-3)]">
                      Issued {formatGrams(r.issued_mg)} · Returned {formatGrams(r.returned_mg)} · Variance {r.variance_mg >= 0 ? "+" : ""}{formatGrams(r.variance_mg)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.tunch_mismatch_flag && (
                      <Chip size="sm" color="danger" variant="soft">
                        <Chip.Label>Tunch mismatch</Chip.Label>
                      </Chip>
                    )}
                    <Chip size="sm" color={r.flagged ? "danger" : "success"} variant="soft">
                      <Chip.Label>{r.flagged ? `Flagged (≈ ₹${r.variance_inr})` : "Within norm"}</Chip.Label>
                    </Chip>
                    {r.flagged && (
                      <Button size="sm" variant="secondary" onPress={() => void runAdk(r.order_id, r.karigar_id)}>
                        <ShieldCheck width={14} height={14} />
                        ADK Investigate
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {adkResult && (
          <div className="rounded-[20px] border border-[var(--indigo-700)] bg-[var(--bg-2)] p-5" data-testid="live-adk-panel">
            <p className="font-mono text-xs font-semibold text-[var(--indigo-700)]">
              {adkResult.agent} ({adkResult.mode}) · Trace {adkResult.trace_id}
            </p>
            <p className="mt-2 text-sm text-[var(--ink)]">{adkResult.proposal.rationale_en}</p>
            <p className="mt-2 font-mono text-xs text-[var(--ink-3)]">
              Tool calls: {adkResult.tool_calls.map((t) => t.tool).join(" → ")}
            </p>
          </div>
        )}

        <div className="rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
          <p className="t-label">Log mid-week kharchi advance (deducted at settlement)</p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs text-[var(--ink-3)]" htmlFor="kh-karigar">Karigar</label>
              <select
                id="kh-karigar"
                value={kharchiKarigar}
                onChange={(e) => setKharchiKarigar(e.target.value)}
                className="mt-1 block rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                <option value="p-rafiq">Rafiq Sheikh (GST-reg)</option>
                <option value="p-manju">Manjunath Achar (Unregistered)</option>
                <option value="p-subrata">Subrata Pal (Unregistered)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--ink-3)]" htmlFor="kh-amt">Advance (₹)</label>
              <input
                id="kh-amt"
                type="number"
                value={kharchiInr}
                onChange={(e) => setKharchiInr(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 block w-36 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <Button variant="secondary" onPress={() => void addKharchi()} data-testid="live-add-kharchi">
              Record kharchi
            </Button>
          </div>
          {kharchiMsg && <p className="mt-2 text-xs text-[var(--variance-ok)]">{kharchiMsg}</p>}
        </div>
      </div>
    </CounterShell>
  );
}
