import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  enqueueOfflineDraft,
  listOfflineDrafts,
  signOfflineDraft,
  syncOutboxNow,
  verifyOfflineDraftSignature,
  type OfflineSignedDraft,
} from "@/lib/offlineOutbox";
import { KarigarMirror } from "@/features/explore/KarigarMirror";

function installInMemoryIndexedDb() {
  const storeData = new Map<string, OfflineSignedDraft>();

  const makeReq = <T,>(resultFn: () => T) => {
    const req: Record<string, unknown> = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    };
    queueMicrotask(() => {
      try {
        req.result = resultFn();
        if (typeof req.onupgradeneeded === "function") {
          (req.onupgradeneeded as () => void)();
        }
        if (typeof req.onsuccess === "function") {
          (req.onsuccess as () => void)();
        }
      } catch (err) {
        req.error = err;
        if (typeof req.onerror === "function") {
          (req.onerror as () => void)();
        }
      }
    });
    return req;
  };

  const mockDb = {
    objectStoreNames: { contains: () => true },
    createObjectStore: vi.fn(),
    close: vi.fn(),
    transaction: () => {
      const tx: Record<string, unknown> = {
        oncomplete: null,
        onerror: null,
        objectStore: () => ({
          put: (item: OfflineSignedDraft) => {
            storeData.set(item.event_id, item);
            queueMicrotask(() => {
              if (typeof tx.oncomplete === "function") {
                (tx.oncomplete as () => void)();
              }
            });
          },
          getAll: () => makeReq(() => Array.from(storeData.values())),
        }),
      };
      return tx;
    },
  };

  vi.stubGlobal("indexedDB", {
    open: () => makeReq(() => mockDb),
  });

  return storeData;
}

describe("offlineOutbox & KarigarMirror", () => {
  let storeData: Map<string, OfflineSignedDraft>;

  beforeEach(() => {
    storeData = installInMemoryIndexedDb();
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("signs offline drafts with Ed25519 and detects payload tampering", async () => {
    const signed = signOfflineDraft({
      event_id: "OFF-TEST-01",
      pair_id: "PAIR-SHETTY-P-RAFIQ",
      shop_id: "shop-shetty",
      karigar_id: "p-rafiq",
      event_type: "DISPUTE_OPEN",
      weight_mg: 130,
      fineness_ppt: 916,
      note: "Offline safety note",
      queued_at: "2026-12-04T10:00:00.000Z",
      synced: false,
    });

    expect(signed.payload_hash_hex).toMatch(/^[0-9a-f]{64}$/);
    expect(signed.karigar_pubkey_hex).toMatch(/^[0-9a-f]{64}$/);
    expect(signed.karigar_sig_hex).toMatch(/^[0-9a-f]{128}$/);
    expect(verifyOfflineDraftSignature(signed)).toBe(true);

    const tampered = { ...signed, weight_mg: 999 };
    expect(verifyOfflineDraftSignature(tampered)).toBe(false);

    await enqueueOfflineDraft(signed);
    const listed = await listOfflineDrafts();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.karigar_sig_hex).toBe(signed.karigar_sig_hex);
  });

  it("syncOutboxNow only flips synced=true on HTTP 2xx and preserves pending on 422", async () => {
    await enqueueOfflineDraft({
      event_id: "OFF-SYNC-01",
      pair_id: "PAIR-SHETTY-P-RAFIQ",
      shop_id: "shop-shetty",
      karigar_id: "p-rafiq",
      event_type: "DISPUTE_OPEN",
      weight_mg: 130,
      fineness_ppt: 916,
      note: "Offline safety note",
      queued_at: "2026-12-04T10:00:00.000Z",
      synced: false,
    });

    const failFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Invalid Ed25519 signature" }), {
        status: 422,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const failRes = await syncOutboxNow({ fetchFn: failFetch as unknown as typeof fetch });
    expect(failRes.ok).toBe(false);
    expect(failRes.pendingCount).toBe(1);
    expect(failRes.error).toContain("Invalid Ed25519 signature");
    expect(storeData.get("OFF-SYNC-01")?.synced).toBe(false);

    const okFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ committed: [{ event_id: "OFF-SYNC-01" }], count: 1 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const okRes = await syncOutboxNow({ fetchFn: okFetch as unknown as typeof fetch });
    expect(okRes.ok).toBe(true);
    expect(okRes.syncedCount).toBe(1);
    expect(okRes.pendingCount).toBe(0);
    expect(storeData.get("OFF-SYNC-01")?.synced).toBe(true);
    expect(okFetch).toHaveBeenCalledWith(
      "/v1/sync",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("KarigarMirror shows inline sync error/success feedback and speaks tts_verbalized on listen", async () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak: speakMock, cancel: cancelMock });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class MockUtterance {
        text: string;
        lang = "";
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(text: string) {
          this.text = text;
        }
      },
    );

    let syncAttempts = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/v1/demo/state")) {
        return new Response(
          JSON.stringify({
            current_step: "S01",
            done: [],
            orders: [],
            events: [],
            audio_ready: false,
            audio_source: {},
            chain: { valid: true, checked: 0, length: 0, head_hash: "0".repeat(64) },
          }),
          { status: 200 },
        );
      }
      if (url.includes("/workspace")) {
        return new Response(
          JSON.stringify({
            karigar: {
              id: "p-rafiq",
              name: "Rafiq Sheikh",
              native_name: "রফিক শেখ",
              vishwakarma_id: "PMV-01",
              pm_vishwakarma_digital_txns: 22,
            },
            shop_balances: [],
            pending_events: [],
            unsettled_kharchi_paise: 100000,
          }),
          { status: 200 },
        );
      }
      if (url.includes("/consents")) {
        return new Response(JSON.stringify({ consents: [] }), { status: 200 });
      }
      if (url.includes("/v1/sync")) {
        syncAttempts += 1;
        if (syncAttempts === 1) {
          return new Response(JSON.stringify({ detail: "Sync server unavailable" }), { status: 503 });
        }
        return new Response(JSON.stringify({ committed: [], count: 1 }), { status: 200 });
      }
      if (url.includes("/v1/agents/karigar-munim")) {
        return new Response(
          JSON.stringify({
            answer_en: "Rafiq Sheikh holds 40.000 g.",
            answer_bn: "রফিকের কাছে ৪০.০০০ গ্রাম সোনা আছে।",
            tts_verbalized: "40 গ্রাম, মজুরি 1000 টাকা",
          }),
          { status: 200 },
        );
      }
      if (url.includes("/v1/voice/readback")) {
        return new Response(
          JSON.stringify({
            audio_url: "/v1/demo/audio/S03_readback_bn.mp3",
            cached: true,
            source: "cached",
          }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <KarigarMirror />
      </QueryClientProvider>,
    );

    const queueBtn = await screen.findByRole("button", { name: /Queue offline safety note/i });
    fireEvent.click(queueBtn);

    const flushBtn = await screen.findByRole("button", { name: /Flush 1 to \/v1\/sync/i });
    fireEvent.click(flushBtn);

    const errorAlert = await screen.findByTestId("outbox-sync-feedback");
    expect(errorAlert).toHaveTextContent("Sync server unavailable");
    expect(screen.getByRole("button", { name: /Flush 1 to \/v1\/sync/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Flush 1 to \/v1\/sync/i }));
    await waitFor(() => {
      expect(screen.getByTestId("outbox-sync-feedback")).toHaveTextContent(/Synced 1/i);
    });

    const listenBtn = screen.getAllByRole("button", { name: /^listen$/i })[0]!;
    fireEvent.click(listenBtn);

    await waitFor(() => {
      expect(speakMock).toHaveBeenCalledTimes(1);
    });
    const spokenUtterance = speakMock.mock.calls[0]?.[0] as { text: string };
    expect(spokenUtterance.text).toBe("40 গ্রাম, মজুরি 1000 টাকা");
  });
});
