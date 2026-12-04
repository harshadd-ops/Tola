"use client";

/**
 * Instant Offline QR-Signed CGST Rule 55 Safe-Transit Pass Card (`API-24` / `C-02` Seizure Shield).
 */
import React from "react";
import { QRCodeSVG } from "qrcode.react";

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
    <section
      aria-label={`CGST Rule 55 Safe-Transit Pass ${challanSerial}`}
      className="flex flex-col gap-4 rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--card)] p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[var(--green-200)] bg-[var(--green-50)] px-2.5 py-0.5 text-xs font-medium text-[var(--green-600)]">
            Rule 55 Safe-Transit Pass · Dual-Signed
          </span>
          <code className="tabular-gram text-xs text-[var(--ink-3)]">{challanSerial}</code>
        </div>

        <div className="text-sm font-semibold text-[var(--ink)]">
          {shopName} → {karigarName} ({orderCode})
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-2)]">
          <span>
            Gross: <strong className="tabular-gram">{fmtGrams(grossMg)}</strong> ({finenessPpt} ‰)
          </span>
          <span>
            Fine: <strong className="tabular-gram">{fmtGrams(fineMg)}</strong>
          </span>
          <span>
            IBJA Value: <strong className="tabular-gram">{fmtInr(taxableValuePaise)}</strong>
          </span>
          <span> GSTIN: <code className="tabular-gram">{shopGstin}</code></span>
        </div>

        <p className="text-xs text-[var(--ink-3)]">
          Sec 143 return due {returnDueBy} · Sec 132(1) stock-in-trade WIP · Part-B vehicle plate omitted per Rule 138F(2) security protocol
        </p>

        {pdfHref ? (
          <div className="pt-1">
            <a
              href={pdfHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-2)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
            >
              Download Rule 55 Safe-Transit PDF
            </a>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-1 rounded-[var(--r-sm)] border border-[var(--hairline)] bg-white p-2.5">
        <QRCodeSVG
          value={qrPayload}
          size={84}
          level="M"
          title={`Rule 55 Safe-Transit Pass QR ${challanSerial}`}
        />
        <span className="tabular-gram text-[10px] text-[#333333]">{verifyToken}</span>
      </div>
    </section>
  );
}
