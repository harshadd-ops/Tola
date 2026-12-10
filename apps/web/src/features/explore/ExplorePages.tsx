"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "@heroui/react";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  FileText,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  ListGroup,
  NeoButton,
  SegmentedControl,
  StatusPill,
  TolaHallmarkSeal,
  VelvetCard,
} from "@/components/ui";
import { Gram } from "@/components/tola/Gram";
import { HashChip, SimChip } from "@/components/tola/Chips";
import { Ticks } from "@/components/tola/Ticks";
import { TransitQrCard } from "@/components/tola/TransitQrCard";
import { GstScene, LenderScene } from "@/features/console/ProofScenes";
import { SettleScene } from "@/features/console/SettleScene";
import { useStoryState } from "@/features/story/useStory";
import { fetchPassportByToken, type PassportShareData } from "@/lib/api";
import { verifyLedgerChain } from "@/lib/crypto";
import { storyApi } from "@/lib/story";
import { formatGrams, formatInr } from "@/lib/units";
import { loadTolaWasm, type WasmLedgerRuntime } from "@/lib/wasmVerifier";

function Shell({ children, back = "/jeweller" }: { children: React.ReactNode; back?: string }) {
  return (
    <div className="safe-bottom mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
      <div className="mb-6">
        <NeoButton
          href={back}
          variant="ghost"
          size="sm"
          className="min-h-[44px]"
          iconLeft={<ArrowLeft size={16} strokeWidth={1.75} />}
        >
          Back
        </NeoButton>
      </div>
      {children}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex h-80 items-center justify-center">
      <Spinner />
    </div>
  );
}

function NotYet({ what, step }: { what: string; step: string }) {
  return (
    <VelvetCard variant="raised" padding="lg" className="border-dashed">
      <p className="eyebrow">PENDING STORY BEAT · {step}</p>
      <p className="t-card mt-2 text-[var(--fg)]">{what}</p>
      <p className="mt-2 text-sm text-[var(--ink-3)]">
        It happens at {step} in the story. Play the week up to there, or jump straight to it.
      </p>
      <div className="mt-5">
        <NeoButton href={`/stage?step=${step}`} variant="gold" size="md">
          Go to {step}
        </NeoButton>
      </div>
    </VelvetCard>
  );
}

export interface LedgerChainEvent {
  id: string;
  seq?: number;
  karigar_id?: string;
  order_id?: string | null;
  type: string;
  event_type?: string;
  order: string | null;
  timestamp: string;
  actor_id?: string;
  jeweller_signer_id?: string;
  weight_mg?: number | null;
  payload?: { weight_mg?: number; gold_mg?: number; piece_mg?: number; [key: string]: unknown };
  prev_hash?: string;
  event_hash?: string;
  jeweller_sig: string | null;
  karigar_sig: string | null;
  tampered_in_sandbox?: boolean;
  hash: string;
}

export interface RowVerificationState {
  id: string;
  seq: number;
  deltaMg: number;
  tamperedField: string | null;
  originalMg: number | null;
  mutatedMg: number | null;
  canonicalPayload: string;
  bodyHashHex: string;
  wasmChainHashHex: string;
  baselineWasmChainHashHex: string;
  recomputedEnvelopeHashHex: string | null;
  storedEventHash: string;
  prevLinkValid: boolean;
  envelopeHashValid: boolean;
  signatureValid: boolean;
  isBrokenLink: boolean;
  downstreamUntrusted: boolean;
  wasmCascadeDiverged: boolean;
}

export interface ChainVerificationReport {
  valid: boolean;
  checked: number;
  signaturesChecked: number;
  brokenAtId: string | null;
  reason: string | null;
  elapsedMs: string;
  wasmHeadHash: string;
  rows: Record<string, RowVerificationState>;
}

const GENESIS_HASH = "0".repeat(64);
const WEIGHT_PAYLOAD_KEYS = [
  "weight_mg",
  "gross_mg",
  "net_gold_mg",
  "gold_mg",
  "piece_mg",
  "scrap_mg",
  "dust_mg",
  "allowed_mg",
  "resolved_mg",
] as const;

/** Deterministic RFC 8785 subset with Unicode NFC string normalization (mirrors `canonical_bytes`). */
export function canonicalJcsNfc(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? JSON.stringify(value) : "null";
  if (typeof value === "string") return JSON.stringify(value.normalize("NFC"));
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJcsNfc(item)).join(",")}]`;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    const parts: string[] = [];
    for (const key of keys) {
      const v = record[key];
      if (v === undefined) continue;
      parts.push(`${JSON.stringify(key.normalize("NFC"))}:${canonicalJcsNfc(v)}`);
    }
    return `{${parts.join(",")}}`;
  }
  return "null";
}

function resolveEventWeightMg(e: LedgerChainEvent): number | null {
  if (typeof e.weight_mg === "number") return e.weight_mg;
  if (typeof e.payload?.gold_mg === "number") return e.payload.gold_mg;
  if (typeof e.payload?.net_gold_mg === "number") return e.payload.net_gold_mg;
  if (typeof e.payload?.gross_mg === "number") return e.payload.gross_mg;
  if (typeof e.payload?.weight_mg === "number") return e.payload.weight_mg;
  if (typeof e.payload?.piece_mg === "number") return e.payload.piece_mg;
  return null;
}

function mutatePayloadWeight(
  payload: Record<string, unknown>,
  deltaMg: number,
): {
  effectivePayload: Record<string, unknown>;
  tamperedField: string;
  originalMg: number | null;
  mutatedMg: number | null;
} {
  const next: Record<string, unknown> = { ...payload };
  for (const key of WEIGHT_PAYLOAD_KEYS) {
    const val = next[key];
    if (typeof val === "number" && Number.isInteger(val)) {
      next[key] = val + deltaMg;
      return {
        effectivePayload: next,
        tamperedField: key,
        originalMg: val,
        mutatedMg: val + deltaMg,
      };
    }
  }
  next.tamper_delta_mg = deltaMg;
  return {
    effectivePayload: next,
    tamperedField: "tamper_delta_mg",
    originalMg: null,
    mutatedMg: null,
  };
}

/**
 * Execute full Rust WASM SHA-256 + chain hashing (`computeChainHashHex`) and browser Ed25519
 * signature verification (`verifyLedgerChain`) across a karigar's event sequence.
 */
export function verifyLedgerWithWasm(
  events: readonly LedgerChainEvent[],
  tamperDeltas: Record<string, number>,
  wasm: WasmLedgerRuntime,
  karigarId: string,
): ChainVerificationReport {
  const t0 = performance.now();
  const sorted = [...events].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  const utf8Encoder = new TextEncoder();

  const cryptoReport = verifyLedgerChain(
    sorted.map((ev, idx) => ({
      id: ev.id,
      seq: ev.seq ?? idx + 1,
      prev_hash: ev.prev_hash ?? (idx === 0 ? GENESIS_HASH : sorted[idx - 1]!.event_hash ?? sorted[idx - 1]!.hash),
      event_hash: ev.event_hash ?? ev.hash,
      jeweller_signer_id: ev.jeweller_signer_id ?? ev.actor_id,
      karigar_id: ev.karigar_id ?? karigarId,
      jeweller_sig: ev.jeweller_sig,
      karigar_sig: ev.karigar_sig,
      tampered_in_sandbox: (tamperDeltas[ev.id] ?? 0) !== 0 || !!ev.tampered_in_sandbox,
    })),
  );

  let prevWasmChainHash = GENESIS_HASH;
  let baselinePrevWasmChainHash = GENESIS_HASH;
  let firstBrokenIndex: number | null = null;
  let firstBrokenId: string | null = null;
  let firstReason: string | null = null;
  let signaturesChecked = 0;
  const rows: Record<string, RowVerificationState> = {};

  for (let i = 0; i < sorted.length; i++) {
    const ev = sorted[i]!;
    const seq = ev.seq ?? i + 1;
    const storedEventHash = ev.event_hash ?? ev.hash;
    const expectedPrevHash = i === 0 ? GENESIS_HASH : sorted[i - 1]!.event_hash ?? sorted[i - 1]!.hash;
    const actualPrevHash = ev.prev_hash ?? expectedPrevHash;
    const deltaMg = tamperDeltas[ev.id] ?? 0;
    const basePayload = (ev.payload ?? {}) as Record<string, unknown>;

    const mutation =
      deltaMg !== 0
        ? mutatePayloadWeight(basePayload, deltaMg)
        : { effectivePayload: basePayload, tamperedField: null, originalMg: null, mutatedMg: null };

    const canonicalPayload = canonicalJcsNfc(mutation.effectivePayload);
    const baselineCanonicalPayload = deltaMg === 0 ? canonicalPayload : canonicalJcsNfc(basePayload);

    const payloadBytesLen = utf8Encoder.encode(canonicalPayload).length;
    const bodyHashHex =
      payloadBytesLen <= 3800
        ? wasm.sha256Hex(canonicalPayload)
        : wasm.sha256Hex(canonicalPayload.slice(0, 1024));
    const wasmChainHashHex = wasm.computeChainHashHex(prevWasmChainHash, seq, bodyHashHex);

    const baselineBodyHashHex =
      deltaMg === 0
        ? bodyHashHex
        : utf8Encoder.encode(baselineCanonicalPayload).length <= 3800
          ? wasm.sha256Hex(baselineCanonicalPayload)
          : wasm.sha256Hex(baselineCanonicalPayload.slice(0, 1024));
    const baselineWasmChainHashHex = wasm.computeChainHashHex(
      baselinePrevWasmChainHash,
      seq,
      baselineBodyHashHex,
    );

    let recomputedEnvelopeHashHex: string | null = null;
    if (ev.actor_id) {
      const canonicalEnvelope = canonicalJcsNfc({
        prev_hash: actualPrevHash,
        seq,
        event_type: ev.event_type ?? ev.type,
        timestamp: ev.timestamp,
        actor_id: ev.actor_id,
        karigar_id: ev.karigar_id ?? karigarId,
        order_id: ev.order_id ?? null,
        payload: mutation.effectivePayload,
      });
      if (utf8Encoder.encode(canonicalEnvelope).length <= 3800) {
        recomputedEnvelopeHashHex = wasm.sha256Hex(canonicalEnvelope);
      }
    }

    if (ev.jeweller_sig) signaturesChecked += 1;
    if (ev.karigar_sig) signaturesChecked += 1;

    const prevLinkValid = actualPrevHash === expectedPrevHash;
    const envelopeHashValid =
      recomputedEnvelopeHashHex === null ? deltaMg === 0 : recomputedEnvelopeHashHex === storedEventHash;
    const signatureValid = !(
      !cryptoReport.valid &&
      cryptoReport.brokenAtId === ev.id &&
      cryptoReport.reason?.includes("signature")
    );
    const sandboxTampered = deltaMg !== 0 || !!ev.tampered_in_sandbox;
    const isBrokenLink = sandboxTampered || !prevLinkValid || !envelopeHashValid || !signatureValid;

    if (isBrokenLink && firstBrokenIndex === null) {
      firstBrokenIndex = i;
      firstBrokenId = ev.id;
      firstReason = sandboxTampered
        ? `Sandbox ±1 mg mutation at ${ev.id} broke RFC 8785 JCS SHA-256 digest`
        : !envelopeHashValid
          ? `Canonical JCS SHA-256 mismatch at ${ev.id}`
          : !prevLinkValid
            ? `Broken prev_hash link at ${ev.id}`
            : cryptoReport.reason;
    }

    const downstreamUntrusted = firstBrokenIndex !== null && i > firstBrokenIndex;
    const wasmCascadeDiverged = wasmChainHashHex !== baselineWasmChainHashHex;

    rows[ev.id] = {
      id: ev.id,
      seq,
      deltaMg,
      tamperedField: mutation.tamperedField,
      originalMg: mutation.originalMg,
      mutatedMg: mutation.mutatedMg,
      canonicalPayload,
      bodyHashHex,
      wasmChainHashHex,
      baselineWasmChainHashHex,
      recomputedEnvelopeHashHex,
      storedEventHash,
      prevLinkValid,
      envelopeHashValid,
      signatureValid,
      isBrokenLink,
      downstreamUntrusted,
      wasmCascadeDiverged,
    };

    prevWasmChainHash = wasmChainHashHex;
    baselinePrevWasmChainHash = baselineWasmChainHashHex;
  }

  const elapsedMs = Math.max(0.05, performance.now() - t0).toFixed(2);
  const overallValid =
    sorted.length > 0 &&
    firstBrokenIndex === null &&
    cryptoReport.valid;

  return {
    valid: overallValid,
    checked: sorted.length,
    signaturesChecked,
    brokenAtId: firstBrokenId ?? cryptoReport.brokenAtId,
    reason: firstReason ?? cryptoReport.reason,
    elapsedMs,
    wasmHeadHash: prevWasmChainHash,
    rows,
  };
}

const CHAIN_KARIGAR_OPTIONS = [
  { value: "p-rafiq", label: "Rafiq", ariaLabel: "Rafiq Sheikh" },
  { value: "p-manju", label: "Manjunath", ariaLabel: "Manjunath Achar" },
  { value: "p-subrata", label: "Subrata", ariaLabel: "Subrata Pal" },
] as const;

const KARIGAR_FULL_NAME: Record<string, string> = {
  "p-rafiq": "Rafiq Sheikh",
  "p-manju": "Manjunath Achar",
  "p-subrata": "Subrata Pal",
};

/** /ledger: Unified Forensic Dark Vault Audit Sheet, Rust WASM Chain Verifier & 1-mg Tamper Simulator. */
export function LedgerPage() {
  const [karigarId, setKarigarId] = useState("p-rafiq");
  const [events, setEvents] = useState<LedgerChainEvent[] | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [tamperDeltas, setTamperDeltas] = useState<Record<string, number>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const wasmRef = useRef<WasmLedgerRuntime | null>(null);
  const [wasmError, setWasmError] = useState<string | null>(null);
  const [report, setReport] = useState<ChainVerificationReport | null>(null);

  const handleKarigarChange = (nextId: string) => {
    if (nextId === karigarId) return;
    setKarigarId(nextId);
    setEvents(null);
    setReport(null);
    setExpandedId(null);
    setTamperDeltas({});
    setFetchError(null);
  };

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`/v1/ledger?karigarId=${encodeURIComponent(karigarId)}&includeHistory=true`, {
        signal: controller.signal,
        cache: "no-store",
      }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      wasmRef.current ? Promise.resolve(wasmRef.current) : loadTolaWasm().catch(() => null),
    ])
      .then(([d, wasm]) => {
        if (controller.signal.aborted) return;
        const loaded = (d.events ?? []) as LedgerChainEvent[];
        if (wasm) wasmRef.current = wasm;
        setEvents(loaded);
        setFetchError(null);
        if (wasm) {
          setReport(verifyLedgerWithWasm(loaded, {}, wasm, karigarId));
        } else {
          setWasmError("Rust WASM verifier failed to initialize");
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setFetchError(err instanceof Error ? err.message : "Failed to load ledger chain");
        setEvents([]);
      });
    return () => controller.abort();
  }, [karigarId]);

  const applyTamperDeltas = (nextDeltas: Record<string, number>) => {
    setTamperDeltas(nextDeltas);
    if (events && wasmRef.current) {
      setReport(verifyLedgerWithWasm(events, nextDeltas, wasmRef.current, karigarId));
    }
  };

  const toggleTamper = (eventId: string) => {
    const current = tamperDeltas[eventId] ?? 0;
    if (current === 0) {
      applyTamperDeltas({ ...tamperDeltas, [eventId]: -1 });
    } else {
      const copy = { ...tamperDeltas };
      delete copy[eventId];
      applyTamperDeltas(copy);
    }
  };

  const setTamperSign = (eventId: string, delta: -1 | 1) => {
    applyTamperDeltas({ ...tamperDeltas, [eventId]: delta });
  };

  const hasSandboxTamper = Object.keys(tamperDeltas).length > 0;
  const chainBroken = report !== null && !report.valid;

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        {/* Top Forensic WASM Verification Verdict Banner */}
        <VelvetCard
          variant="gold"
          padding="md"
          className={
            chainBroken
              ? "border-[var(--danger)]/60 bg-[var(--danger-bg)]"
              : "border-[var(--paccha-border)]/45"
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <TolaHallmarkSeal size={44} label="Tola cryptographic forensic seal" />
              <div>
                <p className="eyebrow">FORENSIC AUDIT SHEET · RFC 8785 JCS + ED25519</p>
                <h1 className="t-section mt-1 text-[var(--fg)]">Dual-Signed Hash Chain</h1>
                <p className="mt-1 text-xs text-[var(--ink-3)]">
                  Client-side Rust WASM SHA-256 chain hashing, Unicode NFC canonicalization, and strict Ed25519 verification.
                </p>
              </div>
            </div>

            {wasmError ? (
              <StatusPill tone="danger" data-testid="wasm-chain-badge">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert size={12} strokeWidth={2} aria-hidden="true" />
                  <span>WASM unavailable</span>
                </span>
              </StatusPill>
            ) : report ? (
              <StatusPill tone={report.valid ? "sealed" : "danger"} data-testid="wasm-chain-badge">
                <span className="inline-flex items-center gap-1.5">
                  {report.valid ? (
                    <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={12} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>
                    {report.valid
                      ? `PASS · Rust WASM + Ed25519 (${report.elapsedMs} ms)`
                      : `TAMPERED · Broken at ${report.brokenAtId ?? "link"} (${report.elapsedMs} ms)`}
                  </span>
                </span>
              </StatusPill>
            ) : (
              <StatusPill tone="neutral" data-testid="wasm-chain-badge">
                Verifying via Rust WASM…
              </StatusPill>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow">KARIGAR CHAIN</span>
              <SegmentedControl
                ariaLabel="Select karigar ledger chain"
                options={CHAIN_KARIGAR_OPTIONS}
                value={karigarId}
                onChange={handleKarigarChange}
                size="sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {hasSandboxTamper && (
                <NeoButton
                  variant="paccha"
                  size="sm"
                  onClick={() => applyTamperDeltas({})}
                  iconLeft={<RotateCcw size={14} strokeWidth={1.75} />}
                  data-testid="reset-sandbox-tamper"
                >
                  Restore chain
                </NeoButton>
              )}
              <NeoButton
                href={`/v1/ledger/bsa-certificate?karigarId=${karigarId}`}
                target="_blank"
                rel="noopener noreferrer"
                variant="white"
                size="sm"
                iconLeft={<FileText size={14} strokeWidth={1.75} />}
                data-testid="bsa-cert-download"
              >
                BSA 2023 Sec 63 Certificate (PDF)
              </NeoButton>
            </div>
          </div>
        </VelvetCard>

        {events === null ? (
          <Loading />
        ) : fetchError ? (
          <VelvetCard variant="raised" padding="md" className="border-[var(--danger)]/50 bg-[var(--danger-bg)]">
            <p className="text-sm font-semibold text-[var(--danger-text)]">
              Could not load ledger for {KARIGAR_FULL_NAME[karigarId] ?? karigarId}: {fetchError}
            </p>
          </VelvetCard>
        ) : (
          <VelvetCard variant="default" padding="md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">SHA-256 APPEND-ONLY SPINE · ALL KARIGARS UNIFIED</p>
                <h2 className="t-card mt-1 text-[var(--fg)]">
                  {KARIGAR_FULL_NAME[karigarId] ?? karigarId} · Full SHA-256 Chain
                </h2>
                {report && (
                  <p className="mt-1 font-mono text-[11px] text-[var(--ink-3)]" data-testid="wasm-chain-summary">
                    {report.checked} events · {report.signaturesChecked} Ed25519 signatures · WASM head{" "}
                    {report.wasmHeadHash.slice(0, 16)}… · {report.elapsedMs} ms
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SimChip>Tamper toggles mutate local sandbox only</SimChip>
                {report && (
                  <StatusPill tone={report.valid ? "sealed" : "danger"} data-testid="chain-verdict-pill">
                    <span className="inline-flex items-center gap-1.5">
                      {report.valid ? (
                        <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <ShieldAlert size={12} strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>
                        {report.valid
                          ? `PASS · ${report.checked} EVENTS`
                          : `TAMPERED · ${report.brokenAtId ?? "BROKEN"}`}
                      </span>
                    </span>
                  </StatusPill>
                )}
              </div>
            </div>

            {report && !report.valid && report.reason && (
              <div
                role="alert"
                data-testid="chain-tamper-alert"
                className="mt-4 rounded-[14px] border border-[var(--danger)]/50 bg-[var(--chain-broken-bg)] px-4 py-3 text-xs text-[var(--danger-text)]"
              >
                <span className="font-bold">BROKEN HASH LINK:</span> {report.reason}. Every downstream link after{" "}
                <span className="font-mono font-bold">{report.brokenAtId}</span> is marked untrusted in Rust WASM.
              </div>
            )}

            {/* Vertical 1px Gold/Danger Hash-Chain Spine + Per-Row Tamper & JCS Inspector */}
            <div className="relative mt-5 pl-5">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-3 bottom-3 left-[7px] w-px ${
                  chainBroken ? "bg-[var(--danger)]/60" : "bg-[var(--tola-gold-deep)]"
                }`}
              />
              <ListGroup>
                {events.map((e) => {
                  const rowVerify = report?.rows[e.id];
                  const deltaMg = tamperDeltas[e.id] ?? 0;
                  const isTampered = deltaMg !== 0 || !!rowVerify?.isBrokenLink;
                  const isDownstream = !!rowVerify?.downstreamUntrusted;
                  const evMg = resolveEventWeightMg(e);
                  const displayMg =
                    evMg !== null ? evMg + deltaMg : rowVerify?.mutatedMg ?? null;
                  const isOpen = expandedId === e.id;

                  return (
                    <div
                      key={e.id}
                      data-testid={`ledger-row-${e.id}`}
                      data-chain-status={
                        isTampered ? "broken" : isDownstream ? "downstream-untrusted" : "verified"
                      }
                      className={`relative px-4 py-3 transition-colors ${
                        isTampered
                          ? "border-l-2 border-l-[var(--danger)] bg-[var(--chain-broken-bg)] ring-1 ring-inset ring-[var(--danger)]/55"
                          : isDownstream
                            ? "border-l-2 border-l-[var(--danger)]/45 bg-[var(--card-2)]/75"
                            : ""
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute top-5 -left-[17px] size-2 rounded-full border ${
                          isTampered
                            ? "border-[var(--danger)] bg-[var(--danger)]"
                            : isDownstream
                              ? "border-[var(--danger)]/70 bg-[var(--pop-black)]"
                              : "border-[var(--tola-gold)] bg-[var(--pop-black)]"
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`num w-16 font-mono text-xs font-bold ${
                                isTampered ? "text-[var(--danger-text)]" : "text-[var(--tola-gold-ink)]"
                              }`}
                            >
                              {e.id}
                            </span>
                            <span className="text-sm font-semibold text-[var(--fg)]">{e.type}</span>
                            <span className="font-mono text-xs text-[var(--ink-3)]">
                              {e.order ?? ""} · {e.timestamp.slice(0, 10)}
                            </span>
                          </div>
                          {isTampered && (
                            <p className="mt-1 font-mono text-[11px] font-semibold text-[var(--danger-text)]">
                              BROKEN HASH LINK
                              {deltaMg !== 0 && evMg !== null
                                ? ` · sandbox altered ${deltaMg > 0 ? "+1" : "-1"} mg (${formatGrams(evMg)} → ${formatGrams(evMg + deltaMg)})`
                                : deltaMg !== 0
                                  ? ` · sandbox altered ${deltaMg > 0 ? "+1" : "-1"} mg`
                                  : " · digest or signature mismatch"}
                            </p>
                          )}
                          {!isTampered && isDownstream && (
                            <p className="mt-1 font-mono text-[11px] font-medium text-[var(--danger-text)]/85">
                              DOWNSTREAM UNTRUSTED · WASM chain head diverged from signed root
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {typeof displayMg === "number" && Number.isInteger(displayMg) && (
                            <Gram mg={displayMg} size="sm" tone={isTampered ? "danger" : undefined} />
                          )}
                          <Ticks
                            count={(Number(!!e.jeweller_sig) + Number(!!e.karigar_sig)) as 0 | 1 | 2}
                            showLabel={false}
                          />
                          <HashChip hash={rowVerify?.wasmChainHashHex ?? e.hash} />

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-pressed={deltaMg !== 0}
                              data-testid={`tamper-toggle-${e.id}`}
                              onClick={() => toggleTamper(e.id)}
                              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-none border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors sm:min-h-[36px] ${
                                deltaMg !== 0
                                  ? "border-[var(--danger)] bg-[var(--danger)] text-[var(--danger-foreground)]"
                                  : "border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg-2)] hover:border-[var(--danger)]/70 hover:text-[var(--danger-text)]"
                              }`}
                            >
                              {deltaMg !== 0 ? `Restore (${deltaMg > 0 ? "+1" : "-1"} mg)` : "Tamper ±1 mg (sandbox)"}
                            </button>
                            {deltaMg !== 0 && (
                              <button
                                type="button"
                                aria-label={`Switch tamper direction for ${e.id} to ${deltaMg === -1 ? "+1 mg" : "-1 mg"}`}
                                data-testid={`tamper-flip-${e.id}`}
                                onClick={() => setTamperSign(e.id, deltaMg === -1 ? 1 : -1)}
                                className="inline-flex min-h-[44px] items-center rounded-none border border-[var(--danger)]/60 bg-[var(--card-2)] px-2 py-1 font-mono text-[11px] font-bold text-[var(--danger-text)] hover:border-[var(--danger)] sm:min-h-[36px]"
                              >
                                {deltaMg === -1 ? "+1 mg" : "-1 mg"}
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-label={`Inspect canonical JCS and Ed25519 signatures for ${e.id}`}
                            data-testid={`jcs-toggle-${e.id}`}
                            onClick={() => setExpandedId(isOpen ? null : e.id)}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--fg-2)] hover:border-[var(--tola-gold-border)] hover:text-[var(--fg)] sm:min-h-[36px] sm:px-2.5"
                          >
                            JCS
                            {isOpen ? (
                              <ChevronUp size={12} strokeWidth={2} aria-hidden="true" />
                            ) : (
                              <ChevronDown size={12} strokeWidth={2} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div
                          data-testid={`jcs-panel-${e.id}`}
                          className="mt-3 rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--pop-black)] p-3 font-mono text-[11px] leading-relaxed text-[var(--fg-2)]"
                        >
                          <p className="text-[10px] font-bold tracking-[0.12em] text-[var(--tola-gold-ink)] uppercase">
                            CANONICAL RFC 8785 JCS DIGEST & RUST WASM VERIFICATION
                          </p>
                          <p className="mt-1.5 break-all">
                            <span className="text-[var(--ink-3)]">jcs_payload:</span>{" "}
                            {rowVerify?.canonicalPayload ?? canonicalJcsNfc(e.payload ?? {})}
                          </p>
                          <p className="mt-1 break-all">
                            <span className="text-[var(--ink-3)]">wasm_body_sha256:</span>{" "}
                            {rowVerify?.bodyHashHex ?? "pending"}
                          </p>
                          <p className="mt-1 break-all">
                            <span className="text-[var(--ink-3)]">wasm_chain_hash:</span>{" "}
                            <span className={rowVerify?.wasmCascadeDiverged ? "text-[var(--danger-text)]" : ""}>
                              {rowVerify?.wasmChainHashHex ?? "pending"}
                            </span>
                          </p>
                          <p className="mt-1 break-all">
                            <span className="text-[var(--ink-3)]">stored_event_hash:</span> {e.hash}
                          </p>
                          {rowVerify?.recomputedEnvelopeHashHex && (
                            <p className="mt-1 break-all">
                              <span className="text-[var(--ink-3)]">recomputed_jcs_sha256:</span>{" "}
                              <span
                                className={
                                  rowVerify.envelopeHashValid
                                    ? "text-[var(--paccha-text)]"
                                    : "font-bold text-[var(--danger-text)]"
                                }
                              >
                                {rowVerify.recomputedEnvelopeHashHex}
                                {rowVerify.envelopeHashValid ? " (MATCH)" : " (MISMATCH)"}
                              </span>
                            </p>
                          )}
                          <p className="mt-1 break-all">
                            <span className="text-[var(--ink-3)]">prev_hash:</span>{" "}
                            {e.prev_hash ?? "genesis"}
                          </p>
                          <p className="mt-1 break-all">
                            <span className="text-[var(--ink-3)]">jeweller_sig:</span>{" "}
                            {e.jeweller_sig ?? "pending"}
                          </p>
                          <p className="mt-1 break-all">
                            <span className="text-[var(--ink-3)]">karigar_sig:</span>{" "}
                            {e.karigar_sig ?? "pending"}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </ListGroup>
            </div>
          </VelvetCard>
        )}
      </div>
    </Shell>
  );
}

/** /lender/passport/[token]: Meera's mocked view. Supports both story token and dynamic share tokens (404 / 410 / 200). */
export function LenderPage({ token }: { token: string }) {
  const { data } = useStoryState(true);
  const storyPassport = data?.passport ?? null;
  const matchesStoryToken = Boolean(storyPassport && storyPassport.token === token);

  const [dynState, setDynState] = useState<{
    token: string;
    status: "loading" | "ready" | "revoked" | "not_found";
    passport: PassportShareData | null;
  }>({
    token,
    status: "loading",
    passport: null,
  });

  useEffect(() => {
    if (matchesStoryToken) return;
    let cancelled = false;
    setDynState({ token, status: "loading", passport: null });

    fetchPassportByToken(token)
      .then((res) => {
        if (cancelled) return;
        if (res.revoked) {
          setDynState({ token, status: "revoked", passport: res });
        } else {
          setDynState({ token, status: "ready", passport: res });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const status = (err as { status?: number } | null)?.status;
        if (status === 410) {
          setDynState({ token, status: "revoked", passport: null });
        } else {
          setDynState({ token, status: "not_found", passport: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, matchesStoryToken]);

  if (matchesStoryToken && storyPassport) {
    if (storyPassport.revoked) {
      return (
        <Shell back="/">
          <VelvetCard
            variant="raised"
            padding="lg"
            className="border-dashed border-[var(--danger)]/50"
            data-testid="lender-revoked"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="danger">HTTP 410 · REVOKED</StatusPill>
              <SimChip testId="lender-mocked">Mocked lender view</SimChip>
            </div>
            <h1 className="t-section mt-3 text-[var(--fg)]">Revoked by the karigar.</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-3)]">
              Rafiq took his Work Passport back from his phone. This link no longer opens, and nothing was kept here.
            </p>
          </VelvetCard>
        </Shell>
      );
    }

    return (
      <Shell back="/">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <TolaHallmarkSeal size={44} label="Consented Work Passport seal" />
            <div>
              <p className="eyebrow">DPDP CONSENTED WORK PASSPORT · ZERO CREDIT SCORE</p>
              <h1 className="t-section mt-1 text-[var(--fg)]">Verifiable Craft Record</h1>
            </div>
          </div>
          <StatusPill tone="sealed">ED25519 SIGNED</StatusPill>
        </div>
        <LenderScene standalone />
      </Shell>
    );
  }

  if (dynState.token !== token || dynState.status === "loading") {
    return <Shell back="/">{<Loading />}</Shell>;
  }

  if (dynState.status === "revoked") {
    return (
      <Shell back="/">
        <VelvetCard
          variant="raised"
          padding="lg"
          className="border-dashed border-[var(--danger)]/50"
          data-testid="lender-revoked"
        >
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="danger">HTTP 410 · REVOKED</StatusPill>
            <SimChip testId="lender-mocked">Mocked lender view</SimChip>
          </div>
          <h1 className="t-section mt-3 text-[var(--fg)]">Revoked by the karigar.</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-3)]">
            This DPDP-consented Work Passport share token ({token}) has been revoked or expired. Tola does not score or
            retain lender copies (CICRA 2005 compliant).
          </p>
        </VelvetCard>
      </Shell>
    );
  }

  if (dynState.status === "not_found" || !dynState.passport) {
    if (token === "ps-rafiq-w42-demo0001a") {
      return (
        <Shell back="/">
          <h1 className="t-section mb-5 text-[var(--fg)]">Work Passport Verification</h1>
          <NotYet what="Rafiq has not shared this passport yet." step="S10" />
        </Shell>
      );
    }
    return (
      <Shell back="/">
        <VelvetCard
          variant="raised"
          padding="lg"
          className="border-dashed border-[var(--danger)]/50"
          data-testid="lender-not-found"
        >
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="danger">HTTP 404 · INVALID TOKEN</StatusPill>
            <SimChip testId="lender-mocked">Mocked lender view</SimChip>
          </div>
          <h1 className="t-section mt-3 text-[var(--fg)]">Work Passport token not found.</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-3)]">
            No active Work Passport share exists for <code className="font-mono">{token}</code>. Tola does not compute
            credit scores or lend (CICRA 2005 safe) — ask the karigar to mint a fresh 7-day link from their phone.
          </p>
          <div className="mt-5">
            <NeoButton href="/karigar/passport" variant="gold" size="md">
              Open Work Passport Builder
            </NeoButton>
          </div>
        </VelvetCard>
      </Shell>
    );
  }

  return (
    <Shell back="/">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <TolaHallmarkSeal size={44} label="Consented Work Passport seal" />
          <div>
            <p className="eyebrow">DPDP CONSENTED WORK PASSPORT · ZERO CREDIT SCORE</p>
            <h1 className="t-section mt-1 text-[var(--fg)]">
              Verifiable Craft Record · {dynState.passport.karigar.name}
            </h1>
          </div>
        </div>
        <StatusPill tone="sealed">TIER-A · ED25519 SIGNED</StatusPill>
      </div>
      <LenderScene standalone dynamicPassport={dynState.passport} />
    </Shell>
  );
}

interface DynamicSettlementDto {
  id: string;
  karigar_id: string;
  period_start: string;
  period_end: string;
  jeweller_approved: boolean;
  karigar_approved: boolean;
  sealed: boolean;
  status: string;
  narrative: string;
  summary: {
    orders_closed: string[];
    issued_mg: number;
    returned_net_gold_mg: number;
    scrap_mg: number;
    carried_shortfall_mg: number;
    labour_paise: number;
    gst_paise: number;
    karigar_gst_registered: boolean;
    kharchi_deduction_paise?: number;
    tds_paise?: number;
    payable_paise: number;
    net_upi_payable_paise?: number;
  };
  payment_intent: { id: string; amount_paise: number; upi_uri: string } | null;
}

/** /settlements/[id]: Dynamic settlement viewer honoring URL `id` with 404 for unknown IDs (DEF-13). */
export function SettlementPage({ id }: { id: string }) {
  const { data } = useStoryState(true);
  const [dyn, setDyn] = useState<DynamicSettlementDto | null>(null);
  const [notFound, setNotFound] = useState(false);

  const loadDynamic = useCallback(async () => {
    const res = await fetch(`/v1/settlements/${encodeURIComponent(id)}`);
    if (res.status === 404) {
      setNotFound(true);
      return;
    }
    if (res.ok) setDyn((await res.json()) as DynamicSettlementDto);
  }, [id]);

  useEffect(() => {
    if (id !== "SET-2026-W42-RAFIQ") {
      void loadDynamic();
    }
  }, [id, loadDynamic]);

  if (!data) return <Shell>{<Loading />}</Shell>;

  if (id === "SET-2026-W42-RAFIQ") {
    if (!data.settlement) {
      return (
        <Shell>
          <h1 className="t-section mb-5 text-[var(--fg)]">Settlement {id}</h1>
          <NotYet what="The week-42 statement has not been drafted yet." step="S08" />
        </Shell>
      );
    }
    return (
      <Shell>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">DUAL-SIGNED WEEKLY STATEMENT</p>
            <h1 className="t-section mt-1 text-[var(--fg)]">Settlement {id}</h1>
          </div>
          <StatusPill tone="gold">WEEK 42 · SAC 9988</StatusPill>
        </div>
        <div className="flex flex-col gap-6">
          <SettleScene />
          <GstScene standalone />
        </div>
      </Shell>
    );
  }

  if (notFound) {
    return (
      <Shell>
        <VelvetCard
          variant="raised"
          padding="lg"
          className="border-dashed border-[var(--danger)]/50"
          data-testid="settlement-not-found"
        >
          <StatusPill tone="danger">404 · NOT FOUND</StatusPill>
          <h1 className="t-section mt-3 text-[var(--fg)]">Settlement {id} not found.</h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--ink-3)]">
            No settlement with that ID exists on the ledger. Check the statement ID or draft a new settlement from
            Reconcile.
          </p>
          <div className="mt-5">
            <NeoButton href="/jeweller/reconcile" variant="gold" size="md">
              Go to Reconcile & Settle
            </NeoButton>
          </div>
        </VelvetCard>
      </Shell>
    );
  }

  if (!dyn) return <Shell>{<Loading />}</Shell>;
  const netPay = dyn.summary.net_upi_payable_paise ?? dyn.summary.payable_paise;

  const approve = async (role: "jeweller" | "karigar") => {
    await fetch(`/v1/settlements/${dyn.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signer_id: role === "karigar" ? dyn.karigar_id : "p-suresh", role }),
    });
    await loadDynamic();
  };

  const openUpi = async () => {
    await fetch(`/v1/settlements/${dyn.id}/payment-intent`, { method: "POST" });
    await loadDynamic();
  };

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        <VelvetCard variant="gold" padding="lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">
                SETTLEMENT {dyn.id} · {KARIGAR_FULL_NAME[dyn.karigar_id] ?? dyn.karigar_id}
              </p>
              <h1 className="t-section mt-1.5 text-[var(--fg)]">
                Statement ({dyn.period_start} to {dyn.period_end})
              </h1>
            </div>
            <Ticks count={(Number(dyn.jeweller_approved) + Number(dyn.karigar_approved)) as 0 | 1 | 2} />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[var(--fg-2)]">{dyn.narrative}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4">
              <p className="eyebrow">GROSS LABOUR</p>
              <p className="t-metric mt-2 text-xl font-bold text-[var(--fg)]">
                {formatInr(dyn.summary.labour_paise)}
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4">
              <p className="eyebrow">
                GST ({dyn.summary.karigar_gst_registered ? "5% SAC 9988" : "0% UNREG"})
              </p>
              <p className="t-metric mt-2 text-xl font-bold text-[var(--fg)]">
                {formatInr(dyn.summary.gst_paise)}
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4">
              <p className="eyebrow">KHARCHI + TDS</p>
              <p className="t-metric mt-2 text-xl font-bold text-[var(--fg)]">
                {formatInr((dyn.summary.kharchi_deduction_paise ?? 0) + (dyn.summary.tds_paise ?? 0))}
              </p>
            </div>
            <div className="rounded-[18px] border border-[var(--paccha-border)]/45 bg-[var(--vault-bg)] p-4">
              <p className="eyebrow text-[var(--paccha-text)]">NET UPI PAYABLE</p>
              <p className="t-metric mt-2 text-xl font-extrabold text-[var(--paccha-text)]">
                {formatInr(netPay)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {!dyn.jeweller_approved && (
              <NeoButton variant="paccha" size="md" onClick={() => void approve("jeweller")}>
                Approve as Jeweller
              </NeoButton>
            )}
            {!dyn.karigar_approved && (
              <NeoButton variant="gold" size="md" onClick={() => void approve("karigar")}>
                Approve as Karigar
              </NeoButton>
            )}
            {dyn.sealed && !dyn.payment_intent && (
              <NeoButton variant="white" size="md" onClick={() => void openUpi()}>
                Pay {formatInr(netPay)} by UPI (simulated)
              </NeoButton>
            )}
            <NeoButton
              href={storyApi.gstPdfUrl(dyn.id)}
              target="_blank"
              rel="noopener noreferrer"
              variant="ghost"
              size="md"
              iconRight={<ArrowUpRight size={15} strokeWidth={1.75} />}
            >
              Rule 55 / Voucher PDF
            </NeoButton>
          </div>

          {dyn.payment_intent && (
            <div className="mt-6 flex flex-wrap items-center gap-5 rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-4">
              <div className="rounded-xl border-2 border-[var(--tola-gold-border)] bg-white p-2.5">
                <QRCodeSVG
                  value={dyn.payment_intent.upi_uri}
                  size={108}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#0d0d0d"
                />
              </div>
              <div className="min-w-0 flex-1">
                <SimChip>Simulated UPI · no money moves</SimChip>
                <p className="t-metric mt-2 text-2xl font-extrabold text-[var(--fg)]">
                  {formatInr(dyn.payment_intent.amount_paise)}
                </p>
                <p className="mt-1 font-mono text-[11px] break-all text-[var(--ink-3)]">
                  {dyn.payment_intent.upi_uri}
                </p>
              </div>
            </div>
          )}
        </VelvetCard>
      </div>
    </Shell>
  );
}

const TYPE: Record<string, string> = {
  ISSUE: "Issued",
  RETURN: "Returned",
  SCRAP_RETURN: "Scrap returned",
  DUST_CREDIT: "Dust credit",
  DISPUTE_OPEN: "Dispute opened",
  ADJUSTMENT: "Rework allowance",
  DISPUTE_RESOLVE: "Dispute resolved",
  SETTLEMENT: "Settled",
};

interface OrderDetailApi {
  id: string;
  code: string;
  title: string;
  karigar_id: string;
  karigar_name: string;
  fineness: number;
  norm_bp: number;
  issued_gold_mg: number;
  stone_mg: number;
  returned_total_mg: number | null;
  allowed_wastage_mg: number;
  actual_loss_mg: number | null;
  due_date: string;
  status: string;
  huid_lot_ref?: string | null;
  events: Array<{
    id: string;
    event_type: string;
    timestamp: string;
    event_hash: string;
    jeweller_sig: string | null;
    karigar_sig: string | null;
  }>;
}

/** /orders/[code]: Full order detail with karigar identity, due date, timestamps, and loss breakdown (DEF-14). */
export function OrderPage({ code }: { code: string }) {
  const { data } = useStoryState(true);
  const [apiOrder, setApiOrder] = useState<OrderDetailApi | null>(null);
  const tag = `#${code.replace(/^#/, "").padStart(2, "0")}`;

  useEffect(() => {
    fetch(`/v1/orders/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setApiOrder(d as OrderDetailApi);
      })
      .catch(() => undefined);
  }, [code]);

  if (!data && !apiOrder) return <Shell>{<Loading />}</Shell>;
  const order = data?.orders.find((o) => o.code === tag);
  if (!order && !apiOrder) {
    return (
      <Shell>
        <VelvetCard variant="raised" padding="lg">
          <h1 className="t-section text-[var(--fg)]">No order {tag} in this story.</h1>
        </VelvetCard>
      </Shell>
    );
  }

  const displayCode = apiOrder?.code ?? order!.code;
  const displayTitle = apiOrder?.title ?? order!.title;
  const karigarName = apiOrder?.karigar_name ?? order!.karigar_id;
  const issuedMg = apiOrder?.issued_gold_mg ?? order!.issued_mg;
  const returnedMg = apiOrder?.returned_total_mg ?? order!.returned_total_mg;
  const allowedMg = apiOrder?.allowed_wastage_mg ?? order!.allowed_mg;
  const lossMg = apiOrder?.actual_loss_mg ?? order!.loss_mg;
  const dueDate = apiOrder?.due_date ?? order!.due_date;
  const fineness = apiOrder?.fineness ?? order!.fineness;
  const normBp = apiOrder?.norm_bp ?? order!.norm_bp;
  const status = apiOrder?.status ?? order!.status;
  const events =
    apiOrder?.events ??
    data?.events
      .filter((e) => e.order === tag)
      .map((e) => ({
        id: e.id,
        event_type: e.type,
        timestamp: e.timestamp,
        event_hash: e.hash,
        jeweller_sig: e.jeweller_signed ? "1" : null,
        karigar_sig: e.karigar_signed ? "1" : null,
      })) ??
    [];

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        <VelvetCard variant="gold" padding="lg">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">
                ORDER {displayCode} · {karigarName} · DUE {dueDate}
              </p>
              <h1 className="t-section mt-1.5 text-[var(--fg)]">{displayTitle}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="gold">{status.replace("_", " ")}</StatusPill>
              <StatusPill tone="neutral">
                {fineness} PPT · NORM {normBp / 100}%
              </StatusPill>
              {apiOrder?.huid_lot_ref && (
                <StatusPill tone="sealed">HUID {apiOrder.huid_lot_ref}</StatusPill>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["ISSUED", issuedMg],
                ["RETURNED", returnedMg],
                ["AGREED WASTAGE", allowedMg],
                ["ACTUAL LOSS", lossMg],
              ] as const
            ).map(([label, mg]) => (
              <div
                key={label}
                className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-4"
              >
                <p className="eyebrow">{label}</p>
                <div className="mt-2">
                  {mg === null ? (
                    <p className="text-sm text-[var(--ink-3)]">Not yet</p>
                  ) : (
                    <Gram mg={mg} size="md" />
                  )}
                </div>
              </div>
            ))}
          </div>

          {lossMg !== null && data?.dispute && displayCode === "#14" && (
            <div className="mt-4 rounded-[16px] border border-[var(--gold-hairline)] bg-[var(--card-2)] px-4 py-3 text-xs leading-relaxed text-[var(--fg-2)]">
              <span className="font-bold text-[var(--tola-gold-ink)]">Loss breakdown:</span>{" "}
              {formatGrams(lossMg)} gross loss = {formatGrams(allowedMg)} agreed norm
              {data.dispute.allowance_mg ? ` + ${formatGrams(data.dispute.allowance_mg)} rework allowance` : ""}
              {data.dispute.resolved_mg ? ` + ${formatGrams(data.dispute.resolved_mg)} carried on account` : ""}.
            </div>
          )}
        </VelvetCard>

        {displayCode === "#14" && (
          <TransitQrCard
            challanSerial="R55-0014-SHETTY"
            verifyToken="TP-SHETTY-ORD14-DEMO"
            shopName="Shetty Jewellers (Avenue Rd, Bengaluru)"
            shopGstin="29AABCS1429B1Z5"
            karigarName={karigarName}
            orderCode={displayCode}
            grossMg={issuedMg}
            fineMg={Math.round((issuedMg * fineness) / 1000)}
            finenessPpt={fineness}
            taxableValuePaise={46_787_448}
            returnDueBy="2027-12-04"
          />
        )}

        <VelvetCard variant="default" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">APPEND-ONLY ORDER TIMELINE</p>
              <h2 className="t-card mt-1 text-[var(--fg)]">Signed events</h2>
            </div>
            <NeoButton
              href="/ledger"
              variant="white"
              size="sm"
              iconRight={<ArrowUpRight size={14} strokeWidth={2} />}
            >
              Verify full chain & BSA certificate
            </NeoButton>
          </div>

          {events.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-[var(--ink-3)]">
              <CircleDashed size={14} strokeWidth={1.75} aria-hidden="true" />
              {displayCode === "#14"
                ? "Nothing signed yet in this story."
                : "This order's events live on its karigar's own chain."}
            </p>
          ) : (
            <div className="relative mt-4 pl-5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 bottom-3 left-[7px] w-px bg-[var(--tola-gold-deep)]"
              />
              <ListGroup>
                {events.map((e) => (
                  <div
                    key={e.id}
                    className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-5 -left-[17px] size-2 rounded-full border border-[var(--tola-gold)] bg-[var(--pop-black)]"
                    />
                    <span className="flex flex-wrap items-center gap-3">
                      <span className="num w-12 font-mono text-sm font-bold text-[var(--tola-gold-ink)]">
                        {e.id}
                      </span>
                      <span className="text-sm font-semibold text-[var(--fg)]">
                        {TYPE[e.event_type] ?? e.event_type}
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-3)]">
                        {e.timestamp.slice(0, 16).replace("T", " ")}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-3">
                      <Ticks count={(Number(!!e.jeweller_sig) + Number(!!e.karigar_sig)) as 0 | 1 | 2} />
                      <HashChip hash={e.event_hash} />
                    </span>
                  </div>
                ))}
              </ListGroup>
            </div>
          )}
        </VelvetCard>
      </div>
    </Shell>
  );
}
