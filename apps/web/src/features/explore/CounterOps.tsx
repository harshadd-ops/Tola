"use client";

import { PovSwitcher } from "./PovSwitcher";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleCheckFill, ShieldCheck, TriangleExclamationFill } from "@gravity-ui/icons";
import { AdkForensicInspector, type AdkMediateResponse } from "@/components/tola/AdkForensicInspector";
import { ScaleSourceChip } from "@/components/tola/Avatars";
import { HashChip } from "@/components/tola/Chips";
import { Gram } from "@/components/tola/Gram";
import { MassBalanceWaterfall } from "@/components/tola/MassBalanceWaterfall";
import { OrnamentAnatomyDrawer, type OrnamentAnatomyState } from "@/components/tola/OrnamentAnatomyDrawer";
import { Ticks } from "@/components/tola/Ticks";
import { TransitQrCard } from "@/components/tola/TransitQrCard";
import { ListGroup, ListRow, NeoButton, SegmentedControl, StatusPill, TolaSelect, VelvetCard, type TolaSelectOption } from "@/components/ui";
import { ScalePanel } from "@/features/console/ScalePanel";
import {
  PURITY_CHOICES,
  REGIONAL_PRESETS,
  fineMg,
  formatGrams,
  formatInr,
  isBisHallmarkGrade,
  purityLabel,
  type RateContractMode,
  type RegionalPreset,
  type WeightDisplayUnit,
} from "@/lib/units";
import { useScaleStore } from "@/stores/scale";

export type WastageMode = "PercentOfGross" | "PercentOfFine" | "ExtraTouchPpt" | "SetharamInKind";

export function computeWastagePreview(
  capturedMg: number | null,
  fineness: number,
  normBp: number,
  mode: WastageMode,
): { label: string; value: string; detail: string } {
  const safeFineness = Number.isInteger(fineness) && fineness > 0 && fineness <= 1000 ? fineness : 916;
  const pct = (normBp / 100).toFixed(2);
  switch (mode) {
    case "PercentOfFine": {
      const issuedFine = capturedMg !== null ? fineMg(capturedMg, safeFineness) : null;
      const allowedFine = issuedFine !== null ? Math.floor((issuedFine * normBp) / 10000) : null;
      return {
        label: `Agreed wastage (${pct}% of 24K fine)`,
        value: allowedFine !== null ? `${formatGrams(allowedFine)} fine` : "—",
        detail: issuedFine !== null ? `Calculated on ${formatGrams(issuedFine)} 24K fine` : "Waiting for scale",
      };
    }
    case "ExtraTouchPpt": {
      const extraTouchPpt = Math.max(1, Math.round(normBp / 10));
      const allowedFine = capturedMg !== null ? Math.floor((capturedMg * extraTouchPpt) / 1000) : null;
      return {
        label: `Zaveri Fine Hisab (+${extraTouchPpt}‰ touch)`,
        value: allowedFine !== null ? `${formatGrams(allowedFine)} fine` : "—",
        detail: `Effective settlement touch ${Math.min(1000, safeFineness + extraTouchPpt)} ppt`,
      };
    }
    case "SetharamInKind": {
      const allowedGross = capturedMg !== null ? Math.floor((capturedMg * normBp) / 10000) : null;
      return {
        label: `Setharam in-kind (${pct}%)`,
        value: allowedGross !== null ? `${formatGrams(allowedGross)} in-kind` : "—",
        detail: "Zero-cash metal settlement (₹0 cash deduction)",
      };
    }
    case "PercentOfGross":
    default: {
      const allowedGross = capturedMg !== null ? Math.floor((capturedMg * normBp) / 10000) : null;
      return {
        label: `Agreed wastage (${pct}% of gross)`,
        value: allowedGross !== null ? `${formatGrams(allowedGross)} gross` : "—",
        detail:
          allowedGross !== null ? `${formatGrams(fineMg(allowedGross, safeFineness))} 24K fine eq.` : "Waiting for scale",
      };
    }
  }
}

async function extractApiError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as Record<string, unknown>;
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      const msgs = body.detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item ? String((item as { msg: unknown }).msg) : "",
        )
        .filter(Boolean);
      if (msgs.length > 0) return msgs.join("; ");
    }
    if (body.detail && typeof body.detail === "object") {
      const d = body.detail as Record<string, unknown>;
      if (typeof d.detail === "string") return d.detail;
      if (typeof d.title === "string") return d.title;
    }
    if (typeof body.message === "string") return body.message;
    if (typeof body.error === "string") return body.error;
  } catch {
    // Non-JSON response body
  }
  return `${fallback} (HTTP ${res.status})`;
}

const FIELD_CLS =
  "mt-1.5 h-12 w-full rounded-[12px] border-[1.5px] border-[var(--pop-border)] bg-[var(--card-2)] px-3.5 text-base sm:text-sm text-[var(--fg)] transition-[border-color,background-color,box-shadow] focus-visible:border-[var(--tola-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]";

const FIELD_MONO_CLS = `${FIELD_CLS} num font-mono`;

/** Dropdown over every lawful purity: bullion, the 7 BIS grades, and common old-gold touches. */
function PuritySelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (ppt: number) => void;
}) {
  const known = PURITY_CHOICES.some((c) => c.value === value);
  const options: TolaSelectOption[] = [
    ...PURITY_CHOICES.map((c) => ({
      value: String(c.value),
      label: purityLabel(c.value),
      group: c.group,
    })),
    ...(!known
      ? [
          {
            value: "custom",
            label:
              Number.isInteger(value) && value > 0 && value <= 1000
                ? purityLabel(value)
                : "Custom touch",
            group: "Custom touch",
          },
        ]
      : []),
  ];
  return (
    <div>
      <label className="eyebrow block" htmlFor={id}>
        {label}
      </label>
      <TolaSelect
        id={id}
        ariaLabel={label}
        value={known ? String(value) : "custom"}
        onChange={(nextVal) => {
          if (nextVal !== "custom") onChange(Number(nextVal));
        }}
        options={options}
        className="mt-1.5"
      />
      <p className="mt-1.5 text-xs text-[var(--ink-3)]">
        {isBisHallmarkGrade(value)
          ? "BIS hallmark grade. Hallmark check applies at retail."
          : value >= 999
            ? "Fine bullion."
            : "Not a BIS grade: old-gold remake, custom or exempt job work."}
      </p>
    </div>
  );
}

const PAN_PRESET_OPTIONS = [
  { value: "20000", label: "20 g" },
  { value: "30000", label: "30 g" },
  { value: "40000", label: "40 g" },
  { value: "50000", label: "50 g" },
] as const;

const WEIGHT_UNIT_OPTIONS = [
  { value: "g", label: "Grams (g)" },
  { value: "tola", label: "Tola (11.664 g)" },
] as const;

const RATE_CONTRACT_OPTIONS = [
  { value: "METAL_FOR_METAL", label: "Metal-for-Metal" },
  { value: "RUPEE_RATE_LOCK", label: "Rupee Rate-Lock" },
] as const;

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
    <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-5">
        <NeoButton
          href="/jeweller"
          variant="ghost"
          size="sm"
          iconLeft={<ArrowLeft width={14} height={14} />}
        >
          Back to counter
        </NeoButton>
      </div>
      <PovSwitcher current="shop" />
      <p className="eyebrow">Shetty Jewellers · Live unscripted counter</p>
      <h1 className="t-section mt-2 text-[var(--fg)]">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--ink-3)]">{subtitle}</p>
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
  const [anatomy, setAnatomy] = useState<OrnamentAnatomyState>({
    stoneMg: 2000,
    lacWaxMg: 0,
    doriMg: 0,
    bareShellMg: null,
    solderType: "IS3095_PLUMB",
    solderPpt: 918,
    solderMg: 0,
  });
  const [anatomyOpen, setAnatomyOpen] = useState(false);
  const [unit, setUnit] = useState<WeightDisplayUnit>("g");
  const [regionId, setRegionId] = useState<RegionalPreset["id"]>("chickpet");
  const [rateContractMode, setRateContractMode] = useState<RateContractMode>("METAL_FOR_METAL");
  const [labourInr, setLabourInr] = useState(4500);
  const [targetMg, setTargetMg] = useState(30000);
  const [capturedMg, setCapturedMg] = useState<number | null>(null);
  const [deviceId, setDeviceId] = useState("scale-shetty-01");
  const [busy, setBusy] = useState(false);
  const submitLock = useRef(false);
  const [wastageMode, setWastageMode] = useState<WastageMode>("PercentOfGross");
  const [issueError, setIssueError] = useState<string | null>(null);
  const scaleSource = useScaleStore((s) => s.source);
  const effectiveScaleSource =
    scaleSource === "serial" || scaleSource === "manual" || scaleSource === "manual_dual" ? scaleSource : "simulated";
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
    movement_direction?: string;
    seal_serial?: string;
    rule138f_state_notice?: string | null;
    qr_payload_jcs?: string;
    server_sig_hex?: string;
    server_pubkey_hex?: string;
    payload_sha256?: string;
  } | null>(null);
  const [created, setCreated] = useState<{ orderCode: string; eventId: string; hash: string; sealed: boolean } | null>(null);

  const activeRegion = REGIONAL_PRESETS.find((p) => p.id === regionId) ?? REGIONAL_PRESETS[0];
  const applyRegionPreset = (id: RegionalPreset["id"]) => {
    const preset = REGIONAL_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setRegionId(preset.id);
    setFineness(preset.fineness);
    setWastageMode(preset.wastageMode);
    setUnit(preset.unit);
    if (preset.expandAnatomy) setAnatomyOpen(true);
  };

  useEffect(() => {
    fetch("/v1/shops/shop-shetty/karigars")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => setKarigars(d.karigars ?? []))
      .catch(() => undefined);
    fetch("/v1/shops/shop-shetty/devices")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => setDevices(d.devices ?? []))
      .catch(() => undefined);
  }, []);

  const selectedKarigar = karigars.find((k) => k.id === karigarId);
  const selectedScale = devices.find((d) => d.id === deviceId);
  const defaultBp = orderType === "studded" ? 350 : orderType === "antique" ? 400 : 250;
  const rawBp = selectedKarigar?.norms_bp[orderType];
  const normBp = typeof rawBp === "number" && rawBp > 0 && rawBp <= 1000 ? rawBp : defaultBp;
  const totalNonGoldMg = anatomy.stoneMg + anatomy.lacWaxMg + anatomy.doriMg;
  const netCapturedMg = capturedMg !== null ? Math.max(0, capturedMg - totalNonGoldMg) : null;
  const kdmBlocked = anatomy.solderType === "BANNED_CADMIUM_KDM" && isBisHallmarkGrade(fineness);
  const deductionsExceed = capturedMg !== null && totalNonGoldMg >= capturedMg;
  const wastagePreview = computeWastagePreview(capturedMg, fineness, normBp, wastageMode);

  const submitIssue = async () => {
    if (capturedMg === null || submitLock.current || kdmBlocked || deductionsExceed) return;
    submitLock.current = true;
    setBusy(true);
    setIssueError(null);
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
          stone_mg: anatomy.stoneMg,
          lac_wax_mg: anatomy.lacWaxMg,
          dori_mg: anatomy.doriMg,
          bare_shell_mg: anatomy.bareShellMg,
          solder_mg: anatomy.solderMg,
          solder_ppt: anatomy.solderPpt,
          solder_type: anatomy.solderType,
          rate_contract_mode: rateContractMode,
          labour_paise: labourInr * 100,
        }),
      });
      if (!ordRes.ok) {
        setIssueError(await extractApiError(ordRes, "Failed to create order"));
        return;
      }
      const ord = (await ordRes.json()) as { id?: string; code?: string };
      if (!ord.id || !ord.code) {
        setIssueError("Server returned an incomplete order response.");
        return;
      }

      const scaleRes = await fetch("/v1/scale/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: ord.id,
          weight_mg: capturedMg,
          source: effectiveScaleSource,
          device_id: deviceId,
        }),
      });
      if (!scaleRes.ok) {
        setIssueError(await extractApiError(scaleRes, "Failed to record scale reading"));
        return;
      }

      const evRes = await fetch("/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "ISSUE",
          order_id: ord.id,
          karigar_id: karigarId,
          gold_mg: capturedMg,
          stone_mg: anatomy.stoneMg,
          lac_wax_mg: anatomy.lacWaxMg,
          dori_mg: anatomy.doriMg,
          bare_shell_mg: anatomy.bareShellMg,
          solder_mg: anatomy.solderMg,
          solder_ppt: anatomy.solderPpt,
          solder_type: anatomy.solderType,
          fineness,
          norm_bp: normBp,
          wastage_mode: wastageMode,
          auto_sign_karigar: false,
        }),
      });
      if (!evRes.ok) {
        setIssueError(await extractApiError(evRes, "Failed to create issue event"));
        return;
      }
      const ev = (await evRes.json()) as { id?: string; hash?: string; sealed?: boolean };
      if (!ev.id) {
        setIssueError("Server returned an incomplete issue event.");
        return;
      }

      setCreated({ orderCode: ord.code, eventId: ev.id, hash: ev.hash ?? "", sealed: Boolean(ev.sealed) });
      const tpRes = await fetch(`/v1/events/${encodeURIComponent(ev.id)}/transit-pass`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state_code: activeRegion.stateCode,
          movement_direction: "OUTWARD_FOR_JOB_WORK",
        }),
      });
      if (tpRes.ok) {
        setTransitPass(await tpRes.json());
      }
    } catch (err) {
      setIssueError(err instanceof Error ? err.message : "Network error while issuing gold.");
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  };

  return (
    <CounterShell
      title="Issue gold to a karigar"
      subtitle="Creates a real order, captures weight from the balance, locks the agreed wastage norm and ornament anatomy, and queues it for the karigar's Bank-OTP-grade voice co-signature."
    >
      <VelvetCard
        variant="raised"
        padding="sm"
        className="mb-5 flex flex-wrap items-center justify-between gap-3"
        data-testid="counter-regional-bar"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">60s regional preset</span>
          <SegmentedControl
            ariaLabel="Regional shop preset"
            size="sm"
            value={regionId}
            onChange={(v) => applyRegionPreset(v as RegionalPreset["id"])}
            options={REGIONAL_PRESETS.map((p) => ({ value: p.id, label: p.shortLabel }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow" title="Statutory troy tola = 11.664 g vs colloquial 10 g bazaar rate unit">
            Display unit
          </span>
          <SegmentedControl
            ariaLabel="Weight display unit"
            size="sm"
            value={unit}
            onChange={(v) => setUnit(v as WeightDisplayUnit)}
            options={WEIGHT_UNIT_OPTIONS}
          />
        </div>
        <p className="w-full text-xs text-[var(--ink-3)]" data-testid="counter-regional-note">
          {activeRegion.note}
        </p>
      </VelvetCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <VelvetCard variant="raised" padding="md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="eyebrow block" htmlFor="issue-scale-device">Legal Metrology balance</label>
              <ScaleSourceChip source={effectiveScaleSource} zeroPanVerified={effectiveScaleSource !== "manual"} />
            </div>
            <TolaSelect
              id="issue-scale-device"
              ariaLabel="Legal Metrology balance"
              value={deviceId}
              onChange={setDeviceId}
              options={devices.map((d) => ({
                value: d.id,
                label: `${d.make_model}${
                  d.for_trade
                    ? ` (Cert ${d.verification_cert_ref})`
                    : d.make_model.includes("NOT FOR TRADE")
                      ? ""
                      : " (NOT FOR TRADE)"
                }`,
              }))}
              className="mt-1.5"
            />
            {selectedScale && !selectedScale.for_trade && (
              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--variance-flag)]">
                <TriangleExclamationFill width={13} height={13} className="shrink-0" aria-hidden="true" />
                Demo simulator selected (for_trade=false). Real trade requires a Class II 1 mg verified balance.
              </p>
            )}
          </VelvetCard>

          <ScalePanel
            targetMg={targetMg}
            what={`${(targetMg / 1000).toFixed(3)} g parcel`}
            capturedMg={capturedMg}
            onCapture={(mg) => setCapturedMg(mg)}
            cue={capturedMg === null}
            fineness={fineness}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="eyebrow">Demo pan preset</span>
            <SegmentedControl
              ariaLabel="Demo pan weight preset"
              size="sm"
              options={PAN_PRESET_OPTIONS}
              value={String(targetMg)}
              onChange={(v) => {
                setTargetMg(Number(v));
                setCapturedMg(null);
              }}
            />
          </div>
        </div>

        <VelvetCard variant="default" padding="md" className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="eyebrow block" htmlFor="issue-karigar">Karigar</label>
              <TolaSelect
                id="issue-karigar"
                ariaLabel="Karigar"
                value={karigarId}
                onChange={setKarigarId}
                options={karigars.map((k) => ({
                  value: k.id,
                  label: `${k.name} (${k.gst_registered ? "GST reg" : "Unregistered < ₹20L"})`,
                }))}
                className="mt-1.5"
              />
            </div>
            <div className="min-w-0">
              <label className="eyebrow block" htmlFor="issue-type">Work type & norm</label>
              <TolaSelect
                id="issue-type"
                ariaLabel="Work type and norm"
                value={orderType}
                onChange={(v) => setOrderType(v as "plain" | "studded" | "antique")}
                options={[
                  { value: "plain", label: "Plain (2.50%)" },
                  { value: "studded", label: "Studded / Kundan (3.50%)" },
                  { value: "antique", label: "Antique / Nakshi (4.00%)" },
                ]}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <label className="eyebrow block" htmlFor="issue-title">Design / item description</label>
            <input
              id="issue-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={FIELD_CLS}
            />
          </div>

          <PuritySelect id="issue-purity" label="Purity (tunch)" value={fineness} onChange={setFineness} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="eyebrow block" htmlFor="issue-fineness">Declared tunch (ppt)</label>
              <input
                id="issue-fineness"
                type="number"
                value={fineness}
                min={1}
                max={1000}
                onChange={(e) => setFineness(Math.min(1000, Math.max(1, Math.trunc(Number(e.target.value)) || 916)))}
                className={FIELD_MONO_CLS}
              />
            </div>
            <div>
              <label className="eyebrow block" htmlFor="issue-labour">Making charge (₹)</label>
              <input
                id="issue-labour"
                type="number"
                value={labourInr}
                onChange={(e) => setLabourInr(Math.max(0, Number(e.target.value) || 0))}
                className={FIELD_MONO_CLS}
              />
            </div>
          </div>

          <OrnamentAnatomyDrawer
            idPrefix="issue"
            open={anatomyOpen}
            onToggle={() => setAnatomyOpen((o) => !o)}
            grossMg={capturedMg}
            fineness={fineness}
            value={anatomy}
            onChange={setAnatomy}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="eyebrow">Rate exposure contract</span>
            <SegmentedControl
              ariaLabel="Rate exposure contract"
              size="sm"
              value={rateContractMode}
              onChange={(v) => setRateContractMode(v as RateContractMode)}
              options={RATE_CONTRACT_OPTIONS}
            />
          </div>

          <VelvetCard variant="raised" padding="sm" className="flex flex-col gap-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[var(--ink-3)]">
                {totalNonGoldMg > 0 ? "Net gold (Gross − non-gold)" : "Captured gross weight"}
              </span>
              {netCapturedMg !== null ? (
                <Gram mg={netCapturedMg} unit={unit} fine={fineness} />
              ) : (
                <span className="text-[var(--ink-3)]">Waiting for scale</span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
              <div>
                <span className="text-[var(--ink-3)]">{wastagePreview.label}</span>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-3)]" data-testid="issue-wastage-detail">
                  {wastagePreview.detail}
                </p>
              </div>
              <span className="num font-mono font-semibold text-[var(--fg)]" data-testid="issue-wastage-preview">
                {wastagePreview.value}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
              <label className="text-[var(--ink-3)]" htmlFor="issue-wastage-mode">Wastage regime</label>
              <TolaSelect
                id="issue-wastage-mode"
                ariaLabel="Wastage regime"
                size="sm"
                fullWidth={false}
                value={wastageMode}
                onChange={(v) => setWastageMode(v as WastageMode)}
                options={[
                  { value: "PercentOfGross", label: `Gross weight allowance (${(normBp / 100).toFixed(2)}%)` },
                  { value: "PercentOfFine", label: "24K fine-gold allowance" },
                  { value: "ExtraTouchPpt", label: "Zaveri Fine Hisab (+touch ‰)" },
                  { value: "SetharamInKind", label: "Coimbatore zero-cash Setharam" },
                ]}
              />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
              <span className="text-[var(--ink-3)]">GST status</span>
              <span className="text-xs font-medium text-[var(--fg-2)]">
                {selectedKarigar?.gst_registered ? "GST-registered (5% SAC 9988)" : "Unregistered (0% · no Sec 9(4) RCM)"}
              </span>
            </div>
          </VelvetCard>

          {issueError && (
            <VelvetCard
              role="alert"
              variant="raised"
              padding="sm"
              data-testid="live-issue-error"
              className="border-[var(--danger)]/45 bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-text)]"
            >
              <div className="flex items-start gap-2">
                <TriangleExclamationFill width={14} height={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{issueError}</span>
              </div>
            </VelvetCard>
          )}

          {created ? (
            <VelvetCard variant="gold" padding="sm" className="flex flex-col gap-3" data-testid="live-issue-created">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusPill tone="gold">BANK-OTP BILATERAL CUSTODY ARTIFACT</StatusPill>
                <span className="font-mono text-[11px] text-[var(--ink-3)]">Voice Hash + Ed25519</span>
              </div>
              <div className="flex items-start gap-2">
                <CircleCheckFill width={16} height={16} className="mt-0.5 shrink-0 text-[var(--paccha-text)]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[var(--fg)]">
                  Order {created.orderCode} issued · Event {created.eventId} queued for {selectedKarigar?.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <HashChip hash={created.hash} label={created.eventId} />
                <NeoButton href="/karigar" size="sm" variant="paccha">
                  Co-sign on Karigar phone
                </NeoButton>
              </div>
              {transitPass ? (
                <TransitQrCard
                  compact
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
                  movementDirection={transitPass.movement_direction}
                  sealSerial={transitPass.seal_serial}
                  rule138fStateNotice={transitPass.rule138f_state_notice}
                  qrPayloadJcs={transitPass.qr_payload_jcs}
                  serverSigHex={transitPass.server_sig_hex}
                  serverPubkeyHex={transitPass.server_pubkey_hex}
                  payloadSha256={transitPass.payload_sha256}
                  pdfHref={`/v1/transit-passes/${encodeURIComponent(transitPass.qr_verify_token)}/pdf`}
                />
              ) : null}
            </VelvetCard>
          ) : (
            <NeoButton
              variant="gold"
              size="md"
              fullWidth
              disabled={capturedMg === null || busy || kdmBlocked || deductionsExceed}
              onClick={() => void submitIssue()}
              className="whitespace-normal text-center leading-snug"
              data-testid="live-issue-submit"
            >
              <span className="inline-grid">
                <span className={busy ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={busy}>
                  Sign issue &amp; send for karigar co-sign
                </span>
                <span className={busy ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!busy}>
                  Signing &amp; chaining…
                </span>
              </span>
            </NeoButton>
          )}
        </VelvetCard>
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
  const [anatomy, setAnatomy] = useState<OrnamentAnatomyState>({
    stoneMg: 0,
    lacWaxMg: 0,
    doriMg: 0,
    bareShellMg: null,
    solderType: "IS3095_PLUMB",
    solderPpt: 918,
    solderMg: 0,
  });
  const [anatomyOpen, setAnatomyOpen] = useState(false);
  const [unit, setUnit] = useState<WeightDisplayUnit>("g");
  const [dustMg, setDustMg] = useState(0);
  const [returnedFineness, setReturnedFineness] = useState(916);
  const [huidLot, setHuidLot] = useState("");
  const [busy, setBusy] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceResult, setVoiceResult] = useState<{
    trace_id: string;
    mode: string;
    guardrail_status: string;
    draft: {
      order_code: string;
      stage_code: string;
      reason_code: string;
      english_summary: string;
      remark_clean: string;
      scale_mismatch_warning: string;
      spoken_weights_mg_ignored: number[];
    };
  } | null>(null);
  const submitLock = useRef(false);
  const [returnError, setReturnError] = useState<string | null>(null);
  const [recorded, setRecorded] = useState<{
    eventId: string;
    netMg: number;
    hash: string;
    tunchDiff: number;
    sealed: boolean;
    karigarName: string;
  } | null>(null);

  useEffect(() => {
    fetch("/v1/orders")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        const list = (d.orders ?? []) as OrderItem[];
        setOrders(list);
        const firstOpen = list.find((o) => o.status === "IN_PROGRESS" || o.status === "ISSUED") ?? list[0];
        if (firstOpen) {
          setOrderId(firstOpen.id);
          setAnatomy((prev) => ({ ...prev, stoneMg: firstOpen.stone_mg || 0 }));
          setReturnedFineness(firstOpen.fineness || 916);
        }
      })
      .catch(() => undefined);
  }, []);

  const selectedOrder = orders.find((o) => o.id === orderId);
  const totalReturnNonGoldMg = anatomy.stoneMg + anatomy.lacWaxMg + anatomy.doriMg;
  const targetReturnMg = selectedOrder
    ? Math.max(1000, selectedOrder.issued_gold_mg - 600 + totalReturnNonGoldMg)
    : 30000;
  const netGoldMg = capturedPieceMg !== null ? Math.max(0, capturedPieceMg - totalReturnNonGoldMg) : null;
  const returnDeductionsExceed = capturedPieceMg !== null && totalReturnNonGoldMg >= capturedPieceMg;
  const tunchDelta = selectedOrder ? returnedFineness - selectedOrder.fineness : 0;

  const submitReturn = async () => {
    if (!selectedOrder || capturedPieceMg === null || submitLock.current || returnDeductionsExceed) return;
    submitLock.current = true;
    setBusy(true);
    setReturnError(null);
    try {
      const res = await fetch("/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "RETURN",
          order_id: selectedOrder.id,
          karigar_id: selectedOrder.karigar_id,
          gold_mg: capturedPieceMg,
          stone_mg: anatomy.stoneMg,
          lac_wax_mg: anatomy.lacWaxMg,
          dori_mg: anatomy.doriMg,
          scrap_mg: scrapMg,
          dust_mg: dustMg,
          returned_fineness: returnedFineness,
          huid_lot_ref: huidLot || null,
          auto_sign_karigar: false,
        }),
      });
      if (!res.ok) {
        setReturnError(await extractApiError(res, "Failed to record return event"));
        return;
      }
      const ev = (await res.json()) as {
        id?: string;
        hash?: string;
        sealed?: boolean;
        payload?: { net_gold_mg?: number };
      };
      if (!ev.id) {
        setReturnError("Server returned an incomplete return event.");
        return;
      }
      setRecorded({
        eventId: ev.id,
        netMg: ev.payload?.net_gold_mg ?? (capturedPieceMg - totalReturnNonGoldMg),
        hash: ev.hash ?? "",
        tunchDiff: tunchDelta,
        sealed: Boolean(ev.sealed),
        karigarName: selectedOrder.karigar_name,
      });
    } catch (err) {
      setReturnError(err instanceof Error ? err.message : "Network error while recording return.");
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  };

  const extractVoiceNote = async (overrideText?: string) => {
    const text = (overrideText ?? voiceText).trim();
    if (!text || voiceBusy) return;
    setVoiceBusy(true);
    setVoiceError(null);
    try {
      const res = await fetch("/v1/agents/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text, lang: "bn" }),
      });
      if (!res.ok) {
        setVoiceError(`Voice intake extraction failed (HTTP ${res.status}).`);
        return;
      }
      const data = await res.json();
      setVoiceResult(data);
      const matched = orders.find((o) => o.code === data?.draft?.order_code);
      if (matched) {
        setOrderId(matched.id);
        setReturnedFineness(matched.fineness || 916);
      }
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : "Network error reaching voice intake agent.");
    } finally {
      setVoiceBusy(false);
    }
  };

  return (
    <CounterShell
      title="Weigh return, tunch & stone deduction"
      subtitle="Captures finished piece weight, deducts stone/lac/dori weight, logs XRF/touchstone returned tunch with IS 3095 solder dilution awareness, credits katran & nyara dust, and links optional BIS HUID lots."
    >
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <span className="eyebrow">Display unit</span>
        <SegmentedControl
          ariaLabel="Return weight display unit"
          size="sm"
          value={unit}
          onChange={(v) => setUnit(v as WeightDisplayUnit)}
          options={WEIGHT_UNIT_OPTIONS}
        />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <ScalePanel
            targetMg={targetReturnMg}
            what={selectedOrder ? `returned ${selectedOrder.code}` : "returned piece"}
            capturedMg={capturedPieceMg}
            onCapture={(mg) => setCapturedPieceMg(mg)}
            cue={capturedPieceMg === null}
          />
        </div>

        <VelvetCard variant="default" padding="md" className="flex min-w-0 flex-col gap-4">
          <div>
            <label className="eyebrow block" htmlFor="ret-order">Select order</label>
            <TolaSelect
              id="ret-order"
              ariaLabel="Select order"
              value={orderId}
              onChange={(nextId) => {
                const next = orders.find((o) => o.id === nextId);
                setOrderId(nextId);
                setCapturedPieceMg(null);
                setRecorded(null);
                setReturnError(null);
                if (next) {
                  setAnatomy((prev) => ({ ...prev, stoneMg: next.stone_mg || 0 }));
                  setReturnedFineness(next.fineness || 916);
                }
              }}
              options={orders.map((o) => ({
                value: o.id,
                label: `${o.code} · ${o.title} (${o.karigar_name}) · ${o.status}`,
              }))}
              className="mt-1.5"
            />
          </div>

          <PuritySelect
            id="return-purity"
            label="Returned purity (tunch)"
            value={returnedFineness}
            onChange={setReturnedFineness}
          />

          <OrnamentAnatomyDrawer
            idPrefix="ret"
            open={anatomyOpen}
            onToggle={() => setAnatomyOpen((o) => !o)}
            grossMg={capturedPieceMg}
            fineness={returnedFineness}
            value={anatomy}
            onChange={setAnatomy}
            showBareShell={false}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="eyebrow block" htmlFor="ret-tunch">Returned tunch / XRF (ppt)</label>
              <input
                id="ret-tunch"
                type="number"
                value={returnedFineness}
                min={1}
                max={1000}
                onChange={(e) => setReturnedFineness(Math.min(1000, Math.max(1, Math.trunc(Number(e.target.value)) || 916)))}
                className={FIELD_MONO_CLS}
              />
            </div>
            <div>
              <label className="eyebrow block" htmlFor="ret-scrap">Katran scrap (mg)</label>
              <input
                id="ret-scrap"
                type="number"
                value={scrapMg}
                onChange={(e) => setScrapMg(Math.max(0, Number(e.target.value) || 0))}
                className={FIELD_MONO_CLS}
              />
            </div>
            <div>
              <label className="eyebrow block" htmlFor="ret-dust">Nyara / bhuka dust (mg)</label>
              <input
                id="ret-dust"
                type="number"
                value={dustMg}
                onChange={(e) => setDustMg(Math.max(0, Number(e.target.value) || 0))}
                className={FIELD_MONO_CLS}
              />
            </div>
          </div>

          <div>
            <label className="eyebrow block" htmlFor="ret-huid">Optional BIS AHC / HUID batch reference</label>
            <input
              id="ret-huid"
              placeholder="e.g. AHC-BLR-HUID-409 (optional)"
              value={huidLot}
              onChange={(e) => setHuidLot(e.target.value)}
              className={FIELD_MONO_CLS}
            />
          </div>

          {Math.abs(tunchDelta) >= 5 && (
            <p className="flex items-center gap-2 rounded-[14px] border border-[var(--variance-flag)]/50 bg-[var(--freeze-bg)] p-3 text-xs text-[var(--variance-flag)]">
              <TriangleExclamationFill width={14} height={14} className="shrink-0" aria-hidden="true" />
              Tunch shift detected ({selectedOrder?.fineness} → {returnedFineness} ppt). Fine-gold variance will be flagged automatically.
            </p>
          )}

          <VelvetCard variant="raised" padding="sm" className="text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[var(--ink-3)]">Net returned metal (Gross − non-gold)</span>
              {netGoldMg !== null ? (
                <Gram mg={netGoldMg} unit={unit} fine={returnedFineness} />
              ) : (
                <span className="text-[var(--ink-3)]">Waiting for scale</span>
              )}
            </div>
          </VelvetCard>

          {returnError && (
            <VelvetCard
              role="alert"
              variant="raised"
              padding="sm"
              data-testid="live-return-error"
              className="border-[var(--danger)]/45 bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-text)]"
            >
              <div className="flex items-start gap-2">
                <TriangleExclamationFill width={14} height={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{returnError}</span>
              </div>
            </VelvetCard>
          )}

          {recorded ? (
            <VelvetCard variant="gold" padding="sm" className="flex flex-col gap-3" data-testid="live-return-recorded">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusPill tone={recorded.sealed ? "sealed" : "gold"}>
                  {recorded.sealed ? "DUAL-SIGNED & SEALED" : "AWAITING KARIGAR CO-SIGNATURE"}
                </StatusPill>
                <Ticks count={recorded.sealed ? 2 : 1} waitingFor={recorded.karigarName || "karigar"} />
              </div>
              <p className="flex items-start gap-2 text-sm font-semibold text-[var(--fg)]">
                <CircleCheckFill width={16} height={16} className="mt-0.5 shrink-0 text-[var(--tola-gold-ink)]" aria-hidden="true" />
                <span>
                  {recorded.sealed
                    ? `Return sealed (${recorded.eventId}) · Net gold ${formatGrams(recorded.netMg)}`
                    : `Return recorded (${recorded.eventId}) · Net gold ${formatGrams(recorded.netMg)} · Awaiting karigar co-signature`}
                </span>
              </p>
              {!recorded.sealed && (
                <p className="text-xs leading-relaxed text-[var(--ink-3)]">
                  Counter signature recorded (tick ① of 2). Queued on {recorded.karigarName}&apos;s phone for voice read-back and Haan co-signature.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <HashChip hash={recorded.hash} label={recorded.eventId} />
                {!recorded.sealed && (
                  <NeoButton href="/karigar" size="sm" variant="paccha">
                    Co-sign on Karigar phone
                  </NeoButton>
                )}
                <NeoButton href="/jeweller/reconcile" size="sm" variant={recorded.sealed ? "paccha" : "ghost"}>
                  Run reconciliation
                </NeoButton>
              </div>
            </VelvetCard>
          ) : (
            <NeoButton
              variant="gold"
              size="md"
              fullWidth
              disabled={capturedPieceMg === null || !selectedOrder || busy || returnDeductionsExceed}
              onClick={() => void submitReturn()}
              data-testid="live-return-submit"
            >
              <span className="inline-grid">
                <span className={busy ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={busy}>
                  Sign &amp; record return
                </span>
                <span className={busy ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!busy}>
                  Recording return…
                </span>
              </span>
            </NeoButton>
          )}
        </VelvetCard>
      </div>

      <VelvetCard variant="raised" padding="md" className="mt-6" data-testid="live-voice-intake-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow">NOISY VOICE-TO-DRAFT INTAKE · GOOGLE ADK</p>
            <p className="mt-1 text-sm font-semibold text-[var(--fg)]">
              Extract order, stage &amp; rework reason from a Bengali/Hindi note — scale still owns 100% of grams
            </p>
          </div>
          <NeoButton
            size="sm"
            variant="ghost"
            onClick={() => {
              const sample = "dada solder korte giye #14 e 130 mg beshi kete geche";
              setVoiceText(sample);
              setVoiceError(null);
            }}
            data-testid="live-voice-intake-sample"
          >
            Load Bengali sample
          </NeoButton>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={voiceText}
            onChange={(e) => setVoiceText(e.target.value)}
            placeholder="e.g. dada solder korte giye #14 e 130 mg beshi kete geche"
            aria-label="Voice note transcript for intake extraction"
            className="min-h-[44px] min-w-[240px] flex-1 rounded-[12px] border border-[var(--pop-border)] bg-[var(--card-2)] px-3 text-sm text-[var(--fg)] placeholder:text-[var(--ink-3)]"
          />
          <NeoButton
            variant="gold"
            size="md"
            disabled={voiceBusy || !voiceText.trim()}
            onClick={() => void extractVoiceNote()}
            data-testid="live-voice-intake-run"
          >
            {voiceBusy ? "Extracting…" : "Extract Note (ADK)"}
          </NeoButton>
        </div>
        {voiceError && (
          <p role="alert" className="mt-2 text-xs font-medium text-[var(--danger-text)]">
            {voiceError}
          </p>
        )}
        {voiceResult && (
          <div className="mt-3 flex flex-col gap-2 rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-3 text-xs" data-testid="live-voice-intake-result">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="gold">Order {voiceResult.draft.order_code}</StatusPill>
              <StatusPill tone="neutral">Stage {voiceResult.draft.stage_code}</StatusPill>
              <StatusPill tone="neutral">Reason {voiceResult.draft.reason_code}</StatusPill>
              <StatusPill tone="sealed">{voiceResult.mode}</StatusPill>
              <StatusPill tone={voiceResult.guardrail_status === "PASS" ? "sealed" : "danger"}>
                Guardrail: {voiceResult.guardrail_status}
              </StatusPill>
            </div>
            <p className="text-[var(--fg)]">{voiceResult.draft.english_summary}</p>
            {voiceResult.draft.scale_mismatch_warning && (
              <p className="font-mono text-[11px] text-[var(--tola-gold-ink)]">
                {voiceResult.draft.scale_mismatch_warning}
              </p>
            )}
          </div>
        )}
      </VelvetCard>
    </CounterShell>
  );
}

const LIVE_KARIGAR_NAMES: Record<string, string> = {
  "p-rafiq": "Rafiq Sheikh",
  "p-manju": "Manjunath Achar",
  "p-subrata": "Subrata Pal",
};

/** /jeweller/reconcile: Multi-order reconciliation, Google ADK Forensic LoopAgent, Kharchi advances, & Settlement launcher. */
export function LiveReconcileCounter() {
  const [rows, setRows] = useState<Array<{
    order_id: string;
    order: string;
    karigar_id: string;
    issued_mg: number;
    returned_mg: number;
    piece_mg?: number;
    scrap_mg?: number;
    dust_mg?: number;
    allowed_mg?: number;
    norm_bp?: number;
    fineness?: number;
    returned_fineness?: number;
    loss_mg?: number;
    variance_mg: number;
    variance_fine_mg?: number;
    variance_inr: number;
    tunch_mismatch_flag?: boolean;
    flagged: boolean;
  }>>([]);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [reconcileError, setReconcileError] = useState<string | null>(null);
  const [selectedWaterfallOrderId, setSelectedWaterfallOrderId] = useState<string | null>(null);
  const [allowanceByOrder, setAllowanceByOrder] = useState<Record<string, number>>({});
  const [adkResult, setAdkResult] = useState<AdkMediateResponse | null>(null);
  const [adkError, setAdkError] = useState<string | null>(null);
  const [adkTarget, setAdkTarget] = useState<{ orderId: string; karigarId: string }>({
    orderId: "order-14",
    karigarId: "p-rafiq",
  });
  const [kharchiKarigar, setKharchiKarigar] = useState("p-manju");
  const [kharchiInr, setKharchiInr] = useState(1000);
  const [kharchiMsg, setKharchiMsg] = useState<string | null>(null);
  const [settlementId, setSettlementId] = useState<string | null>(null);
  const [reconciling, setReconciling] = useState(false);
  const [exposureBusy, setExposureBusy] = useState(false);
  const [exposureError, setExposureError] = useState<string | null>(null);
  const [exposureScan, setExposureScan] = useState<{
    orders_checked: number;
    writes_to_ledger: boolean;
    auto_cleared: Array<{ order_code: string; karigar_name: string; variance_mg: number }>;
    flagged: Array<{
      order_code: string;
      karigar_name: string;
      variance_mg: number;
      mode?: string;
      guardrail_status?: string;
      note_en?: string | null;
      note_bn?: string | null;
      suggested_allowance_mg?: number;
      remaining_variance_mg?: number;
      needs_both_signatures?: boolean;
    }>;
  } | null>(null);
  const [adkBusyOrder, setAdkBusyOrder] = useState<string | null>(null);
  const [kharchiBusy, setKharchiBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const reconcileLock = useRef(false);
  const adkLock = useRef(false);
  const kharchiLock = useRef(false);
  const draftLock = useRef(false);

  const runLiveReconcile = async () => {
    if (reconcileLock.current) return;
    reconcileLock.current = true;
    setReconciling(true);
    setReconcileError(null);
    try {
      const res = await fetch("/v1/reconciliation/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week: "2026-W43" }),
      });
      if (!res.ok) {
        setReconcileError(`Reconciliation run failed (HTTP ${res.status})`);
        return;
      }
      const data = await res.json();
      const nextRows = (data.rows ?? []) as typeof rows;
      setRows(nextRows);
      setExplanation(data.explanation ?? null);
      const firstFlagged = nextRows.find((r) => r.flagged) ?? nextRows[0] ?? null;
      setSelectedWaterfallOrderId(firstFlagged?.order_id ?? null);
    } catch (err) {
      setReconcileError(err instanceof Error ? err.message : "Failed to run reconciliation");
    } finally {
      reconcileLock.current = false;
      setReconciling(false);
    }
  };

  const runExposureScan = async () => {
    if (exposureBusy) return;
    setExposureBusy(true);
    setExposureError(null);
    try {
      const res = await fetch("/v1/agents/weekly-reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shop_id: "shop-shetty" }),
      });
      if (!res.ok) {
        setExposureError(`Weekly ADK exposure scan failed (HTTP ${res.status})`);
        return;
      }
      setExposureScan(await res.json());
    } catch (err) {
      setExposureError(err instanceof Error ? err.message : "Failed to run weekly ADK exposure scan");
    } finally {
      setExposureBusy(false);
    }
  };

  const runAdk = async (orderId: string, karigarId: string) => {
    if (adkLock.current) return;
    adkLock.current = true;
    setAdkBusyOrder(orderId);
    setAdkError(null);
    setAdkTarget({ orderId, karigarId });
    try {
      const res = await fetch("/v1/agents/dispute-mediate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, karigar_id: karigarId, claim_text: "Audit tunch & wastage baseline" }),
      });
      if (!res.ok) {
        setAdkError(`ADK investigation failed (HTTP ${res.status})`);
        return;
      }
      const next = (await res.json()) as AdkMediateResponse;
      setAdkResult(next);
      setSelectedWaterfallOrderId(orderId);
      if (typeof next.proposal?.recommended_allowance_mg === "number") {
        setAllowanceByOrder((prev) => ({
          ...prev,
          [orderId]: next.proposal.recommended_allowance_mg,
        }));
      }
    } catch (err) {
      setAdkError(err instanceof Error ? err.message : "Failed to reach Google ADK mediator");
    } finally {
      adkLock.current = false;
      setAdkBusyOrder(null);
    }
  };

  const addKharchi = async () => {
    if (kharchiLock.current) return;
    kharchiLock.current = true;
    setKharchiBusy(true);
    try {
      const kName = LIVE_KARIGAR_NAMES[kharchiKarigar] ?? kharchiKarigar;
      const res = await fetch("/v1/shops/shop-shetty/kharchi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ karigar_id: kharchiKarigar, amount_paise: kharchiInr * 100, note: "Counter kharchi advance" }),
      });
      if (res.ok) {
        setKharchiMsg(`Recorded ${formatInr(kharchiInr * 100)} kharchi advance for ${kName}.`);
      }
    } finally {
      kharchiLock.current = false;
      setKharchiBusy(false);
    }
  };

  const draftSettlement = async (karigarId: string) => {
    if (draftLock.current) return;
    draftLock.current = true;
    setDrafting(true);
    try {
      const res = await fetch("/v1/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ karigar_id: karigarId }),
      });
      if (res.ok) {
        const data = await res.json();
        setSettlementId(data.id);
      }
    } finally {
      draftLock.current = false;
      setDrafting(false);
    }
  };

  return (
    <CounterShell
      title="Weekly reconciliation, Google ADK mediation & kharchi"
      subtitle="Run deterministic integer-mg checks across all returned orders, inspect tunch/wastage flags with Google ADK tools, log mid-week kharchi advances, and draft registered or unregistered settlements."
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <NeoButton
            variant="gold"
            size="md"
            disabled={reconciling}
            onClick={() => void runLiveReconcile()}
            data-testid="live-run-reconcile"
          >
            <span className="inline-grid">
              <span className={reconciling ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={reconciling}>
                Run live reconciliation
              </span>
              <span className={reconciling ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!reconciling}>
                Reconciling…
              </span>
            </span>
          </NeoButton>
          <NeoButton
            variant="ghost"
            size="md"
            disabled={exposureBusy}
            onClick={() => void runExposureScan()}
            iconLeft={<ShieldCheck width={14} height={14} />}
            data-testid="live-weekly-exposure-scan"
          >
            {exposureBusy ? "Scanning exposure…" : "Weekly ADK Exposure Scan"}
          </NeoButton>
          <NeoButton
            variant="white"
            size="md"
            disabled={drafting}
            onClick={() => void draftSettlement(kharchiKarigar)}
            className="whitespace-normal text-center leading-snug"
            data-testid="live-draft-settle"
          >
            <span className="inline-grid">
              <span className={drafting ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={drafting}>
                Draft settlement for {LIVE_KARIGAR_NAMES[kharchiKarigar] ?? kharchiKarigar}
              </span>
              <span className={drafting ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!drafting}>
                Drafting statement…
              </span>
            </span>
          </NeoButton>
          {settlementId && (
            <NeoButton
              href={`/settlements/${settlementId}`}
              variant="paccha"
              size="md"
              data-testid="live-open-settlement"
              iconRight={<ArrowRight width={14} height={14} />}
            >
              Open {settlementId}
            </NeoButton>
          )}
        </div>

        {reconcileError && (
          <VelvetCard
            role="alert"
            variant="raised"
            padding="sm"
            className="border-[var(--danger)]/45 bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-text)]"
          >
            {reconcileError}
          </VelvetCard>
        )}

        {exposureError && (
          <VelvetCard
            role="alert"
            variant="raised"
            padding="sm"
            className="border-[var(--danger)]/45 bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-text)]"
          >
            {exposureError}
          </VelvetCard>
        )}

        {exposureScan && (
          <VelvetCard variant="raised" padding="md" data-testid="weekly-exposure-result">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">SATURDAY / MONDAY EXPOSURE AGENT · LOOPAGENT</p>
                <StatusPill tone="sealed">
                  {exposureScan.auto_cleared.length} auto-cleared (0 LLM calls)
                </StatusPill>
                <StatusPill tone={exposureScan.flagged.length > 0 ? "danger" : "sealed"}>
                  {exposureScan.flagged.length} flagged
                </StatusPill>
              </div>
              <span className="font-mono text-xs text-[var(--ink-3)]">
                writes_to_ledger = {String(exposureScan.writes_to_ledger)}
              </span>
            </div>
            {exposureScan.flagged.length > 0 ? (
              <div className="mt-3 flex flex-col gap-2.5">
                {exposureScan.flagged.map((f) => (
                  <div
                    key={f.order_code}
                    className="rounded-[14px] border border-[var(--variance-flag)]/45 bg-[var(--freeze-bg)] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--fg)]">
                        {f.order_code} · {f.karigar_name} · +{formatGrams(f.variance_mg)}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {f.mode && <StatusPill tone="gold">{f.mode}</StatusPill>}
                        {f.guardrail_status && (
                          <StatusPill tone={f.guardrail_status === "PASS" ? "sealed" : "danger"}>
                            Guardrail {f.guardrail_status}
                          </StatusPill>
                        )}
                      </div>
                    </div>
                    {f.note_en && <p className="mt-2 text-[var(--fg)]">{f.note_en}</p>}
                    {f.note_bn && (
                      <p lang="bn" className="mt-1 whitespace-pre-line text-[var(--fg-2)]">
                        {f.note_bn}
                      </p>
                    )}
                    {typeof f.suggested_allowance_mg === "number" && (
                      <p className="mt-2 font-mono text-[11px] text-[var(--ink-3)]">
                        Option A: {formatGrams(f.suggested_allowance_mg)} rework allowance ·{" "}
                        {formatGrams(f.remaining_variance_mg ?? 0)} carried in metal · Both humans must co-sign
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--paccha-text)]">
                All {exposureScan.orders_checked} returned order(s) cleared within norm.
              </p>
            )}
          </VelvetCard>
        )}

        {explanation && (
          <VelvetCard variant="raised" padding="sm" className="text-sm text-[var(--fg-2)]">
            {explanation}
          </VelvetCard>
        )}

        {rows.length > 0 && (
          <ListGroup>
            {rows.map((r) => (
              <ListRow
                key={r.order_id}
                title={`${r.order} · ${LIVE_KARIGAR_NAMES[r.karigar_id] ?? r.karigar_id}`}
                subtitle={`Issued ${formatGrams(r.issued_mg)} · Returned ${formatGrams(r.returned_mg)} · Variance ${r.variance_mg >= 0 ? "+" : ""}${formatGrams(r.variance_mg)}`}
                status={
                  <div className="flex flex-wrap items-center gap-2">
                    {r.tunch_mismatch_flag && <StatusPill tone="danger">Tunch mismatch</StatusPill>}
                    <StatusPill tone={r.flagged ? "danger" : "sealed"}>
                      {r.flagged ? `Flagged (≈ ₹${r.variance_inr})` : "Within norm"}
                    </StatusPill>
                    <button
                      type="button"
                      onClick={() => setSelectedWaterfallOrderId(r.order_id)}
                      className="min-h-[44px] border-2 border-[var(--pop-border)] bg-[var(--card-2)] px-3 font-mono text-xs font-semibold text-[var(--fg)] hover:border-[var(--tola-gold-border)]"
                    >
                      Waterfall
                    </button>
                    {r.flagged && (
                      <NeoButton
                        size="sm"
                        variant="ghost"
                        disabled={adkBusyOrder !== null}
                        onClick={() => void runAdk(r.order_id, r.karigar_id)}
                        iconLeft={<ShieldCheck width={14} height={14} />}
                      >
                        <span className="inline-grid">
                          <span className={adkBusyOrder === r.order_id ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={adkBusyOrder === r.order_id}>
                            ADK Investigate
                          </span>
                          <span className={adkBusyOrder === r.order_id ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={adkBusyOrder !== r.order_id}>
                            Investigating…
                          </span>
                        </span>
                      </NeoButton>
                    )}
                  </div>
                }
              />
            ))}
          </ListGroup>
        )}

        {(() => {
          const activeRow =
            rows.find((r) => r.order_id === selectedWaterfallOrderId) ??
            rows.find((r) => r.flagged) ??
            rows[0];
          if (!activeRow) return null;
          const scrapMg = activeRow.scrap_mg ?? 0;
          const dustMg = activeRow.dust_mg ?? 0;
          const pieceMg = activeRow.piece_mg ?? Math.max(0, activeRow.returned_mg - scrapMg - dustMg);
          const allowedMg =
            activeRow.allowed_mg ?? Math.max(0, activeRow.issued_mg - activeRow.returned_mg - activeRow.variance_mg);
          const recMg =
            adkResult && adkTarget.orderId === activeRow.order_id
              ? adkResult.proposal.recommended_allowance_mg
              : null;
          return (
            <MassBalanceWaterfall
              orderCode={activeRow.order}
              karigarName={LIVE_KARIGAR_NAMES[activeRow.karigar_id] ?? activeRow.karigar_id}
              issuedMg={activeRow.issued_mg}
              pieceMg={pieceMg}
              scrapMg={scrapMg}
              dustMg={dustMg}
              allowedMg={allowedMg}
              varianceMg={activeRow.variance_mg}
              fineness={activeRow.fineness ?? 916}
              allowanceMg={allowanceByOrder[activeRow.order_id] ?? 0}
              recommendedAllowanceMg={recMg}
              onAllowanceChange={(next) =>
                setAllowanceByOrder((prev) => ({
                  ...prev,
                  [activeRow.order_id]: next.allowanceMg,
                }))
              }
              testId="live-mass-balance-waterfall"
            />
          );
        })()}

        <AdkForensicInspector
          key={adkResult?.trace_id ?? "idle"}
          trace={adkResult}
          busy={adkBusyOrder !== null}
          error={adkError}
          orderId={adkTarget.orderId}
          karigarId={adkTarget.karigarId}
          claimText="Audit tunch & wastage baseline"
          defaultExpanded={Boolean(adkResult || adkError)}
          showTriggerButton
          onTraceChange={(next) => {
            setAdkResult(next);
            if (typeof next.proposal?.recommended_allowance_mg === "number") {
              setAllowanceByOrder((prev) => ({
                ...prev,
                [adkTarget.orderId]: next.proposal.recommended_allowance_mg,
              }));
            }
          }}
          testId="live-adk-panel"
        />

        <VelvetCard variant="raised" padding="md">
          <p className="eyebrow">Log mid-week kharchi advance (deducted at settlement)</p>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div className="min-w-0 flex-1 sm:min-w-[240px] sm:flex-none">
              <label className="eyebrow block" htmlFor="kh-karigar">Karigar</label>
              <TolaSelect
                id="kh-karigar"
                ariaLabel="Karigar"
                value={kharchiKarigar}
                onChange={setKharchiKarigar}
                options={[
                  { value: "p-rafiq", label: "Rafiq Sheikh (GST-reg)" },
                  { value: "p-manju", label: "Manjunath Achar (Unregistered)" },
                  { value: "p-subrata", label: "Subrata Pal (Unregistered)" },
                ]}
                className="mt-1.5"
              />
            </div>
            <div className="w-full sm:w-36">
              <label className="eyebrow block" htmlFor="kh-amt">Advance (₹)</label>
              <input
                id="kh-amt"
                type="number"
                value={kharchiInr}
                onChange={(e) => setKharchiInr(Math.max(0, Number(e.target.value) || 0))}
                className={FIELD_MONO_CLS}
              />
            </div>
            <NeoButton
              variant="white"
              size="md"
              disabled={kharchiBusy}
              onClick={() => void addKharchi()}
              data-testid="live-add-kharchi"
            >
              <span className="inline-grid">
                <span className={kharchiBusy ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={kharchiBusy}>
                  Record kharchi
                </span>
                <span className={kharchiBusy ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!kharchiBusy}>
                  Recording…
                </span>
              </span>
            </NeoButton>
          </div>
          {kharchiMsg && <p className="mt-3 text-xs font-medium text-[var(--paccha-text)]">{kharchiMsg}</p>}
        </VelvetCard>
      </div>
    </CounterShell>
  );
}
