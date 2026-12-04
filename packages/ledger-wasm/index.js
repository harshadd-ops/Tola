/**
 * `@tola/ledger-wasm` — Zero-Dependency WebAssembly Loader over `crates/tola-ledger-wasm`.
 * Works in Browser (`fetch` / `ArrayBuffer`) and Node/Vitest (`fs.readFile`).
 */

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function instantiateTolaWasm(wasmBytes) {
  const { instance } = await WebAssembly.instantiate(wasmBytes, {});
  const exp = instance.exports;
  const memory = exp.memory;
  const scratchBase = exp.tola_scratch_ptr();
  const encoder = new TextEncoder();

  return {
    fineMg(weightMg, finenessPpt) {
      return Number(exp.tola_fine_mg(BigInt(weightMg), finenessPpt));
    },
    allowedWastageMg(issuedMg, normBps) {
      return Number(exp.tola_allowed_wastage_mg(BigInt(issuedMg), normBps));
    },
    netGoldMg(grossMg, stoneMg = 0, lacMg = 0, doriMg = 0, caratCtX100 = 0) {
      return Number(
        exp.tola_net_gold_mg(
          BigInt(grossMg),
          BigInt(stoneMg),
          BigInt(lacMg),
          BigInt(doriMg),
          BigInt(caratCtX100),
        ),
      );
    },
    parseScaleFrameMg(asciiFrame) {
      const encoded = encoder.encode(asciiFrame);
      if (encoded.length === 0 || encoded.length > 512) return null;
      const view = new Uint8Array(memory.buffer, scratchBase, encoded.length);
      view.set(encoded);
      const res = exp.tola_parse_scale_frame_mg(scratchBase, encoded.length);
      return res === -9223372036854775808n ? null : Number(res);
    },
    sha256Hex(utf8OrBytes) {
      const bytes = typeof utf8OrBytes === "string" ? encoder.encode(utf8OrBytes) : utf8OrBytes;
      const inPtr = scratchBase;
      const outPtr = scratchBase + bytes.length + 16;
      new Uint8Array(memory.buffer, inPtr, bytes.length).set(bytes);
      const rc = exp.tola_sha256(inPtr, bytes.length, outPtr);
      if (rc !== 0) throw new Error("WASM SHA-256 bounds error");
      return bytesToHex(new Uint8Array(memory.buffer, outPtr, 32));
    },
    computeChainHashHex(prevHashHex, seq, bodyHashHex) {
      const prev = hexToBytes(prevHashHex);
      const bh = hexToBytes(bodyHashHex);
      const prevPtr = scratchBase;
      const bhPtr = scratchBase + 32;
      const outPtr = scratchBase + 64;
      new Uint8Array(memory.buffer, prevPtr, 32).set(prev);
      new Uint8Array(memory.buffer, bhPtr, 32).set(bh);
      const rc = exp.tola_compute_chain_hash(prevPtr, BigInt(seq), bhPtr, outPtr);
      if (rc !== 0) throw new Error("WASM chain hash error");
      return bytesToHex(new Uint8Array(memory.buffer, outPtr, 32));
    },
    verifyEventEd25519Strict(pairId, bodyHashHex, readbackHashHex, pubkeyHex, sigHex) {
      const pairBytes = encoder.encode(pairId);
      const bh = hexToBytes(bodyHashHex);
      const rb = hexToBytes(readbackHashHex);
      const pk = hexToBytes(pubkeyHex);
      const sig = hexToBytes(sigHex);

      let offset = scratchBase;
      const pairPtr = offset;
      new Uint8Array(memory.buffer, pairPtr, pairBytes.length).set(pairBytes);
      offset += pairBytes.length;

      const bhPtr = offset;
      new Uint8Array(memory.buffer, bhPtr, 32).set(bh);
      offset += 32;

      const rbPtr = offset;
      new Uint8Array(memory.buffer, rbPtr, 32).set(rb);
      offset += 32;

      const pkPtr = offset;
      new Uint8Array(memory.buffer, pkPtr, 32).set(pk);
      offset += 32;

      const sigPtr = offset;
      new Uint8Array(memory.buffer, sigPtr, 64).set(sig);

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
}
