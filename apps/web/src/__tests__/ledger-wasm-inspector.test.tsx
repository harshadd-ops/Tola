import fs from "node:fs";
import path from "node:path";
import React from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  canonicalJcsNfc,
  LedgerPage,
  LenderPage,
  verifyLedgerWithWasm,
  type LedgerChainEvent,
} from "@/features/explore/ExplorePages";
import { SiteNav } from "@/components/tola/SiteNav";
import { useSessionStore } from "@/stores/session";
import { StoryRail } from "@/features/story/StoryRail";
import { Stage } from "@/features/story/Stage";
import { KarigarPhone } from "@/features/karigar/KarigarPhone";
import { JewellerPhone, type JewellerPhoneLang } from "@/features/jeweller/JewellerPhone";
import { signEventHashForPersona } from "@/lib/crypto";
import type { WasmLedgerRuntime } from "@/lib/wasmVerifier";
import { useStoryStore } from "@/stores/story";

const { loadTolaWasmMock } = vi.hoisted(() => ({
  loadTolaWasmMock: vi.fn(),
}));

vi.mock("@/lib/wasmVerifier", () => ({
  loadTolaWasm: loadTolaWasmMock,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/ledger",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/tola/ThemeToggle", () => ({
  ThemeToggle: () => <button type="button">theme</button>,
}));

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    m: new Proxy(
      {},
      {
        get: (_target, tag: string) =>
          function MotionStub({
            children,
            ...rest
          }: React.HTMLAttributes<HTMLElement> & Record<string, unknown>) {
            const cleanRest = { ...rest };
            delete cleanRest.initial;
            delete cleanRest.animate;
            delete cleanRest.exit;
            delete cleanRest.transition;
            return React.createElement(tag, cleanRest, children);
          },
      },
    ),
  };
});

async function createRealNodeWasmRuntime(): Promise<WasmLedgerRuntime> {
  const wasmPath = path.resolve(process.cwd(), "public/wasm/tola_ledger_wasm.wasm");
  const buf = fs.readFileSync(wasmPath);
  const { instance } = await WebAssembly.instantiate(buf, {});
  const exp = instance.exports as unknown as {
    memory: WebAssembly.Memory;
    tola_scratch_ptr(): number;
    tola_fine_mg(weightMg: bigint, finenessPpt: number): bigint;
    tola_allowed_wastage_mg(issuedMg: bigint, normBps: number): bigint;
    tola_parse_scale_frame_mg(ptr: number, len: number): bigint;
    tola_sha256(inPtr: number, inLen: number, outPtr: number): number;
    tola_compute_chain_hash(prevPtr: number, seq: bigint, bhPtr: number, outPtr: number): number;
    tola_verify_event_ed25519_strict(
      pairPtr: number,
      pairLen: number,
      bhPtr: number,
      rbPtr: number,
      pkPtr: number,
      sigPtr: number,
    ): number;
  };
  const memory = exp.memory;
  const scratchBase = exp.tola_scratch_ptr();
  const encoder = new TextEncoder();

  const hexToBytes = (hex: string) => {
    const clean = hex.trim();
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  };
  const bytesToHex = (bytes: Uint8Array) =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

  return {
    fineMg: (w, f) => Number(exp.tola_fine_mg(BigInt(Math.trunc(w)), Math.trunc(f))),
    allowedWastageMg: (i, n) =>
      Number(exp.tola_allowed_wastage_mg(BigInt(Math.trunc(i)), Math.trunc(n))),
    parseScaleFrameMg: (frame) => {
      const bytes = encoder.encode(frame);
      new Uint8Array(memory.buffer, scratchBase, bytes.length).set(bytes);
      const res = exp.tola_parse_scale_frame_mg(scratchBase, bytes.length);
      return res === BigInt("-9223372036854775808") ? null : Number(res);
    },
    sha256Hex: (input) => {
      const bytes = typeof input === "string" ? encoder.encode(input) : input;
      const inPtr = scratchBase;
      const outPtr = scratchBase + bytes.length + 16;
      new Uint8Array(memory.buffer, inPtr, bytes.length).set(bytes);
      if (exp.tola_sha256(inPtr, bytes.length, outPtr) !== 0) {
        throw new Error("WASM SHA-256 error");
      }
      return bytesToHex(new Uint8Array(memory.buffer, outPtr, 32));
    },
    computeChainHashHex: (prevHashHex, seq, bodyHashHex) => {
      const prevPtr = scratchBase;
      const bhPtr = scratchBase + 32;
      const outPtr = scratchBase + 64;
      new Uint8Array(memory.buffer, prevPtr, 32).set(hexToBytes(prevHashHex));
      new Uint8Array(memory.buffer, bhPtr, 32).set(hexToBytes(bodyHashHex));
      if (exp.tola_compute_chain_hash(prevPtr, BigInt(seq), bhPtr, outPtr) !== 0) {
        throw new Error("WASM computeChainHash error");
      }
      return bytesToHex(new Uint8Array(memory.buffer, outPtr, 32));
    },
    verifyEventEd25519Strict: () => false,
  };
}

function buildSignedChain(
  wasm: WasmLedgerRuntime,
  karigarId: string,
  items: Array<{ id: string; type: string; order: string; gold_mg: number; timestamp: string }>,
): LedgerChainEvent[] {
  let prev = "0".repeat(64);
  return items.map((item, idx) => {
    const seq = idx + 1;
    const payload = {
      order: item.order,
      gold_mg: item.gold_mg,
      fineness: 916,
      fine_mg: wasm.fineMg(item.gold_mg, 916),
    };
    const envelope = {
      prev_hash: prev,
      seq,
      event_type: item.type,
      timestamp: item.timestamp,
      actor_id: "p-suresh",
      karigar_id: karigarId,
      order_id: `ord-${item.order.replace("#", "")}`,
      payload,
    };
    const eventHash = wasm.sha256Hex(canonicalJcsNfc(envelope));
    const jSig = signEventHashForPersona("p-suresh", eventHash);
    const kSig = signEventHashForPersona(karigarId, eventHash);
    const row: LedgerChainEvent = {
      id: item.id,
      seq,
      karigar_id: karigarId,
      order_id: `ord-${item.order.replace("#", "")}`,
      order: item.order,
      type: item.type,
      event_type: item.type,
      timestamp: item.timestamp,
      actor_id: "p-suresh",
      jeweller_signer_id: "p-suresh",
      payload,
      prev_hash: prev,
      event_hash: eventHash,
      hash: eventHash,
      jeweller_sig: jSig,
      karigar_sig: kSig,
      tampered_in_sandbox: false,
    };
    prev = eventHash;
    return row;
  });
}

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe("TASK-6: Unified Rust WASM Chain Inspector & Accessibility Polish", () => {
  let realWasm: WasmLedgerRuntime;
  let chainsByKarigar: Record<string, LedgerChainEvent[]>;

  beforeEach(async () => {
    realWasm = await createRealNodeWasmRuntime();
    loadTolaWasmMock.mockResolvedValue(realWasm);
    chainsByKarigar = {
      "p-rafiq": buildSignedChain(realWasm, "p-rafiq", [
        { id: "R5", type: "ISSUE", order: "#14", gold_mg: 40_000, timestamp: "2026-10-12T10:02:00+05:30" },
        { id: "R6", type: "RETURN", order: "#14", gold_mg: 38_120, timestamp: "2026-10-15T16:10:00+05:30" },
        { id: "R7", type: "SCRAP_RETURN", order: "#14", gold_mg: 500, timestamp: "2026-10-15T16:11:00+05:30" },
      ]),
      "p-manju": buildSignedChain(realWasm, "p-manju", [
        { id: "M1", type: "ISSUE", order: "#21", gold_mg: 24_480, timestamp: "2026-10-10T11:00:00+05:30" },
        { id: "M2", type: "RETURN", order: "#21", gold_mg: 24_100, timestamp: "2026-10-14T17:00:00+05:30" },
      ]),
      "p-subrata": buildSignedChain(realWasm, "p-subrata", [
        { id: "SU1", type: "ISSUE", order: "#31", gold_mg: 28_870, timestamp: "2026-10-11T11:00:00+05:30" },
        { id: "SU2", type: "RETURN", order: "#31", gold_mg: 28_500, timestamp: "2026-10-16T17:00:00+05:30" },
      ]),
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    useStoryStore.setState({ stepIndex: 0, ready: true });
  });

  it("verifies all karigars (p-rafiq, p-manju, p-subrata) with real Rust WASM + Ed25519 and detects 1-mg cascade", () => {
    for (const karigarId of ["p-rafiq", "p-manju", "p-subrata"] as const) {
      const chain = chainsByKarigar[karigarId]!;
      const pass = verifyLedgerWithWasm(chain, {}, realWasm, karigarId);
      expect(pass.valid).toBe(true);
      expect(pass.checked).toBe(chain.length);
      expect(pass.signaturesChecked).toBe(chain.length * 2);
      expect(Number(pass.elapsedMs)).toBeGreaterThan(0);

      const firstId = chain[0]!.id;
      const secondId = chain[1]!.id;
      const tampered = verifyLedgerWithWasm(chain, { [firstId]: -1 }, realWasm, karigarId);
      expect(tampered.valid).toBe(false);
      expect(tampered.brokenAtId).toBe(firstId);
      expect(tampered.rows[firstId]!.isBrokenLink).toBe(true);
      expect(tampered.rows[firstId]!.envelopeHashValid).toBe(false);
      expect(tampered.rows[secondId]!.downstreamUntrusted).toBe(true);
      expect(tampered.rows[secondId]!.wasmCascadeDiverged).toBe(true);
    }
  });

  it("decouples LedgerPage from /v1/demo/state, clears stale rows on switch, expands JCS, and toggles 1-mg tamper", async () => {
    let resolveManjuFetch!: (value: Response) => void;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/v1/demo/state")) {
        throw new Error("LedgerPage must not block on /v1/demo/state");
      }
      if (url.includes("karigarId=p-rafiq")) {
        return Promise.resolve(
          new Response(JSON.stringify({ events: chainsByKarigar["p-rafiq"] }), { status: 200 }),
        );
      }
      if (url.includes("karigarId=p-manju")) {
        return new Promise<Response>((resolve) => {
          resolveManjuFetch = resolve;
        });
      }
      return Promise.resolve(
        new Response(JSON.stringify({ events: chainsByKarigar["p-subrata"] }), { status: 200 }),
      );
    });

    renderWithQuery(<LedgerPage />);

    // Renders Rafiq immediately with PASS Rust WASM + Ed25519 badge
    await waitFor(() => {
      expect(screen.getByTestId("wasm-chain-badge")).toHaveTextContent(/PASS · Rust WASM \+ Ed25519/);
    });
    expect(screen.getByTestId("ledger-row-R5")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("/v1/demo/state"), expect.anything());

    // Expand JCS view on Rafiq's R5 row
    fireEvent.click(screen.getByTestId("jcs-toggle-R5"));
    expect(screen.getByTestId("jcs-panel-R5")).toHaveTextContent("CANONICAL RFC 8785 JCS DIGEST");
    expect(screen.getByTestId("jcs-panel-R5")).toHaveTextContent("(MATCH)");

    // Tamper ±1 mg on R5 -> breaks R5 and marks R6/R7 downstream untrusted
    fireEvent.click(screen.getByTestId("tamper-toggle-R5"));
    expect(screen.getByTestId("wasm-chain-badge")).toHaveTextContent(/TAMPERED · Broken at R5/);
    expect(screen.getByTestId("ledger-row-R5")).toHaveAttribute("data-chain-status", "broken");
    expect(screen.getByTestId("ledger-row-R6")).toHaveAttribute("data-chain-status", "downstream-untrusted");
    expect(screen.getByTestId("jcs-panel-R5")).toHaveTextContent("(MISMATCH)");

    // Restore R5 -> returns to PASS
    fireEvent.click(screen.getByTestId("tamper-toggle-R5"));
    expect(screen.getByTestId("wasm-chain-badge")).toHaveTextContent(/PASS · Rust WASM \+ Ed25519/);

    // Switch to Manjunath -> stale Rafiq rows clear immediately before Manjunath fetch resolves
    fireEvent.click(screen.getByRole("radio", { name: "Manjunath Achar" }));
    expect(screen.queryByTestId("ledger-row-R5")).not.toBeInTheDocument();

    resolveManjuFetch(
      new Response(JSON.stringify({ events: chainsByKarigar["p-manju"] }), { status: 200 }),
    );
    await waitFor(() => {
      expect(screen.getByTestId("ledger-row-M1")).toBeInTheDocument();
    });
    expect(screen.getByTestId("wasm-chain-badge")).toHaveTextContent(/PASS · Rust WASM \+ Ed25519/);
  });

  it("gives all 13 StoryRail step buttons min-h-[44px] touch targets", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ done: ["S01"], audio_source: "placeholder" }), { status: 200 }),
    );
    renderWithQuery(<StoryRail />);
    const stepIds = ["S01", "S02", "S03", "S04", "S05", "S06", "S07", "S08", "S09", "S10", "S11", "S12", "S13"];
    for (const id of stepIds) {
      const btn = screen.getByTestId(`rail-step-${id}`);
      expect(btn.className).toContain("min-h-[44px]");
    }
  });

  it("exposes mobile Live Counter and Explore navigation pills in Stage", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          done: [],
          audio_source: "placeholder",
          karigars: [],
          scale_readings: {},
          orders: [],
          events: [],
          chain: { valid: true, length: 0, head_hash: "0".repeat(64), broken_at: null },
          voice_notes: {},
          reconcile: null,
          dispute: null,
          settlement: null,
          payment: null,
          passport_preview: {
            window: "2026-04-20/2026-10-18",
            orders: 14,
            grams_handled_mg: 194000,
            grams_handled_fine_mg: 177704,
            returned: 14,
            on_time: 13,
            on_time_pct_str: "93%",
            allowed_wastage_mg: 4850,
            actual_wastage_mg: 4060,
            approved_adjustment_mg: 0,
            net_variance_mg: -790,
            allowance_used_bps: 8370,
            allowance_used_pct_str: "83.7%",
            disputes_opened: 0,
            disputes_resolved: 0,
            dispute_resolution_minutes: 0,
            jewellers_on_tola: 2,
            jewellers_total_declared: 3,
          },
          passport: null,
        }),
        { status: 200 },
      ),
    );
    renderWithQuery(<Stage />);
    expect(screen.getByTestId("stage-mobile-live-counter")).toHaveAttribute("href", "/jeweller/issue");
    expect(screen.getByTestId("stage-mobile-live-counter")).toHaveTextContent("Live Counter");
    expect(screen.getByTestId("stage-mobile-explore")).toHaveAttribute("href", "/jeweller");
    expect(screen.getByTestId("stage-mobile-explore")).toHaveTextContent("Explore");
  });

  it("adds Escape close, body scroll-lock, and focus trap + restoration to SiteNav mobile drawer", async () => {
    render(<SiteNav />);
    const toggle = screen.getByTestId("mobile-nav-toggle");
    toggle.focus();
    fireEvent.click(toggle);

    const drawer = screen.getByTestId("mobile-nav-drawer");
    expect(drawer).toHaveAttribute("role", "dialog");
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(document.body.style.overflow).toBe("hidden");

    const closeBtn = screen.getByTestId("mobile-nav-close");
    await waitFor(() => {
      expect(document.activeElement).toBe(closeBtn);
    });

    // Shift+Tab from first focusable wraps to last focusable inside drawer
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(drawer.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toHaveTextContent("terms and scope");

    // Tab from last focusable wraps back to first focusable inside drawer
    fireEvent.keyDown(window, { key: "Tab", shiftKey: false });
    expect(document.activeElement).toBe(closeBtn);

    // Escape closes drawer, restores scroll-lock, and returns focus to toggle button
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("mobile-nav-drawer")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(toggle);
  });

  it("renders spoken summary fallback on KarigarPhone listen quick-action when ReadbackPlayer is absent", () => {
    // S04 (index 3) renders Return screen which has no ReadbackPlayer
    useStoryStore.setState({ stepIndex: 3, ready: true });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          done: ["S01", "S02", "S03"],
          audio_source: "placeholder",
          karigars: [],
          scale_readings: {},
          orders: [
            {
              id: "ord-14",
              code: "#14",
              title: "Plain 22K bangles",
              karigar_id: "p-rafiq",
              type: "plain",
              fineness: 916,
              norm_bp: 250,
              issued_mg: 40000,
              issued_fine_mg: 36640,
              allowed_mg: 1000,
              piece_mg: null,
              scrap_mg: null,
              dust_mg: null,
              returned_total_mg: null,
              loss_mg: null,
              labour_paise: 480000,
              issued_on: "2026-10-12",
              due_date: "2026-10-15",
              returned_on: null,
              status: "ISSUED",
            },
          ],
          events: [],
          chain: { valid: true, length: 0, head_hash: "0".repeat(64), broken_at: null },
          voice_notes: {},
          reconcile: null,
          dispute: null,
          settlement: null,
          payment: null,
          passport_preview: {
            window: "2026-04-20/2026-10-18",
            orders: 14,
            grams_handled_mg: 194000,
            grams_handled_fine_mg: 177704,
            returned: 14,
            on_time: 13,
            on_time_pct_str: "93%",
            allowed_wastage_mg: 4850,
            actual_wastage_mg: 4060,
            approved_adjustment_mg: 0,
            net_variance_mg: -790,
            allowance_used_bps: 8370,
            allowance_used_pct_str: "83.7%",
            disputes_opened: 0,
            disputes_resolved: 0,
            dispute_resolution_minutes: 0,
            jewellers_on_tola: 2,
            jewellers_total_declared: 3,
          },
          passport: null,
        }),
        { status: 200 },
      ),
    );

    renderWithQuery(<KarigarPhone />);
    expect(screen.queryByTestId("readback-play")).not.toBeInTheDocument();

    const listenBtn = screen.getByTestId("phone-quick-listen");
    fireEvent.click(listenBtn);

    const summary = screen.getByTestId("phone-listen-summary");
    expect(summary).toBeInTheDocument();
    expect(summary).toHaveTextContent("Hand in Order #14");
    expect(listenBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByTestId("phone-listen-summary-close"));
    expect(screen.queryByTestId("phone-listen-summary")).not.toBeInTheDocument();
  });

  it("KarigarPhone defaults to Hindi (no Bangla), switches languages interactively, and pins bottom nav statically", () => {
    act(() => {
      useSessionStore.setState({ localePinned: null, locale: "en" });
      useStoryStore.setState({ stepIndex: 2, ready: true, phoneLang: "hi" });
    });

    renderWithQuery(<KarigarPhone />);
    const phone = screen.getByTestId("karigar-phone");
    expect(phone).toHaveTextContent("रफ़ीक़ शेख");
    expect(phone).toHaveTextContent("हिंदी");
    expect(phone).not.toHaveTextContent("বাংলা");
    expect(phone).not.toHaveTextContent("রফিক");

    // Static bottom nav is a direct non-scrolling child of karigar-phone
    const bottomNav = screen.getByTestId("phone-bottom-nav");
    expect(bottomNav.parentElement).toBe(phone);
    expect(bottomNav.className).toContain("shrink-0");
    expect(screen.getByTestId("phone-tab-issue")).toBeInTheDocument();
    expect(screen.getByTestId("phone-tab-return")).toBeInTheDocument();
    expect(screen.getByTestId("phone-tab-week")).toBeInTheDocument();
    expect(screen.getByTestId("phone-tab-settle")).toBeInTheDocument();
    expect(screen.getByTestId("phone-tab-passport")).toBeInTheDocument();

    // Switch to English via the phone header language switcher
    fireEvent.click(screen.getByTestId("phone-lang-trigger"));
    expect(screen.getByTestId("phone-lang-menu")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("phone-lang-en"));
    expect(useStoryStore.getState().phoneLang).toBe("en");
    expect(phone).toHaveTextContent("Rafiq Sheikh");
    expect(phone).toHaveTextContent("EN");

    // Switch to Kannada via the phone header language switcher
    fireEvent.click(screen.getByTestId("phone-lang-trigger"));
    fireEvent.click(screen.getByTestId("phone-lang-kn"));
    expect(useStoryStore.getState().phoneLang).toBe("kn");
    expect(phone).toHaveTextContent("ರಫೀಕ್ ಶೇಖ್");
    expect(phone).toHaveTextContent("ಕನ್ನಡ");

    // Restore Hindi default
    act(() => {
      useStoryStore.getState().setPhoneLang("hi");
    });
  });

  it("JewellerPhone renders static bottom nav, switches tabs and languages, and toggles Rule 55 QR preview", () => {
    function Harness() {
      const [lang, setLang] = React.useState<JewellerPhoneLang>("en");
      return (
        <JewellerPhone
          lang={lang}
          onLangChange={setLang}
          karigars={[
            {
              id: "p-rafiq",
              name: "Rafiq Sheikh",
              native_name: "रफ़ीक़ शेख",
              orders_this_week: 2,
              open_mg: 57_400,
              carried_mg: 250,
              open_orders: ["#09", "#14"],
              flagged: ["#14"],
            },
          ]}
          orders={[
            {
              id: "ord-14",
              code: "#14",
              title: "Plain 22K bangles",
              karigar_id: "p-rafiq",
              karigar_name: "Rafiq Sheikh",
              issued_gold_mg: 40_000,
              returned_total_mg: null,
              norm_bp: 250,
              status: "ISSUED",
              due_date: "2026-10-15",
            },
          ]}
          settlement={null}
          primaryScale={{
            id: "dev-1",
            make_model: "Essae DS-252",
            accuracy_class: "Class II",
            verification_cert_ref: "LM-KA-2026-001",
            verified_until: "2027-03-31",
            for_trade: true,
          }}
        />
      );
    }

    render(<Harness />);
    const phone = screen.getByTestId("jeweller-phone");
    const bottomNav = screen.getByTestId("jeweller-phone-bottom-nav");
    expect(bottomNav.parentElement).toBe(phone);
    expect(bottomNav.className).toContain("shrink-0");
    expect(phone).toHaveTextContent("Suresh Shetty");
    expect(phone).toHaveTextContent("57.400");

    // Toggle Rule 55 QR drawer
    fireEvent.click(screen.getByTestId("jeweller-phone-quick-qr"));
    expect(screen.getByTestId("jeweller-phone-qr-drawer")).toHaveTextContent("R55-0014-SHETTY");

    // Switch through tabs (Karigars -> Orders -> Hisab -> Scale)
    fireEvent.click(screen.getByTestId("jeweller-phone-tab-karigars"));
    expect(screen.getByTestId("jeweller-phone-karigars")).toHaveTextContent("Rafiq Sheikh");
    fireEvent.click(screen.getByTestId("jeweller-phone-tab-orders"));
    expect(screen.getByTestId("jeweller-phone-orders")).toHaveTextContent("#14 · Plain 22K bangles");
    fireEvent.click(screen.getByTestId("jeweller-phone-tab-hisab"));
    expect(screen.getByTestId("jeweller-phone-hisab")).toHaveTextContent("0.250");
    fireEvent.click(screen.getByTestId("jeweller-phone-tab-scale"));
    expect(screen.getByTestId("jeweller-phone-scale")).toHaveTextContent("Essae DS-252");

    // Switch language to Hindi
    fireEvent.click(screen.getByTestId("jeweller-phone-lang-trigger"));
    fireEvent.click(screen.getByTestId("jeweller-phone-lang-hi"));
    expect(phone).toHaveTextContent("सुरेश शेट्टी");
    expect(phone).toHaveTextContent("हिंदी");
  });

  it("P0-2 & P0-4: SiteNav switches Indic locales cleanly and LenderPage verifies dynamic Manjunath tokens + 410/404 states", async () => {
    act(() => {
      useSessionStore.setState({ localePinned: null, locale: "en" });
    });
    const navView = render(<SiteNav />);
    const knBtn = screen.getByTestId("lang-btn-kn");
    expect(knBtn.className).toContain("min-h-[44px]");
    fireEvent.click(knBtn);
    expect(useSessionStore.getState().locale).toBe("kn");
    expect(document.documentElement.lang).toBe("kn");
    expect(document.cookie).toContain("tola-locale=kn");
    act(() => {
      useSessionStore.getState().setLocalePinned("en");
    });
    navView.unmount();

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/v1/demo/state")) {
          return new Response(
            JSON.stringify({
              last_done: "S01",
              audio_source: "cached",
              karigars: [],
              done: [],
              scale_readings: {},
              orders: [],
              events: [],
              chain: { valid: true, length: 0, head_hash: "0".repeat(64), broken_at: null },
              voice_notes: {},
              reconcile: null,
              dispute: null,
              settlement: null,
              payment: null,
              passport_preview: {
                window: "2026-04-20/2026-10-18",
                orders: 14,
                grams_handled_mg: 194000,
                grams_handled_fine_mg: 177704,
                returned: 14,
                on_time: 13,
                on_time_pct_str: "93%",
                allowed_wastage_mg: 4850,
                actual_wastage_mg: 4060,
                approved_adjustment_mg: 0,
                net_variance_mg: -790,
                allowance_used_bps: 8370,
                allowance_used_pct_str: "83.7%",
                disputes_opened: 0,
                disputes_resolved: 0,
                dispute_resolution_minutes: 0,
                jewellers_on_tola: 2,
                jewellers_total_declared: 3,
              },
              passport: null,
            }),
            { status: 200 },
          );
        }
        if (url.includes("/v1/passport/ps-manju-5243eb4d")) {
          return new Response(
            JSON.stringify({
              token: "ps-manju-5243eb4d",
              url_path: "/lender/passport/ps-manju-5243eb4d",
              karigar: {
                id: "p-manju",
                name: "Manjunath Achar",
                native_name: "ಮಂಜುನಾಥ್ ಆಚಾರ್",
                city: "Bengaluru",
                origin: null,
                craft: "chains, kada",
                experience_years: 9,
                vishwakarma_id: null,
                pm_vishwakarma_digital_txns: 8,
                pubkey_hex: "a".repeat(64),
              },
              recipient: {
                id: "p-meera",
                name: "Meera Rao",
                org: "Sahyadri Co-operative Credit Society",
              },
              scope: ["grams_handled", "on_time", "variance_vs_norm", "disputes"],
              summary: {
                window: "2026-04-20/2026-10-18",
                orders: 6,
                grams_handled_mg: 142000,
                grams_handled_fine_mg: 130072,
                returned: 6,
                on_time: 6,
                on_time_bps: 10000,
                on_time_pct_str: "100.0%",
                allowed_wastage_mg: 3550,
                actual_wastage_mg: 2980,
                approved_adjustment_mg: 0,
                net_variance_mg: -570,
                allowance_used_bps: 8394,
                allowance_used_pct_str: "83.9%",
                disputes_opened: 0,
                disputes_resolved: 0,
                dispute_resolution_minutes: 0,
                jewellers_on_tola: 1,
                jewellers_total_declared: 2,
              },
              verification: {
                summary_hash: "c".repeat(64),
                server_pubkey_hex: "d".repeat(64),
                server_sig_hex: "e".repeat(128),
                verified: true,
              },
              created_at: "2026-12-05T10:00:00+05:30",
              expires_at: "2026-12-12T10:00:00+05:30",
              revoked: false,
              views: 1,
              lender_banner: "Mocked lender view",
            }),
            { status: 200 },
          );
        }
        if (url.includes("/v1/passport/ps-revoked-410")) {
          return new Response(JSON.stringify({ detail: "Revoked" }), { status: 410 });
        }
        if (url.includes("/v1/passport/ps-missing-404")) {
          return new Response(JSON.stringify({ detail: "Not found" }), { status: 404 });
        }
        return new Response("{}", { status: 200 });
      }),
    );

    const dynView = renderWithQuery(<LenderPage token="ps-manju-5243eb4d" />);
    expect(await screen.findByTestId("lender-karigar-identity")).toHaveTextContent("Manjunath Achar");
    expect(screen.getByTestId("lender-karigar-identity")).toHaveTextContent("ಮಂಜುನಾಥ್ ಆಚಾರ್");
    expect(screen.getAllByTestId("lender-mocked").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ZERO CREDIT SCORE/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId("passport-figures")).toHaveTextContent("142.000");
    dynView.unmount();

    const revView = renderWithQuery(<LenderPage token="ps-revoked-410" />);
    expect(await screen.findByTestId("lender-revoked")).toBeInTheDocument();
    revView.unmount();

    const missView = renderWithQuery(<LenderPage token="ps-missing-404" />);
    expect(await screen.findByTestId("lender-not-found")).toBeInTheDocument();
    missView.unmount();
  });
});
