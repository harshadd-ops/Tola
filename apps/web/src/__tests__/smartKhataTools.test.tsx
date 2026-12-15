import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SmartKhataTools } from "@/features/explore/SmartKhataTools";

const ENGINE_STATUS = {
  ai_mode: "live",
  gemini_key_configured: true,
  gemini_model: "gemini-2.5-flash",
  vertex_ai: false,
  engine: "google-adk + gemini-2.5-flash",
  breaker_open_seconds: 0,
  last_live_error: "",
  live_failures: 0,
  live_successes: 3,
};

describe("SmartKhataTools wiring", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows live engine badge, runs guardrail proof, and renders server fineMgValue in watchdog", async () => {
    const calls: Array<{ url: string; method?: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, method: init?.method });
        if (url === "/v1/agents/status") {
          return new Response(JSON.stringify(ENGINE_STATUS), { status: 200 });
        }
        if (url === "/v1/agents/guardrail-proof") {
          return new Response(
            JSON.stringify({
              rule: "Every number must come from ledger-core.",
              allowed_figures_mg: [40000],
              blocked: 1,
              results: [
                { case: "safe", text: "Order #14 is 0.380 g over.", allowed: true, verdict: "PASS" },
                { case: "invented_gram", text: "Return 2.750 g more.", allowed: false, verdict: "UNSANCTIONED_DIGIT" },
              ],
            }),
            { status: 200 },
          );
        }
        if (url === "/v1/agents/shop-watchdog") {
          return new Response(
            JSON.stringify({
              trace_id: "tr-wd-1",
              mode: "google-adk",
              guardrail_status: "PASS",
              total_open_mg: 10000,
              total_open_fine_mg: 7500,
              open_order_count: 1,
              summary_en: "10.000 g gross (7.500 g fine).",
              karigars: [
                {
                  karigar_id: "p-rafiq",
                  name: "Rafiq Sheikh",
                  lang: "bn",
                  open_order_count: 1,
                  open_orders: ["#18"],
                  open_gross_mg: 10000,
                  open_fine_mg: 7500,
                  flagged_orders: [],
                  earliest_due: "2026-10-25",
                  polite_reminder: "",
                },
              ],
              attention: [],
            }),
            { status: 200 },
          );
        }
        return new Response("{}", { status: 404 });
      }),
    );

    render(<SmartKhataTools />);

    await waitFor(() =>
      expect(screen.getByTestId("agent-engine-badge")).toHaveTextContent("LIVE ENGINE · google-adk + gemini-2.5-flash"),
    );

    fireEvent.click(screen.getByTestId("guardrail-proof-btn"));
    await waitFor(() => expect(screen.getByTestId("guardrail-proof-result")).toHaveTextContent("1 BLOCKED"));

    fireEvent.click(screen.getByTestId("watchdog-run"));
    // 10.000 g at 750 ppt must show 7.500 g fine (from k.open_fine_mg), NOT 9.160 g fine from 916 fallback
    await waitFor(() => expect(screen.getByTestId("watchdog-result")).toHaveTextContent("7.500 g fine"));
    expect(calls.some((c) => c.url === "/v1/agents/guardrail-proof" && c.method === "POST")).toBe(true);
  });

  it("uploads .xlsx via FormData to /v1/intake/excel-opening, preserves sum flag, and sends ready row to karigar", async () => {
    let excelBody: unknown = null;
    const orderBodies: Array<Record<string, unknown>> = [];
    const eventBodies: Array<Record<string, unknown>> = [];
    const onOrderSent = vi.fn();

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "/v1/agents/status") return new Response(JSON.stringify(ENGINE_STATUS), { status: 200 });
        if (url === "/v1/intake/excel-opening") {
          excelBody = init?.body;
          return new Response(
            JSON.stringify({
              mode: "deterministic-openpyxl",
              status: "UNVERIFIED_DRAFT",
              writes_to_ledger: false,
              requires_dual_confirm: true,
              file_sha256: "a".repeat(64),
              sheet: { sheet: "Diwali", header_row: 2 },
              summary: { total_rows: 2, ready_rows: 1, needs_review_rows: 1 },
              rows: [
                {
                  row_no: 1,
                  raw_line: "Rafiq, 40.000, 22K",
                  karigar_name: "Rafiq Sheikh",
                  matched_karigar_id: "p-rafiq",
                  weight_g_raw: "40.000",
                  weight_mg: 40000,
                  purity_ppt: 916,
                  wastage_mode: "PercentOfGross",
                  kharchi_inr: 0,
                  note: "Bangles",
                  needs_review: false,
                  flag_reason: "",
                },
                {
                  row_no: 2,
                  raw_line: "Manju, 75+3",
                  karigar_name: "Manjunath Achar",
                  matched_karigar_id: "p-manju",
                  weight_g_raw: "75+3",
                  weight_mg: 78000,
                  purity_ppt: null,
                  wastage_mode: "PercentOfGross",
                  kharchi_inr: 0,
                  note: "",
                  needs_review: true,
                  flag_reason: "Weight '75+3' shows a sum (78.000 g); confirm total | Pick the purity",
                },
              ],
            }),
            { status: 200 },
          );
        }
        if (url === "/v1/orders") {
          orderBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
          return new Response(JSON.stringify({ id: "order-21", code: "#21" }), { status: 201 });
        }
        if (url === "/v1/events") {
          eventBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
          return new Response(JSON.stringify({ id: "EV-21" }), { status: 201 });
        }
        return new Response("{}", { status: 404 });
      }),
    );

    render(<SmartKhataTools onOrderSent={onOrderSent} />);
    fireEvent.click(screen.getByRole("radio", { name: /Import old parchi or CSV draft parser/i }));

    const fileInput = screen.getByLabelText("Upload Excel, CSV, or parchi photo");
    const xlsx = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], "khata.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    fireEvent.change(fileInput, { target: { files: [xlsx] } });
    fireEvent.click(screen.getByTestId("onboarding-parse-btn"));

    await waitFor(() => expect(screen.getByTestId("onboarding-draft-table")).toBeInTheDocument());
    expect(excelBody).toBeInstanceOf(FormData);
    expect((excelBody as FormData).get("file")).toBeInstanceOf(File);

    // Picking purity on row 2 must NOT clear its unconfirmed sum flag
    fireEvent.click(screen.getByRole("button", { name: "22K (916)" }));
    expect(screen.queryByTestId("send-draft-row-2")).not.toBeInTheDocument();
    // Explicitly confirming total weight clears the sum flag and enables Send
    fireEvent.click(screen.getByRole("button", { name: /Confirm 78\.000 g/ }));
    expect(screen.getByTestId("send-draft-row-2")).toBeInTheDocument();

    // Sending ready row 1 posts to /v1/orders and /v1/events with karigar co-sign pending
    fireEvent.click(screen.getByTestId("send-draft-row-1"));
    await waitFor(() => expect(screen.getByTestId("sent-draft-row-1")).toHaveTextContent("#21"));
    expect(orderBodies[0]).toMatchObject({ karigar_id: "p-rafiq", target_gross_mg: 40000, fineness: 916 });
    expect(eventBodies[0]).toMatchObject({
      event_type: "ISSUE",
      order_id: "order-21",
      gold_mg: 40000,
      auto_sign_jeweller: true,
      auto_sign_karigar: false,
    });
    expect(onOrderSent).toHaveBeenCalledTimes(1);
  });

  it("uploads parchi photos to /v1/intake/parchi-draft and displays the proof photo", async () => {
    const parchiBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "/v1/agents/status") return new Response(JSON.stringify(ENGINE_STATUS), { status: 200 });
        if (url === "/v1/intake/parchi-draft") {
          parchiBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
          return new Response(
            JSON.stringify({
              mode: "gemini-vision",
              status: "UNVERIFIED_DRAFT",
              writes_to_ledger: false,
              requires_dual_confirm: true,
              parchi_photo: { photo_sha256: "b".repeat(64), url: "/v1/agents/parchi-photo/" + "b".repeat(64), size_bytes: 1234 },
              summary: { total_rows: 1, ready_rows: 0, needs_review_rows: 1 },
              rows: [
                {
                  row_no: 1,
                  raw_line: "",
                  karigar_name: "",
                  matched_karigar_id: null,
                  weight_g_raw: "",
                  weight_mg: null,
                  purity_ppt: null,
                  wastage_mode: "PercentOfGross",
                  kharchi_inr: 0,
                  note: "",
                  needs_review: true,
                  flag_reason: "Type the weight from the parchi photo",
                  ocr_unavailable: true,
                },
              ],
            }),
            { status: 200 },
          );
        }
        return new Response("{}", { status: 404 });
      }),
    );

    render(<SmartKhataTools />);
    fireEvent.click(screen.getByRole("radio", { name: /Import old parchi or CSV draft parser/i }));

    const fileInput = screen.getByLabelText("Upload Excel, CSV, or parchi photo");
    const img = new File([new Uint8Array([0xff, 0xd8, 0xff])], "bahi.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [img] } });

    await waitFor(() => expect(screen.getByText(/\/v1\/intake\/parchi-draft/)).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("onboarding-parse-btn"));

    await waitFor(() => expect(screen.getByTestId("parchi-photo-proof")).toBeInTheDocument());
    expect(parchiBodies[0]?.filename).toBe("bahi.jpg");
    expect(String(parchiBodies[0]?.image_b64)).toMatch(/^data:image\/jpeg;base64,/);
  });
});
