"use client";

/**
 * Browser-side Rust WebAssembly Verifier (`apps/web/src/lib/wasmVerifier.ts`).
 * Loads `/wasm/tola_ledger_wasm.wasm` (`39.60 KB` gzipped, compiled from `crates/tola-ledger-core`)
 * to execute zero-float integer `mg` math, `SHA-256` chain hashing, and `TOLA-ED25519-STRICT`
 * signature verification directly inside the Jeweller, Karigar, or Lender browser!
 */

export interface WasmLedgerRuntime {
  fineMg(weightMg: number, finenessPpt: number): number;
  allowedWastageMg(issuedMg: number, normBps: number): number;
  parseScaleFrameMg(asciiFrame: string): number | null;
  sha256Hex(input: string | Uint8Array): string;
  computeChainHashHex(prevHashHex: string, seq: number, bodyHashHex: string): string;
  verifyEventEd25519Strict(
    pairId: string,
    bodyHashHex: string,
    readbackHashHex: string,
    pubkeyHex: string,
    sigHex: string,
  ): boolean;
}

interface RawWasmExports {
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
}

let cachedPromise: Promise<WasmLedgerRuntime> | null = null;

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function loadTolaWasm(): Promise<WasmLedgerRuntime> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const res = await fetch("/wasm/tola_ledger_wasm.wasm");
    const buf = await res.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(buf, {});
    const exp = instance.exports as unknown as RawWasmExports;
    const memory = exp.memory;
    const scratchBase = exp.tola_scratch_ptr();
    const encoder = new TextEncoder();

    return {
      fineMg(weightMg: number, finenessPpt: number): number {
        return Number(exp.tola_fine_mg(BigInt(Math.trunc(weightMg)), Math.trunc(finenessPpt)));
      },
      allowedWastageMg(issuedMg: number, normBps: number): number {
        return Number(exp.tola_allowed_wastage_mg(BigInt(Math.trunc(issuedMg)), Math.trunc(normBps)));
      },
      parseScaleFrameMg(asciiFrame: string): number | null {
        const bytes = encoder.encode(asciiFrame);
        if (bytes.length === 0 || bytes.length > 512) return null;
        new Uint8Array(memory.buffer, scratchBase, bytes.length).set(bytes);
        const resMg = exp.tola_parse_scale_frame_mg(scratchBase, bytes.length);
        return resMg === BigInt("-9223372036854775808") ? null : Number(resMg);
      },
      sha256Hex(input: string | Uint8Array): string {
        const bytes = typeof input === "string" ? encoder.encode(input) : input;
        const inPtr = scratchBase;
        const outPtr = scratchBase + bytes.length + 16;
        new Uint8Array(memory.buffer, inPtr, bytes.length).set(bytes);
        if (exp.tola_sha256(inPtr, bytes.length, outPtr) !== 0) {
          throw new Error("WASM SHA-256 bounds error");
        }
        return bytesToHex(new Uint8Array(memory.buffer, outPtr, 32));
      },
      computeChainHashHex(prevHashHex: string, seq: number, bodyHashHex: string): string {
        const prev = hexToBytes(prevHashHex);
        const bh = hexToBytes(bodyHashHex);
        const prevPtr = scratchBase;
        const bhPtr = scratchBase + 32;
        const outPtr = scratchBase + 64;
        new Uint8Array(memory.buffer, prevPtr, 32).set(prev);
        new Uint8Array(memory.buffer, bhPtr, 32).set(bh);
        if (exp.tola_compute_chain_hash(prevPtr, BigInt(seq), bhPtr, outPtr) !== 0) {
          throw new Error("WASM chain hash error");
        }
        return bytesToHex(new Uint8Array(memory.buffer, outPtr, 32));
      },
      verifyEventEd25519Strict(
        pairId: string,
        bodyHashHex: string,
        readbackHashHex: string,
        pubkeyHex: string,
        sigHex: string,
      ): boolean {
        const pairBytes = encoder.encode(pairId);
        let offset = scratchBase;
        const pairPtr = offset;
        new Uint8Array(memory.buffer, pairPtr, pairBytes.length).set(pairBytes);
        offset += pairBytes.length;

        const bhPtr = offset;
        new Uint8Array(memory.buffer, bhPtr, 32).set(hexToBytes(bodyHashHex));
        offset += 32;

        const rbPtr = offset;
        new Uint8Array(memory.buffer, rbPtr, 32).set(hexToBytes(readbackHashHex));
        offset += 32;

        const pkPtr = offset;
        new Uint8Array(memory.buffer, pkPtr, 32).set(hexToBytes(pubkeyHex));
        offset += 32;

        const sigPtr = offset;
        new Uint8Array(memory.buffer, sigPtr, 64).set(hexToBytes(sigHex));

        return exp.tola_verify_event_ed25519_strict(
          pairPtr,
          pairBytes.length,
          bhPtr,
          rbPtr,
          pkPtr,
          sigPtr,
        ) === 1;
      },
    };
  })().catch((err) => {
    cachedPromise = null;
    throw err;
  });

  return cachedPromise;
}
