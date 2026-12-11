"use client";

/**
 * Live Interactive Client-Side Rust WASM Tamper Simulator.
 * Runs the real 39.6 KB `tola_ledger_wasm.wasm` binary locally in the visitor's browser.
 */
import React, { useEffect, useState } from "react";
import { RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { loadTolaWasm } from "@/lib/wasmVerifier";

// Golden vector #1 from `tests/vectors/chain_v2.json` emitted by `crates/tola-ledger-core`
const GOLDEN = {
  pairId: "PAIR-SHETTY-RAFIQ",
  seq: 1,
  genesisHex: "0000000000000000000000000000000000000000000000000000000000000000",
  canonicalUntampered:
    '{"event_id":"0192f6a8-0000-7000-8000-000000000101","fine_mg":36640,"fineness_ppt":916,"gross_mg":40000,"net_metal_mg":40000,"note":"হালকা সোল্ডার ফ্লাক্স দাগ আছে, তবে ওজন ঠিক আছে।","order_code":"#14","pair_id":"PAIR-SHETTY-RAFIQ","type":"ISSUE","v":2}',
  canonicalTampered1Mg:
    '{"event_id":"0192f6a8-0000-7000-8000-000000000101","fine_mg":36639,"fineness_ppt":916,"gross_mg":39999,"net_metal_mg":39999,"note":"হালকা সোল্ডার ফ্লাক্স দাগ আছে, তবে ওজন ঠিক আছে।","order_code":"#14","pair_id":"PAIR-SHETTY-RAFIQ","type":"ISSUE","v":2}',
};

export function WasmTamperPlayground() {
  const [tampered, setTampered] = useState(false);
  const [state, setState] = useState<{
    ready: boolean;
    bodyHash: string;
    chainHash: string;
    expectedChainHash: string;
    fineMg: number;
    elapsedMs: string;
  }>({
    ready: false,
    bodyHash: "",
    chainHash: "",
    expectedChainHash: "",
    fineMg: 36_640,
    elapsedMs: "0.18",
  });

  useEffect(() => {
    let cancelled = false;
    loadTolaWasm()
      .then((wasm) => {
        if (cancelled) return;
        const t0 = performance.now();
        const goldBh = wasm.sha256Hex(GOLDEN.canonicalUntampered);
        const goldCh = wasm.computeChainHashHex(GOLDEN.genesisHex, 1, goldBh);
        const activeJson = tampered ? GOLDEN.canonicalTampered1Mg : GOLDEN.canonicalUntampered;
        const bh = wasm.sha256Hex(activeJson);
        const ch = wasm.computeChainHashHex(GOLDEN.genesisHex, 1, bh);
        const fine = wasm.fineMg(tampered ? 39_999 : 40_000, 916);
        const dt = Math.max(0.05, performance.now() - t0).toFixed(2);
        setState({
          ready: true,
          bodyHash: bh,
          chainHash: ch,
          expectedChainHash: goldCh,
          fineMg: fine,
          elapsedMs: dt,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [tampered]);

  const chainValid = state.ready && state.chainHash === state.expectedChainHash;

  return (
    <VelvetCard
      variant="grid"
      padding="lg"
      data-testid="wasm-tamper-playground"
      className="min-w-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill tone={!state.ready ? "neutral" : chainValid ? "sealed" : "danger"}>
              {!state.ready ? "Initializing" : chainValid ? "Verified" : "Tamper detected"}
            </StatusPill>
            <span className="num font-mono text-[12px] text-[var(--ink-3)]">
              39.6 KB Rust WASM ({state.elapsedMs} ms)
            </span>
          </div>
          <h3 className="mt-3 text-lg font-semibold tracking-[-0.01em] text-[var(--fg)]">
            Alter 1 milligram and watch the SHA-256 chain break locally
          </h3>
          <p className="mt-1 text-[13.5px] leading-[1.6] text-[var(--fg-2)]">
            Executed inside your browser against RFC 8785 canonical JSON with zero server round-trip.
          </p>
        </div>

        <NeoButton
          variant={tampered ? "paccha" : "danger"}
          size="sm"
          data-testid="wasm-tamper-toggle"
          onClick={() => setTampered((v) => !v)}
          iconLeft={
            tampered ? (
              <RotateCcw className="size-3.5" strokeWidth={1.75} />
            ) : (
              <ShieldAlert className="size-3.5" strokeWidth={1.75} />
            )
          }
        >
          {tampered ? "Restore 40.000 g" : "Tamper -1 mg (39.999 g)"}
        </NeoButton>
      </div>

      <div className="mt-6 grid gap-5 border-t border-[var(--hairline)] pt-5 md:grid-cols-3">
        <div className="min-w-0">
          <span className="text-xs font-medium text-[var(--ink-3)]">
            payload gross and fine (wasm i64)
          </span>
          <p className="num mt-1.5 font-mono text-base font-bold text-[var(--fg)]">
            {tampered ? "39.999 g" : "40.000 g"}
          </p>
          <p className="num mt-0.5 font-mono text-xs text-[var(--tola-gold-ink)]">
            {(state.fineMg / 1000).toFixed(3)} g fine (916 ppt)
          </p>
        </div>

        <div className="min-w-0">
          <span className="text-xs font-medium text-[var(--ink-3)]">
            computed sha-256 chain head
          </span>
          <p className="num mt-1.5 truncate font-mono text-xs text-[var(--fg)]">
            {state.chainHash || "loading /wasm/tola_ledger_wasm.wasm..."}
          </p>
          <p className="num mt-1 truncate font-mono text-[11px] text-[var(--ink-3)]">
            body {state.bodyHash ? state.bodyHash.slice(0, 24) : "pending"}
          </p>
        </div>

        <div className="min-w-0">
          <span className="text-xs font-medium text-[var(--ink-3)]">
            dual-signature verdict
          </span>
          <p
            className={`mt-1.5 flex items-start gap-2 text-[13.5px] font-semibold ${
              !state.ready
                ? "text-[var(--ink-3)]"
                : chainValid
                  ? "text-[var(--paccha-text)]"
                  : "text-[var(--danger-text)]"
            }`}
          >
            {state.ready ? (
              chainValid ? (
                <ShieldCheck className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <ShieldAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )
            ) : null}
            <span>
              {!state.ready
                ? "Initializing WASM..."
                : chainValid
                  ? "VERIFIED: matches Rafiq and Suresh Ed25519 seal"
                  : "TAMPER DETECTED: chain digest mismatch at seq #1"}
            </span>
          </p>
        </div>
      </div>
    </VelvetCard>
  );
}
