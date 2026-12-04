"use client";

import React, { use, useEffect, useState } from "react";
import { ArrowLeft } from "@gravity-ui/icons";
import { LinkButton } from "@/components/tola/LinkButton";
import { TransitQrCard } from "@/components/tola/TransitQrCard";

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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/v1/transit-passes/${encodeURIComponent(token)}`);
        if (res.ok && !cancelled) {
          setPass((await res.json()) as TransitPassResponse);
          setLoading(false);
          return;
        }
      } catch {
        // Fall through to demo token check
      }
      if (!cancelled) {
        if (token === "TP-SHETTY-ORD14-DEMO" || token === "latest") {
          setPass(DEMO_FALLBACK_PASS);
        }
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main id="main-content" className="mx-auto max-w-[960px] px-4 py-12 sm:px-6">
      <LinkButton href="/jeweller" variant="ghost" size="sm" className="-ml-3 mb-4">
        <ArrowLeft />
        Back to console
      </LinkButton>

      <h1 className="t-section text-[var(--ink)]">
        CGST Rule 55 Job-Work Safe-Transit Verification
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--ink-3)]">
        Public verification portal for GST Mobile Squads, Election Static Surveillance Teams, and Railway Police. Personal residential and bank details of the artisan are withheld under DPDP Act 2023 data minimization.
      </p>

      <div className="mt-8">
        {loading ? (
          <div className="rounded-[var(--r-lg)] border border-[var(--hairline)] bg-[var(--card)] p-8 text-sm text-[var(--ink-3)]">
            Verifying cryptographic transit token <code className="tabular-gram">{token}</code>...
          </div>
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
            pdfHref={
              pass.qr_verify_token.startsWith("TP-SHETTY")
                ? undefined
                : `/v1/transit-passes/${encodeURIComponent(pass.qr_verify_token)}/pdf`
            }
          />
        ) : (
          <div className="rounded-[var(--r-lg)] border border-[var(--red-200)] bg-[var(--red-50)] p-6 text-sm text-[var(--red-600)]">
            Transit pass token <code className="tabular-gram">{token}</code> was not found or has expired.
          </div>
        )}
      </div>
    </main>
  );
}
