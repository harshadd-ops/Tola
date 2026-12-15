"use client";

/**
 * Instant Offline QR-Signed CGST Rule 55 Safe-Transit Pass Card (`API-24` / `C-02` Seizure Shield).
 * Stark obsidian outer vault frame + high-contrast white printed QR quiet-zone voucher.
 */
import React, { useState } from "react";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { Download, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { NeoButton, StatusPill, TolaHallmarkSeal, VelvetCard } from "@/components/ui";
import { verifyEventSignature } from "@/lib/crypto";

export interface TransitSignatureVerification {
  status: "verified" | "invalid" | "unverified";
  computedSha256?: string;
  reason: string;
}

export interface TransitQrCardProps {
  challanSerial: string;
  verifyToken: string;
  shopName: string;
  shopGstin: string;
  karigarName: string;
  orderCode: string;
  grossMg: number;
  fineMg: number;
  finenessPpt: number;
  taxableValuePaise: number;
  returnDueBy: string;
  movementDirection?: string;
  sealSerial?: string;
  rule138fStateNotice?: string | null;
  compact?: boolean;
  pdfHref?: string;
  qrPayloadJcs?: string;
  serverSigHex?: string;
  serverPubkeyHex?: string;
  payloadSha256?: string;
  verificationResult?: TransitSignatureVerification;
}

export function buildSignedTransitQrPayload(params: {
  verifyToken: string;
  challanSerial: string;
  grossMg: number;
  finenessPpt: number;
  qrPayloadJcs?: string;
  serverSigHex?: string;
  serverPubkeyHex?: string;
}): string {
  if (params.qrPayloadJcs && params.serverSigHex) {
    return JSON.stringify({
      v: 1,
      t: params.verifyToken,
      jcs: params.qrPayloadJcs,
      sig: params.serverSigHex,
      ...(params.serverPubkeyHex ? { pk: params.serverPubkeyHex } : {}),
    });
  }
  return `TOLA-R55|${params.verifyToken}|${params.challanSerial}|${params.grossMg}mg@${params.finenessPpt}`;
}

export function verifyTransitPassSignature(params: {
  qrPayloadJcs?: string;
  serverSigHex?: string;
  serverPubkeyHex?: string;
  payloadSha256?: string;
}): TransitSignatureVerification {
  if (!params.qrPayloadJcs || !params.serverSigHex || !params.serverPubkeyHex) {
    return {
      status: "unverified",
      reason: "Signed JCS payload or server Ed25519 public key unavailable.",
    };
  }
  const computedSha256 = bytesToHex(sha256(utf8ToBytes(params.qrPayloadJcs)));
  if (params.payloadSha256 && params.payloadSha256.toLowerCase() !== computedSha256) {
    return {
      status: "invalid",
      computedSha256,
      reason: "Canonical JCS payload SHA-256 digest mismatch.",
    };
  }
  const ok = verifyEventSignature(params.serverPubkeyHex, computedSha256, params.serverSigHex);
  if (!ok) {
    return {
      status: "invalid",
      computedSha256,
      reason: "Ed25519 server signature verification failed.",
    };
  }
  return {
    status: "verified",
    computedSha256,
    reason: "Browser Ed25519 signature verified against JCS SHA-256.",
  };
}

function fmtGrams(mg: number): string {
  const whole = Math.floor(Math.abs(mg) / 1000);
  const rem = Math.abs(mg) % 1000;
  return `${mg < 0 ? "-" : ""}${whole}.${String(rem).padStart(3, "0")} g`;
}

function fmtInr(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function TransitQrCard({
  challanSerial,
  verifyToken,
  shopName,
  shopGstin,
  karigarName,
  orderCode,
  grossMg,
  fineMg,
  finenessPpt,
  taxableValuePaise,
  returnDueBy,
  movementDirection = "OUTWARD_FOR_JOB_WORK",
  sealSerial,
  rule138fStateNotice,
  compact = false,
  pdfHref,
  qrPayloadJcs,
  serverSigHex,
  serverPubkeyHex,
  payloadSha256,
  verificationResult,
}: TransitQrCardProps) {
  const [showThermalPreview, setShowThermalPreview] = useState(false);
  const hasSignedQr = Boolean(qrPayloadJcs && serverSigHex);
  const qrPayload = buildSignedTransitQrPayload({
    verifyToken,
    challanSerial,
    grossMg,
    finenessPpt,
    qrPayloadJcs,
    serverSigHex,
    serverPubkeyHex,
  });
  const sigCheck =
    verificationResult ??
    verifyTransitPassSignature({
      qrPayloadJcs,
      serverSigHex,
      serverPubkeyHex,
      payloadSha256,
    });
  const directionBadge =
    movementDirection === "RETURN_AFTER_JOB_WORK"
      ? "RETURN AFTER JOB WORK"
      : movementDirection === "FOR_BIS_AHC_HALLMARKING"
        ? "FOR BIS AHC HALLMARKING"
        : "OUTWARD FOR JOB WORK";

  return (
    <VelvetCard
      as="section"
      variant="gold"
      padding="md"
      aria-label={`CGST Rule 55 Safe-Transit Pass ${challanSerial}`}
      className="flex flex-col gap-5"
    >
      <div
        className={`flex flex-col gap-5 ${compact ? "" : "sm:flex-row sm:items-start sm:justify-between"}`}
      >
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {sigCheck.status === "verified" ? (
                <StatusPill tone="sealed" data-testid="transit-sig-badge">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck size={11} strokeWidth={2} aria-hidden="true" />
                    <span>ED25519 VERIFIED</span>
                  </span>
                </StatusPill>
              ) : sigCheck.status === "invalid" ? (
                <StatusPill tone="danger" data-testid="transit-sig-badge">
                  <span className="inline-flex items-center gap-1">
                    <ShieldAlert size={11} strokeWidth={2} aria-hidden="true" />
                    <span>INVALID SIGNATURE</span>
                  </span>
                </StatusPill>
              ) : (
                <StatusPill tone="neutral" data-testid="transit-sig-badge">
                  UNSIGNED PREVIEW
                </StatusPill>
              )}
              <StatusPill tone="gold">RULE 55 SAFE-TRANSIT</StatusPill>
              <StatusPill tone="neutral" data-testid="transit-direction-badge">
                {directionBadge}
              </StatusPill>
              <code className="num rounded-none border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--fg)]">
                {challanSerial}
              </code>
              {sealSerial && (
                <code
                  data-testid="transit-seal-serial"
                  className="num rounded-none border border-[var(--tola-gold-border)] bg-[var(--card-2)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--tola-gold-ink)]"
                >
                  Pouch {sealSerial}
                </code>
              )}
            </div>

            <div className="flex items-start gap-3">
              <TolaHallmarkSeal size={36} label="Tola Rule 55 dual-signed seal" className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-base leading-snug font-bold text-[var(--fg)]">
                  <span>{shopName}</span>
                  <span className="text-[var(--tola-gold-ink)]">→ {karigarName}</span>
                </p>
                <p className="mt-0.5 font-mono text-xs break-words text-[var(--ink-3)]">
                  Order {orderCode} · Bank-OTP Bilateral Custody Artifact · GSTIN{" "}
                  <span className="num font-semibold text-[var(--fg-2)]">{shopGstin}</span>
                </p>
              </div>
            </div>
          </div>

          {rule138fStateNotice && (
            <div
              role="status"
              data-testid="transit-rule138f-banner"
              className="rounded-[12px] border border-[var(--tola-gold-border)] bg-[var(--card-2)] px-3 py-2 text-xs font-semibold text-[var(--tola-gold-ink)]"
            >
              {rule138fStateNotice}
            </div>
          )}

          {/* 2-Column Monumental Bullion Telemetry */}
          <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-3.5">
              <p className="eyebrow">GROSS WEIGHT</p>
              <p className="num mt-1.5 font-mono text-xl font-extrabold text-[var(--fg)] sm:text-2xl">
                {fmtGrams(grossMg)}
              </p>
              <p className="num mt-1 font-mono text-xs font-semibold text-[var(--tola-gold-ink)]">
                {finenessPpt} ppt declared
              </p>
            </div>

            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--card-2)] p-3.5">
              <p className="eyebrow">FINE GOLD · IBJA</p>
              <p className="num mt-1.5 font-mono text-xl font-extrabold text-[var(--fg)] sm:text-2xl">
                {fmtGrams(fineMg)}
              </p>
              <p className="num mt-1 font-mono text-xs font-semibold text-[var(--paccha-text)]">
                {fmtInr(taxableValuePaise)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-xs leading-relaxed text-[var(--ink-3)]">
              Sec 143 return due <span className="num font-mono text-[var(--fg-2)]">{returnDueBy}</span> · CBDT Election FST &amp; IT Sec 132(1)
              stock-in-trade WIP · Part-B vehicle plate omitted per Rule 138F(2)
            </p>

            {sigCheck.computedSha256 && (
              <p
                data-testid="transit-sig-detail"
                className={`font-mono text-[11px] ${
                  sigCheck.status === "invalid" ? "text-[var(--danger-text)]" : "text-[var(--paccha-text)]"
                }`}
              >
                SHA-256 {sigCheck.computedSha256.slice(0, 16)}… · {sigCheck.reason}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {pdfHref ? (
                <NeoButton
                  href={pdfHref}
                  prefetch={false}
                  target="_blank"
                  rel="noreferrer"
                  variant="white"
                  size="sm"
                  iconLeft={<Download size={14} strokeWidth={1.75} />}
                >
                  Download Rule 55 Safe-Transit PDF
                </NeoButton>
              ) : null}
              <NeoButton
                variant="ghost"
                size="sm"
                onClick={() => setShowThermalPreview((v) => !v)}
                iconLeft={<Printer size={14} strokeWidth={1.75} />}
                data-testid="transit-thermal-toggle"
              >
                {showThermalPreview ? "Hide 57mm QR Token" : "Print 57mm QR Token"}
              </NeoButton>
            </div>
          </div>
        </div>

        {/* Stark High-Contrast Printed White QR Quiet-Zone Voucher */}
        <div
          data-testid="transit-qr-voucher"
          data-qr-payload={qrPayload}
          className="flex shrink-0 flex-col items-center justify-center gap-2 self-center rounded-[16px] border-2 border-[var(--tola-gold-border)] bg-white p-4 text-[#0d0d0d] shadow-[5px_5px_0_0_var(--tola-gold-shadow)] sm:self-start"
        >
          <div className="flex w-full items-center justify-between gap-2 border-b border-[#0d0d0d]/15 pb-1.5 font-mono text-[9px] font-extrabold tracking-[0.14em] text-[#0d0d0d] uppercase">
            <span>TOLA R55</span>
            <span className="inline-flex items-center gap-1">
              {sigCheck.status === "invalid" ? (
                <ShieldAlert size={11} strokeWidth={2} aria-hidden="true" />
              ) : (
                <ShieldCheck size={11} strokeWidth={2} aria-hidden="true" />
              )}
              {hasSignedQr ? "SIGNED JCS" : "ED25519"}
            </span>
          </div>
          <div className="p-1">
            <QRCodeSVG
              value={qrPayload}
              size={120}
              level={hasSignedQr ? "L" : "M"}
              bgColor="#ffffff"
              fgColor="#0d0d0d"
              title={`Rule 55 Safe-Transit Pass QR ${challanSerial}`}
            />
          </div>
          <span className="num max-w-[140px] truncate font-mono text-[10px] font-bold text-[#0d0d0d]">
            {verifyToken}
          </span>
        </div>
      </div>

      {/* 57mm Pocket Thermal Printer QR Custody Token Preview (₹430 Bluetooth printer accessory) */}
      {showThermalPreview && (
        <div
          data-testid="transit-thermal-preview"
          className="flex flex-col items-center gap-3 rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-4 sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="w-[216px] shrink-0 rounded-[4px] border border-dashed border-[#141414]/40 bg-white p-3 font-mono text-[10px] leading-tight text-[#111]">
            <p className="border-b border-dashed border-[#141414]/40 pb-1 text-center font-bold tracking-wider uppercase">
              TOLA · 57mm CUSTODY TOKEN
            </p>
            <p className="mt-1.5 font-bold">{shopName}</p>
            <p>To: {karigarName}</p>
            <p>Order {orderCode} · {directionBadge}</p>
            <p className="mt-1 border-t border-dashed border-[#141414]/30 pt-1">
              Gross: {fmtGrams(grossMg)} @ {finenessPpt}‰
            </p>
            <p>Fine: {fmtGrams(fineMg)} ({fmtInr(taxableValuePaise)})</p>
            {sealSerial && <p>Seal: {sealSerial}</p>}
            <div className="my-2 flex justify-center">
              <QRCodeSVG value={qrPayload} size={96} level="L" bgColor="#ffffff" fgColor="#000000" />
            </div>
            <p className="truncate text-center text-[8px]">{verifyToken}</p>
            <p className="mt-0.5 text-center text-[8px]">Bank-OTP Ed25519 · Not a Sale</p>
          </div>

          <div className="flex flex-1 flex-col gap-2 text-xs text-[var(--fg-2)]">
            <p className="font-semibold text-[var(--fg)]">
              57mm Bluetooth Pocket Thermal Printer Output (₹430 printer compatible)
            </p>
            <p className="text-[var(--ink-3)]">
              Turns any standard 57mm shop pocket printer into an offline QR token accessory for Tola&apos;s cryptographic dual-signed custody record.
            </p>
            <div className="pt-1">
              <NeoButton
                size="sm"
                variant="gold"
                onClick={() => {
                  if (typeof window !== "undefined") window.print();
                }}
                iconLeft={<Printer size={13} />}
                data-testid="transit-thermal-print-btn"
              >
                Print 57mm Slip
              </NeoButton>
            </div>
          </div>
        </div>
      )}
    </VelvetCard>
  );
}
