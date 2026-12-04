import React, { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import {
  TransitQrCard,
  buildSignedTransitQrPayload,
  verifyTransitPassSignature,
} from "@/components/tola/TransitQrCard";
import TransitVerifyPage from "@/app/(site)/transit/[token]/page";
import { deriveDemoKeypair, signEventHashWithSeed } from "@/lib/crypto";

function makeSignedPassFixture() {
  const jcsObj = {
    challan_serial: "R55-0014-SHETTY",
    event_id: "R5",
    fine_mg: 36640,
    fineness_ppt: 916,
    gross_mg: 40000,
    karigar_id: "p-rafiq",
    karigar_name: "Rafiq Sheikh",
    order_code: "#14",
    return_due_by: "2027-12-04",
    shop_gstin: "29AABCS1429B1Z5",
    shop_id: "shop-shetty",
    shop_name: "Shetty Jewellers (Avenue Rd, Bengaluru)",
    taxable_value_paise: 46787448,
    v: 1,
  };
  const qr_payload_jcs = JSON.stringify(jcsObj);
  const payload_sha256 = bytesToHex(sha256(utf8ToBytes(qr_payload_jcs)));
  const kp = deriveDemoKeypair("server-witness");
  const server_sig_hex = signEventHashWithSeed(kp.seedHex, payload_sha256);

  return {
    challan_serial: "R55-0014-SHETTY",
    qr_verify_token: "TP-SHETTY-ORD14-DEMO",
    shop_name: "Shetty Jewellers (Avenue Rd, Bengaluru)",
    shop_gstin: "29AABCS1429B1Z5",
    karigar_name: "Rafiq Sheikh",
    order_code: "#14",
    gross_mg: 40000,
    fine_mg: 36640,
    fineness_ppt: 916,
    taxable_value_paise: 46787448,
    return_due_by: "2027-12-04",
    payload_sha256,
    qr_payload_jcs,
    server_pubkey_hex: kp.pubkeyHex,
    server_sig_hex,
  };
}

describe("TransitQrCard & /transit/[token] Ed25519 verification", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("verifies valid Ed25519 signed JCS payloads and rejects tampered payloads", () => {
    const pass = makeSignedPassFixture();
    const ok = verifyTransitPassSignature({
      qrPayloadJcs: pass.qr_payload_jcs,
      serverSigHex: pass.server_sig_hex,
      serverPubkeyHex: pass.server_pubkey_hex,
      payloadSha256: pass.payload_sha256,
    });
    expect(ok.status).toBe("verified");

    const tamperedJcs = pass.qr_payload_jcs.replace("40000", "40001");
    const tampered = verifyTransitPassSignature({
      qrPayloadJcs: tamperedJcs,
      serverSigHex: pass.server_sig_hex,
      serverPubkeyHex: pass.server_pubkey_hex,
    });
    expect(tampered.status).toBe("invalid");

    const qr = buildSignedTransitQrPayload({
      verifyToken: pass.qr_verify_token,
      challanSerial: pass.challan_serial,
      grossMg: pass.gross_mg,
      finenessPpt: pass.fineness_ppt,
      qrPayloadJcs: pass.qr_payload_jcs,
      serverSigHex: pass.server_sig_hex,
      serverPubkeyHex: pass.server_pubkey_hex,
    });
    const parsedQr = JSON.parse(qr) as { jcs: string; sig: string; pk: string };
    expect(parsedQr.jcs).toBe(pass.qr_payload_jcs);
    expect(parsedQr.sig).toBe(pass.server_sig_hex);
    expect(parsedQr.pk).toBe(pass.server_pubkey_hex);
  });

  it("renders signed QR payload, PDF download link for TP-SHETTY-ORD14-DEMO, and verified badge", async () => {
    const pass = makeSignedPassFixture();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(pass), { status: 200 })),
    );

    await act(async () => {
      render(
        <Suspense fallback={<div>loading</div>}>
          <TransitVerifyPage params={Promise.resolve({ token: "TP-SHETTY-ORD14-DEMO" })} />
        </Suspense>,
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("transit-verification-badge")).toHaveTextContent(
        "ED25519 SIGNATURE VERIFIED",
      );
    });
    expect(screen.getByTestId("transit-sig-badge")).toHaveTextContent("ED25519 VERIFIED");

    const pdfLink = screen.getByRole("link", { name: /Download Rule 55 Safe-Transit PDF/i });
    expect(pdfLink).toHaveAttribute(
      "href",
      "/v1/transit-passes/TP-SHETTY-ORD14-DEMO/pdf",
    );

    const qrVoucher = screen.getByTestId("transit-qr-voucher");
    const qrPayload = qrVoucher.getAttribute("data-qr-payload");
    expect(qrPayload).toBeTruthy();
    const parsed = JSON.parse(qrPayload!) as { jcs: string; sig: string };
    expect(parsed.jcs).toBe(pass.qr_payload_jcs);
    expect(parsed.sig).toBe(pass.server_sig_hex);
  });

  it("shows INVALID ED25519 SIGNATURE badge and alert banner when signature fails verification", async () => {
    const pass = makeSignedPassFixture();
    const badPass = { ...pass, server_sig_hex: "f".repeat(128) };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(badPass), { status: 200 })),
    );

    await act(async () => {
      render(
        <Suspense fallback={<div>loading</div>}>
          <TransitVerifyPage params={Promise.resolve({ token: "TP-SHETTY-ORD14-DEMO" })} />
        </Suspense>,
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("transit-verification-badge")).toHaveTextContent(
        "INVALID ED25519 SIGNATURE",
      );
    });
    expect(screen.getByTestId("transit-invalid-banner")).toBeInTheDocument();
    expect(screen.getByTestId("transit-sig-badge")).toHaveTextContent("INVALID SIGNATURE");
  });

  it("renders TransitQrCard cleanly without signed JCS props (backward-compatible)", () => {
    render(
      <TransitQrCard
        challanSerial="R55-0014-SHETTY"
        verifyToken="TP-SHETTY-ORD14-DEMO"
        shopName="Shetty Jewellers"
        shopGstin="29AABCS1429B1Z5"
        karigarName="Rafiq Sheikh"
        orderCode="#14"
        grossMg={40000}
        fineMg={36640}
        finenessPpt={916}
        taxableValuePaise={46787448}
        returnDueBy="2027-12-04"
      />,
    );
    expect(screen.getByTestId("transit-sig-badge")).toHaveTextContent("UNSIGNED PREVIEW");
  });
});
