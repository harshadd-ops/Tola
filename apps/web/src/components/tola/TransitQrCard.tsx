"use client";

/**
 * Instant Offline QR-Signed CGST Rule 55 Safe-Transit Pass Card (`API-24` / `C-02` Seizure Shield).
 * Stark obsidian outer vault frame + high-contrast white printed QR quiet-zone voucher.
 */
import React from "react";
import { Download, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { NeoButton, StatusPill, TolaHallmarkSeal, VelvetCard } from "@/components/ui";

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
  pdfHref?: string;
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
  pdfHref,
}: TransitQrCardProps) {
  const qrPayload = `TOLA-R55|${verifyToken}|${challanSerial}|${grossMg}mg@${finenessPpt}`;

  return (
    <VelvetCard
      as="section"
      variant="gold"
      padding="md"
      aria-label={`CGST Rule 55 Safe-Transit Pass ${challanSerial}`}
      className="flex flex-col gap-6 sm:flex-row sm:items-stretch sm:justify-between"
    >
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="sealed">OFFLINE QR VERIFIED</StatusPill>
            <StatusPill tone="gold">RULE 55 SAFE-TRANSIT</StatusPill>
            <code className="num rounded-none border border-[var(--hairline-strong)] bg-[var(--card-2)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--fg)]">
              {challanSerial}
            </code>
          </div>

          <div className="flex items-start gap-3">
            <TolaHallmarkSeal size={36} label="Tola Rule 55 dual-signed seal" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-base leading-snug font-bold text-[var(--fg)]">
                <span>{shopName}</span>
                <span className="text-[var(--tola-gold-ink)]">→ {karigarName}</span>
              </p>
              <p className="mt-0.5 font-mono text-xs break-words text-[var(--ink-3)]">
                Order {orderCode} · Ed25519 Dual-Signed · GSTIN{" "}
                <span className="num font-semibold text-[var(--fg-2)]">{shopGstin}</span>
              </p>
            </div>
          </div>
        </div>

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
            Sec 143 return due <span className="num font-mono text-[var(--fg-2)]">{returnDueBy}</span> · Sec 132(1)
            stock-in-trade WIP · Part-B vehicle plate omitted per Rule 138F(2) security protocol
          </p>

          {pdfHref ? (
            <div className="pt-1">
              <NeoButton
                href={pdfHref}
                target="_blank"
                rel="noreferrer"
                variant="white"
                size="sm"
                iconLeft={<Download size={14} strokeWidth={1.75} />}
              >
                Download Rule 55 Safe-Transit PDF
              </NeoButton>
            </div>
          ) : null}
        </div>
      </div>

      {/* Stark High-Contrast Printed White QR Quiet-Zone Voucher */}
      <div className="flex shrink-0 flex-col items-center justify-center gap-2 self-center rounded-[16px] border-2 border-[var(--tola-gold-border)] bg-white p-4 text-[#0d0d0d] shadow-[5px_5px_0_0_var(--tola-gold-shadow)] sm:self-stretch">
        <div className="flex w-full items-center justify-between gap-2 border-b border-[#0d0d0d]/15 pb-1.5 font-mono text-[9px] font-extrabold tracking-[0.14em] text-[#0d0d0d] uppercase">
          <span>TOLA R55</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={11} strokeWidth={2} aria-hidden="true" />
            ED25519
          </span>
        </div>
        <div className="p-1">
          <QRCodeSVG
            value={qrPayload}
            size={112}
            level="M"
            bgColor="#ffffff"
            fgColor="#0d0d0d"
            title={`Rule 55 Safe-Transit Pass QR ${challanSerial}`}
          />
        </div>
        <span className="num max-w-[140px] truncate font-mono text-[10px] font-bold text-[#0d0d0d]">
          {verifyToken}
        </span>
      </div>
    </VelvetCard>
  );
}
