import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { instantiateTolaWasm } from "./index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wasmPath = path.join(__dirname, "tola_ledger_wasm.wasm");
const vectorsPath = path.join(__dirname, "..", "..", "tests", "vectors", "chain_v2.json");

const wasmBytes = fs.readFileSync(wasmPath);
const gzipped = zlib.gzipSync(wasmBytes, { level: 9 });
const gzipKb = gzipped.length / 1024;
console.log(`@tola/ledger-wasm size: raw=${wasmBytes.length}B, gzipped=${gzipped.length}B (${gzipKb.toFixed(2)} KB)`);
assert(gzipped.length <= 65 * 1024, `Gzipped WASM (${gzipKb.toFixed(2)} KB) exceeds 65 KB budget!`);

const engine = await instantiateTolaWasm(wasmBytes);
const vectors = JSON.parse(fs.readFileSync(vectorsPath, "utf8"));

assert.equal(engine.fineMg(40_000, 916), 36_640);
assert.equal(engine.fineMg(250, 916), 229);
assert.equal(engine.allowedWastageMg(40_000, 250), 1_000);
assert.equal(engine.parseScaleFrameMg("ST,GS,+  40.000 g\r\n"), 40_000);
assert.equal(engine.parseScaleFrameMg("S +   40.000 g\n\r"), 40_000);
assert.equal(engine.parseScaleFrameMg("ST,GS,+   2.000 ct\r\n"), null);

for (const ev of vectors.events) {
  const ch = engine.computeChainHashHex(ev.prev_hash_hex, ev.seq, ev.body_hash_hex);
  assert.equal(ch, ev.event_hash_hex, `WASM chain hash mismatch at seq ${ev.seq}`);
  assert.equal(
    engine.verifyEventEd25519Strict(
      ev.pair_id,
      ev.body_hash_hex,
      ev.readback_sha256_hex,
      ev.jeweller_pubkey_hex,
      ev.jeweller_sig_hex,
    ),
    true,
  );
  assert.equal(
    engine.verifyEventEd25519Strict(
      ev.pair_id,
      ev.body_hash_hex,
      ev.readback_sha256_hex,
      ev.karigar_pubkey_hex,
      ev.karigar_sig_hex,
    ),
    true,
  );
}

console.log("SUCCESS: WASM <-> Rust chain_v2.json bit-for-bit verification passed!");
