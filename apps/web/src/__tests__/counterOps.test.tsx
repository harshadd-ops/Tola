import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  LiveIssueCounter,
  LiveReturnsCounter,
  computeWastagePreview,
} from "@/features/explore/CounterOps";
import { useScaleStore } from "@/stores/scale";

describe("CounterOps", () => {
  beforeEach(() => {
    useScaleStore.getState().resetScale();
    useScaleStore.getState().setSource("simulated");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("computes accurate wastage previews for all 4 wastage modes", () => {
    const gross = computeWastagePreview(40000, 916, 250, "PercentOfGross");
    expect(gross.value).toBe("1.000 g gross");

    const fine = computeWastagePreview(40000, 916, 250, "PercentOfFine");
    // fineMg(40000, 916) = 36640; floor(36640 * 250 / 10000) = 916 mg
    expect(fine.value).toBe("0.916 g fine");

    const touch = computeWastagePreview(40000, 916, 250, "ExtraTouchPpt");
    // round(250/10) = 25 ppt -> floor(40000 * 25 / 1000) = 1000 mg
    expect(touch.label).toContain("+25‰ touch");
    expect(touch.value).toBe("1.000 g fine");

    const setharam = computeWastagePreview(40000, 916, 250, "SetharamInKind");
    expect(setharam.value).toBe("1.000 g in-kind");
    expect(setharam.detail).toContain("₹0");
  });

  it("syncs active simulated scale source into POST /v1/scale/readings and sends wastage_mode", async () => {
    const scaleBodies: Array<Record<string, unknown>> = [];
    const eventBodies: Array<Record<string, unknown>> = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/karigars")) {
        return new Response(
          JSON.stringify({
            karigars: [
              {
                id: "p-manju",
                name: "Manjunath Achar",
                native_name: "ಮಂಜುನಾಥ್",
                lang: "kn",
                craft: "studded",
                gst_registered: false,
                norms_bp: { studded: 350, plain: 250, antique: 400 },
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes("/devices")) {
        return new Response(
          JSON.stringify({
            devices: [
              {
                id: "scale-shetty-01",
                make_model: "KERN Class II",
                accuracy_class: "Class II",
                interface: "usb_serial",
                verification_cert_ref: "KA-LM-01",
                verified_until: "2027-01-01",
                for_trade: true,
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/v1/orders") && init?.method === "POST") {
        return new Response(JSON.stringify({ id: "order-99", code: "#99" }), { status: 201 });
      }
      if (url.endsWith("/v1/scale/readings")) {
        scaleBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
        return new Response(JSON.stringify({ id: "sr-99" }), { status: 201 });
      }
      if (url.endsWith("/v1/events")) {
        eventBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
        return new Response(
          JSON.stringify({ id: "EV-99", hash: "a".repeat(64), sealed: false }),
          { status: 201 },
        );
      }
      if (url.includes("/transit-pass")) {
        return new Response("{}", { status: 404 });
      }
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<LiveIssueCounter />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Wastage regime/i)).toBeInTheDocument();
    });

    // Simulate stable scale reading while ScalePanel source is "simulated" (even though device is usb_serial!)
    act(() => {
      useScaleStore.getState().setStableReading(30000, "simulated");
    });
    fireEvent.click(screen.getByTestId("scale-capture"));

    fireEvent.change(screen.getByLabelText(/Wastage regime/i), {
      target: { value: "PercentOfFine" },
    });
    expect(screen.getByTestId("issue-wastage-preview")).toHaveTextContent("0.961 g fine");

    fireEvent.click(screen.getByTestId("live-issue-submit"));

    await waitFor(() => {
      expect(screen.getByTestId("live-issue-created")).toBeInTheDocument();
    });

    expect(scaleBodies).toHaveLength(1);
    expect(scaleBodies[0]?.source).toBe("simulated");
    expect(eventBodies).toHaveLength(1);
    expect(eventBodies[0]?.wastage_mode).toBe("PercentOfFine");
  });

  it("shows inline error banner on non-2xx in submitIssue and submitReturn without 'Order undefined'", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/karigars")) {
        return new Response(JSON.stringify({ karigars: [] }), { status: 200 });
      }
      if (url.includes("/devices")) {
        return new Response(JSON.stringify({ devices: [] }), { status: 200 });
      }
      if (url.endsWith("/v1/orders") && init?.method === "POST") {
        return new Response(JSON.stringify({ detail: "Invalid fineness value" }), { status: 422 });
      }
      if (url.endsWith("/v1/orders")) {
        return new Response(
          JSON.stringify({
            orders: [
              {
                id: "order-14",
                code: "#14",
                title: "Floral necklace",
                karigar_id: "p-rafiq",
                karigar_name: "Rafiq Sheikh",
                order_type: "plain",
                fineness: 916,
                norm_bp: 250,
                issued_gold_mg: 40000,
                stone_mg: 0,
                labour_paise: 480000,
                status: "IN_PROGRESS",
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/v1/events")) {
        return new Response(JSON.stringify({ detail: "Return rejected by ledger policy" }), { status: 422 });
      }
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(<LiveIssueCounter />);
    act(() => {
      useScaleStore.getState().setStableReading(30000, "simulated");
    });
    fireEvent.click(screen.getByTestId("scale-capture"));
    fireEvent.click(screen.getByTestId("live-issue-submit"));

    const issueErr = await screen.findByTestId("live-issue-error");
    expect(issueErr).toHaveTextContent("Invalid fineness value");
    expect(screen.queryByTestId("live-issue-created")).not.toBeInTheDocument();
    unmount();

    render(<LiveReturnsCounter />);
    await waitFor(() => {
      expect(screen.getByLabelText(/Select order/i)).toHaveValue("order-14");
    });
    await act(async () => {
      useScaleStore.getState().setStableReading(38120, "simulated");
    });
    await waitFor(() => {
      expect(screen.getByTestId("scale-capture")).not.toBeDisabled();
    });
    fireEvent.click(screen.getByTestId("scale-capture"));
    fireEvent.click(screen.getByTestId("live-return-submit"));

    const retErr = await screen.findByTestId("live-return-error");
    expect(retErr).toHaveTextContent("Return rejected by ledger policy");
    expect(screen.queryByTestId("live-return-recorded")).not.toBeInTheDocument();
  });

  it("P0-1: LiveReturnsCounter sends auto_sign_karigar=false and renders tick ① awaiting karigar co-signature", async () => {
    const returnEventBodies: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/v1/orders")) {
        return new Response(
          JSON.stringify({
            orders: [
              {
                id: "order-09",
                code: "#09",
                title: "Plain 22K chain",
                karigar_id: "p-rafiq",
                karigar_name: "Rafiq Sheikh",
                order_type: "plain",
                fineness: 916,
                norm_bp: 250,
                issued_gold_mg: 18000,
                stone_mg: 0,
                labour_paise: 240000,
                status: "IN_PROGRESS",
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/v1/events") && init?.method === "POST") {
        const parsed = JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>;
        returnEventBodies.push(parsed);
        return new Response(
          JSON.stringify({
            id: "EV-RET09",
            hash: "b".repeat(64),
            sealed: false,
            payload: { net_gold_mg: 17400 },
          }),
          { status: 201 },
        );
      }
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<LiveReturnsCounter />);
    await waitFor(() => {
      expect(screen.getByLabelText(/Select order/i)).toHaveValue("order-09");
    });

    act(() => {
      useScaleStore.getState().setStableReading(17400, "simulated");
    });
    fireEvent.click(screen.getByTestId("scale-capture"));
    fireEvent.click(screen.getByTestId("live-return-submit"));

    const recordedCard = await screen.findByTestId("live-return-recorded");
    expect(returnEventBodies).toHaveLength(1);
    expect(returnEventBodies[0]?.auto_sign_karigar).toBe(false);
    expect(recordedCard).toHaveTextContent(/Awaiting karigar co-signature/i);
    expect(recordedCard).toHaveTextContent(/tick ① of 2/i);
    expect(screen.getByTestId("sig-ticks")).toHaveAttribute("data-count", "1");
    expect(screen.getByRole("link", { name: /Co-sign on Karigar phone/i })).toHaveAttribute("href", "/karigar");
  });
});
