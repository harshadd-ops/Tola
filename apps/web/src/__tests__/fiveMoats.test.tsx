import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TransitQrCard } from "@/components/tola/TransitQrCard";
import { LiveIssueCounter } from "@/features/explore/CounterOps";
import {
  ONE_TOLA_MG,
  REGIONAL_PRESETS,
  formatTola,
  predictSolderMeltPpt,
} from "@/lib/units";

describe("Five Post-Guidance Upgrades", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("formats statutory 11.664g tola and predicts IS 3095 solder dilution with integer math", () => {
    expect(ONE_TOLA_MG).toBe(11_664);
    expect(formatTola(11_664)).toBe("1.000 tola");
    expect(formatTola(40_000)).toBe("3.429 tola");
    expect(formatTola(0)).toBe("0.000 tola");

    const audit = predictSolderMeltPpt(40_000, 916, 1_200, 750);
    expect(audit.predictedMeltPpt).toBe(911);
    expect(audit.dilutionDeltaPpt).toBe(-5);
    expect(REGIONAL_PRESETS.map((p) => p.id)).toEqual(["chickpet", "deccan", "zaveri", "ap_kl"]);
  });

  it("applies Deccan 70/80 Touch preset, expands anatomy drawer, and blocks KDM on BIS grades", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ karigars: [], devices: [] }), { status: 200 })),
    );

    render(<LiveIssueCounter />);

    // Click Deccan 70/80 preset -> switches fineness to 700 and opens anatomy drawer
    fireEvent.click(screen.getByRole("radio", { name: "Deccan 70/80" }));
    expect(screen.getByLabelText(/Declared tunch/i)).toHaveValue(700);
    expect(screen.getByTestId("issue-solder-preview")).toBeInTheDocument();

    // Switch back to Chickpet (BIS 916) and select Banned Cadmium KDM -> KDM alert appears
    fireEvent.click(screen.getByRole("radio", { name: "Chickpet" }));
    expect(screen.getByLabelText(/Declared tunch/i)).toHaveValue(916);
    fireEvent.change(screen.getByLabelText(/Solder class/i), {
      target: { value: "BANNED_CADMIUM_KDM:920" },
    });
    expect(screen.getByTestId("issue-kdm-alert")).toBeInTheDocument();
  });

  it("renders directional badge, Rule 138F alert, and 57mm thermal QR slip preview on TransitQrCard", () => {
    render(
      <TransitQrCard
        challanSerial="R55-0099-AP01"
        verifyToken="TP-AP-TEST-0001"
        shopName="Vijayawada Saraf"
        shopGstin="37AABCV1234F1Z2"
        karigarName="Rafiq Sheikh"
        orderCode="#99"
        grossMg={95_000}
        fineMg={87_020}
        finenessPpt={916}
        taxableValuePaise={109_453_756}
        returnDueBy="2027-12-14"
        movementDirection="RETURN_AFTER_JOB_WORK"
        sealSerial="SEAL-AP9901"
        rule138fStateNotice="ANDHRA PRADESH RULE 138F (> INR 10,00,000, w.e.f. 21 Nov 2026): Part-A only."
      />,
    );

    expect(screen.getByTestId("transit-direction-badge")).toHaveTextContent("RETURN AFTER JOB WORK");
    expect(screen.getByTestId("transit-seal-serial")).toHaveTextContent("SEAL-AP9901");
    expect(screen.getByTestId("transit-rule138f-banner")).toHaveTextContent("ANDHRA PRADESH RULE 138F");

    fireEvent.click(screen.getByTestId("transit-thermal-toggle"));
    expect(screen.getByTestId("transit-thermal-preview")).toHaveTextContent("57mm CUSTODY TOKEN");
    expect(screen.getByTestId("transit-thermal-print-btn")).toBeInTheDocument();
  });
});
