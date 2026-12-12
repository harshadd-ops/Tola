import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ScalePanel } from "@/features/console/ScalePanel";
import { LiveIssueCounter } from "@/features/explore/CounterOps";
import { useScaleStore } from "@/stores/scale";

function typeWeight(value: string, testId = "scale") {
  fireEvent.click(screen.getByRole("radio", { name: "Type weight" }));
  fireEvent.change(screen.getByTestId(`${testId}-typed-input`), { target: { value } });
  fireEvent.click(screen.getByTestId(`${testId}-typed-use`));
}

describe("ScalePanel: typed weight", () => {
  beforeEach(() => {
    useScaleStore.getState().setSource("simulated");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("parses a typed gram string to integer mg and marks the source as manual", () => {
    const onCapture = vi.fn();
    render(<ScalePanel targetMg={30000} what="parcel" capturedMg={null} onCapture={onCapture} cue={false} />);

    typeWeight("38.12");

    expect(onCapture).toHaveBeenCalledWith(38120);
    expect(useScaleStore.getState().source).toBe("manual");
    expect(useScaleStore.getState().capturedMg).toBe(38120);
  });

  it.each([
    ["abc", /up to 3 decimals/],
    ["40.0001", /up to 3 decimals/],
    ["0", /more than 0 g/],
    ["10000.001", /over 10 kg/],
  ])("rejects %s without capturing", (input, message) => {
    const onCapture = vi.fn();
    render(<ScalePanel targetMg={30000} what="parcel" capturedMg={null} onCapture={onCapture} cue={false} />);

    typeWeight(input);

    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(onCapture).not.toHaveBeenCalled();
    expect(useScaleStore.getState().capturedMg).toBeNull();
  });

  it("keeps the scripted story figure when requiredMg is set", () => {
    const onCapture = vi.fn();
    render(
      <ScalePanel targetMg={40000} requiredMg={40000} what="40 g bar" capturedMg={null} onCapture={onCapture} cue={false} />,
    );

    typeWeight("39.5");
    expect(screen.getByRole("alert")).toHaveTextContent("40.000 g");
    expect(onCapture).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId("scale-typed-input"), { target: { value: "40.000 g" } });
    fireEvent.click(screen.getByTestId("scale-typed-use"));
    expect(onCapture).toHaveBeenCalledWith(40000);
  });

  it("switching back to the scale clears the typed source", () => {
    render(<ScalePanel targetMg={30000} what="parcel" capturedMg={null} onCapture={vi.fn()} cue={false} />);
    fireEvent.click(screen.getByRole("radio", { name: "Type weight" }));
    useScaleStore.getState().setTypedReading(1234);
    fireEvent.click(screen.getByRole("radio", { name: "Read scale" }));
    expect(useScaleStore.getState().source).toBe("simulated");
    expect(screen.getByTestId("scale-capture")).toBeInTheDocument();
  });

  it("LiveIssueCounter posts a typed weight with source=manual and leaves the karigar to co-sign", async () => {
    const scaleBodies: Array<Record<string, unknown>> = [];
    const eventBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/v1/orders") && init?.method === "POST") {
          return new Response(JSON.stringify({ id: "order-99", code: "#99" }), { status: 201 });
        }
        if (url.endsWith("/v1/scale/readings")) {
          scaleBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
          return new Response(JSON.stringify({ id: "sr-99" }), { status: 201 });
        }
        if (url.endsWith("/v1/events")) {
          eventBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
          return new Response(JSON.stringify({ id: "EV-99", hash: "a".repeat(64), sealed: false }), { status: 201 });
        }
        if (url.includes("/transit-pass")) return new Response("{}", { status: 404 });
        if (url.includes("/karigars")) return new Response(JSON.stringify({ karigars: [] }), { status: 200 });
        if (url.includes("/devices")) return new Response(JSON.stringify({ devices: [] }), { status: 200 });
        return new Response("{}", { status: 200 });
      }),
    );

    render(<LiveIssueCounter />);
    typeWeight("31.250");
    fireEvent.click(screen.getByTestId("live-issue-submit"));

    await waitFor(() => expect(screen.getByTestId("live-issue-created")).toBeInTheDocument());
    expect(scaleBodies[0]?.source).toBe("manual");
    expect(scaleBodies[0]?.weight_mg).toBe(31250);
    expect(eventBodies[0]?.gold_mg).toBe(31250);
    expect(eventBodies[0]?.auto_sign_karigar).toBe(false);
  });
});
