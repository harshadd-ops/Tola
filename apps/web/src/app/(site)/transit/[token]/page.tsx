"use client";

import React, { use, useEffect, useState } from "react";
import { ArrowLeft, ShieldAlert, ShieldCheck } from "lucide-react";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { TransitQrCard, verifyTransitPassSignature } from "@/components/tola/TransitQrCard";

interface TransitPassResponse {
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
  payload_sha256?: string;
  qr_payload_jcs?: string;
  server_sig_hex?: string;
  server_pubkey_hex?: string;
}

const DEMO_FALLBACK_PASS: TransitPassResponse = {
  challan_serial: "R55-0014-SHETTY",
  qr_verify_token: "TP-SHETTY-ORD14-DEMO",
  shop_name: "Shetty Jewellers (Avenue Rd, Bengaluru)",
  shop_gstin: "29AABCS1429B1Z5",
  karigar_name: "Rafiq Sheikh",
  order_code: "#14",
  gross_mg: 40_000,
  fine_mg: 36_640,
  fineness_ppt: 916,
  taxable_value_paise: 46_787_448,
  return_due_by: "2027-12-04",
};

export default function TransitVerifyPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [pass, setPass] = useState<TransitPassResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError(null);
    setIsFallback(false);
    (async () => {
      try {
        const res = await fetch(`/v1/transit-passes/${encodeURIComponent(token)}`);
        if (res.ok && !cancelled) {
          setPass((await res.json()) as TransitPassResponse);
          setLoading(false);
          return;
        }
        if (!cancelled) {
          setFetchError(`Server returned HTTP ${res.status} for transit token ${token}.`);
        }
      } catch (err) {
        if (!cancelled) {
          setFetchError(err instanceof Error ? err.message : "Network error fetching transit pass.");
        }
      }
      if (!cancelled) {
        if (token === "TP-SHETTY-ORD14-DEMO" || token === "latest") {
          setPass(DEMO_FALLBACK_PASS);
          setIsFallback(true);
        } else {
          setPass(null);
        }
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const verification = pass
    ? verifyTransitPassSignature({
        qrPayloadJcs: pass.qr_payload_jcs,
        serverSigHex: pass.server_sig_hex,
        serverPubkeyHex: pass.server_pubkey_hex,
        payloadSha256: pass.payload_sha256,
      })
    : null;

  return (
    <div className="safe-bottom mx-auto max-w-[960px] px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <NeoButton
          href="/jeweller"
          variant="ghost"
          size="sm"
          className="min-h-[44px]"
          iconLeft={<ArrowLeft size={16} strokeWidth={1.75} />}
        >
          Back to console
        </NeoButton>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone="sealed">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
              <span>PUBLIC VERIFIER · DPDP MINIMIZED</span>
            </span>
          </StatusPill>
          {verification && (
            <StatusPill
              tone={
                verification.status === "verified"
                  ? "sealed"
                  : verification.status === "invalid"
                    ? "danger"
                    : "neutral"
              }
              data-testid="transit-verification-badge"
            >
              <span className="inline-flex items-center gap-1.5">
                {verification.status === "invalid" ? (
                  <ShieldAlert size={12} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                )}
                <span>
                  {verification.status === "verified"
                    ? "ED25519 SIGNATURE VERIFIED"
                    : verification.status === "invalid"
                      ? "INVALID ED25519 SIGNATURE"
                      : "UNVERIFIED OFFLINE FALLBACK"}
                </span>
              </span>
            </StatusPill>
          )}
        </div>
      </div>

      <p className="eyebrow">CGST RULE 55 · JOB-WORK TRANSIT SHIELD</p>
      <h1 className="t-section mt-2 text-[var(--fg)]">
        CGST Rule 55 Job-Work Safe-Transit Verification
      </h1>
      <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--ink-3)]">
        Public verification portal for GST Mobile Squads, Election Static Surveillance Teams, and Railway Police.
        Personal residential and bank details of the artisan are withheld under DPDP Act 2023 data minimization.
      </p>

      <div className="mt-8 flex flex-col gap-4">
        {verification?.status === "invalid" && (
          <VelvetCard
            role="alert"
            variant="raised"
            padding="sm"
            data-testid="transit-invalid-banner"
            className="border-[var(--danger)]/45 bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-text)]"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert size={16} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Cryptographic verification failed: {verification.reason} Do not rely on this transit voucher without
                re-fetching from the principal jeweller&apos;s server.
              </span>
            </div>
          </VelvetCard>
        )}

        {isFallback && fetchError && (
          <VelvetCard
            role="status"
            variant="raised"
            padding="sm"
            data-testid="transit-fallback-notice"
            className="border-[var(--gold-hairline)] bg-[var(--gold-bg)] text-xs text-[var(--tola-gold-ink)]"
          >
            Showing unsigned local preview ({fetchError}). Connect to the Tola API server to verify live Ed25519
            signature and download the signed PDF.
          </VelvetCard>
        )}

        {loading ? (
          <VelvetCard variant="raised" padding="lg">
            <p className="text-sm text-[var(--ink-3)]">
              Verifying cryptographic transit token{" "}
              <code className="num font-mono font-semibold text-[var(--fg)]">{token}</code>...
            </p>
          </VelvetCard>
        ) : pass ? (
          <TransitQrCard
            challanSerial={pass.challan_serial}
            verifyToken={pass.qr_verify_token}
            shopName={pass.shop_name}
            shopGstin={pass.shop_gstin}
            karigarName={pass.karigar_name}
            orderCode={pass.order_code}
            grossMg={pass.gross_mg}
            fineMg={pass.fine_mg}
            finenessPpt={pass.fineness_ppt}
            taxableValuePaise={pass.taxable_value_paise}
            returnDueBy={pass.return_due_by}
            qrPayloadJcs={pass.qr_payload_jcs}
            serverSigHex={pass.server_sig_hex}
            serverPubkeyHex={pass.server_pubkey_hex}
            payloadSha256={pass.payload_sha256}
            verificationResult={verification ?? undefined}
            pdfHref={
              isFallback
                ? undefined
                : `/v1/transit-passes/${encodeURIComponent(pass.qr_verify_token)}/pdf`
            }
          />
        ) : (
          <VelvetCard
            variant="raised"
            padding="md"
            className="border-[var(--danger)]/45 bg-[var(--danger-bg)]"
          >
            <div className="flex items-start gap-3 text-sm text-[var(--danger-text)]">
              <ShieldAlert size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Transit pass token <code className="num font-mono font-bold">{token}</code> was not found or has
                expired.{fetchError ? ` (${fetchError})` : ""}
              </p>
            </div>
          </VelvetCard>
        )}
      </div>
    </div>
  );
}
