"use client";

import React, { use, useEffect, useState } from "react";
import { ArrowLeft, ShieldAlert, ShieldCheck } from "lucide-react";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { TransitQrCard, verifyTransitPassSignature } from "@/components/tola/TransitQrCard";
import { formatGrams, parseGramsToMg } from "@/lib/units";

interface ArrivalCheckDto {
  status: "CLEARED" | "TAMPER_ALERT";
  dispatch_gross_mg: number;
  arrival_gross_mg: number;
  delta_mg: number;
  tolerance_mg: number;
  seal_intact: boolean;
  seal_matched: boolean;
  expected_seal_serial: string;
  message: string;
}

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
  movement_direction?: string;
  seal_serial?: string;
  rule138f_state_notice?: string | null;
  arrival_check?: ArrivalCheckDto | null;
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
  const [arrivalGrams, setArrivalGrams] = useState("");
  const [sealIntact, setSealIntact] = useState(true);
  const [arrivalBusy, setArrivalBusy] = useState(false);
  const [arrivalError, setArrivalError] = useState<string | null>(null);
  const [arrivalResult, setArrivalResult] = useState<ArrivalCheckDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError(null);
    setIsFallback(false);
    (async () => {
      try {
        const res = await fetch(`/v1/transit-passes/${encodeURIComponent(token)}`);
        if (res.ok && !cancelled) {
          const data = (await res.json()) as TransitPassResponse;
          setPass(data);
          setArrivalGrams(formatGrams(data.gross_mg, false));
          setArrivalResult(data.arrival_check ?? null);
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
          setArrivalGrams(formatGrams(DEMO_FALLBACK_PASS.gross_mg, false));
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

  const submitArrivalCheck = async () => {
    if (!pass || arrivalBusy) return;
    setArrivalError(null);
    let arrivalMg: number;
    try {
      arrivalMg = parseGramsToMg(arrivalGrams);
      if (arrivalMg < 0) throw new Error("Weight must be non-negative");
    } catch {
      setArrivalError("Enter a valid arrival weight in grams (up to 3 decimals, e.g. 40.000).");
      return;
    }
    setArrivalBusy(true);
    try {
      const res = await fetch(`/v1/transit-passes/${encodeURIComponent(token)}/arrival-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          arrival_gross_mg: arrivalMg,
          seal_intact: sealIntact,
          seal_serial: pass.seal_serial,
        }),
      });
      if (!res.ok) {
        setArrivalError(`Arrival verification failed (HTTP ${res.status}).`);
        return;
      }
      setArrivalResult((await res.json()) as ArrivalCheckDto);
    } catch (err) {
      setArrivalError(err instanceof Error ? err.message : "Network error verifying arrival.");
    } finally {
      setArrivalBusy(false);
    }
  };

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
          <>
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
              movementDirection={pass.movement_direction}
              sealSerial={pass.seal_serial}
              rule138fStateNotice={pass.rule138f_state_notice}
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

            {!isFallback && (
              <VelvetCard
                variant="raised"
                padding="md"
                className="flex flex-col gap-3"
                data-testid="transit-arrival-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="eyebrow">SEALED POUCH ARRIVAL RE-WEIGH CHECK-IN</p>
                    <p className="mt-1 text-sm text-[var(--ink-3)]">
                      Weigh the sealed pouch before unsealing ({pass.seal_serial ?? "SEAL-TOLA"}) to isolate runner transit drift from workshop ghaat.
                    </p>
                  </div>
                  {arrivalResult && (
                    <StatusPill
                      tone={arrivalResult.status === "CLEARED" ? "sealed" : "danger"}
                      data-testid="transit-arrival-status"
                    >
                      {arrivalResult.status === "CLEARED" ? "CLEARED ON ARRIVAL" : "TAMPER ALERT"}
                    </StatusPill>
                  )}
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="eyebrow block" htmlFor="arrival-grams-input">
                      Arrival gross weight (g)
                    </label>
                    <input
                      id="arrival-grams-input"
                      type="text"
                      value={arrivalGrams}
                      onChange={(e) => setArrivalGrams(e.target.value)}
                      className="mt-1 h-11 w-36 rounded-[10px] border border-[var(--pop-border)] bg-[var(--card-2)] px-3 num font-mono text-sm text-[var(--fg)]"
                    />
                  </div>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3 text-xs font-medium text-[var(--fg)]">
                    <input
                      type="checkbox"
                      checked={sealIntact}
                      onChange={(e) => setSealIntact(e.target.checked)}
                      data-testid="arrival-seal-checkbox"
                    />
                    Tear-tab seal intact
                  </label>
                  <NeoButton
                    variant="gold"
                    size="md"
                    disabled={arrivalBusy}
                    onClick={() => void submitArrivalCheck()}
                    data-testid="arrival-verify-btn"
                  >
                    {arrivalBusy ? "Verifying…" : "Verify Arrival Re-Weigh"}
                  </NeoButton>
                </div>

                {arrivalError && (
                  <p role="alert" className="text-xs font-medium text-[var(--danger-text)]">
                    {arrivalError}
                  </p>
                )}

                {arrivalResult && (
                  <div
                    role="status"
                    data-testid="transit-arrival-result"
                    className={`rounded-[12px] border p-3 text-xs font-medium ${
                      arrivalResult.status === "CLEARED"
                        ? "border-[var(--paccha-border)] bg-[var(--card-2)] text-[var(--paccha-text)]"
                        : "border-[var(--danger)]/50 bg-[var(--danger-bg)] text-[var(--danger-text)]"
                    }`}
                  >
                    {arrivalResult.message}
                  </div>
                )}
              </VelvetCard>
            )}
          </>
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
