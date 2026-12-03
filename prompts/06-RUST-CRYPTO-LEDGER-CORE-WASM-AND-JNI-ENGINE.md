# PROMPT 06 — RUST CRYPTOGRAPHIC & INTEGER-MILLIGRAM LEDGER CORE (`crates/tola-ledger-core` + WASM + JNI + PYO3)

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 06 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.cursor\skills\karpathy-guidelines\SKILL.md` — Pure, minimal, surgical, mathematically exact Rust code with verifiable property invariants.
2. `C:\Users\satav\.cursor\skills\android-jni-security\SKILL.md` — Memory-safe JNI / UniFFI boundary rules, panic catching across FFI (`catch_unwind`), bounds validation, zero UB.
3. `C:\Users\satav\.cursor\skills\gsd-execute-phase\SKILL.md` — Wave-based build & verification discipline.
4. `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Atomic checkpoint commits & `<promise>` discipline.

### Step 0.2 — Initialize / Resume Goal & Read Context Baton
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`).
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-05.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `docs/00-overview/VALIDATED_100_PILOT_SPEC.md`, `docs/03-engineering/HARDWARE.md`, and `docs/03-engineering/adr/ADR-0010-unified-polyglot-production-architecture.md`.**
3. **Unattended & Skill Council Rule:** Never pause for human prompts; apply `gstack-freeze` / `gstack-unfreeze`, `android-jni-security`, and `karpathy-guidelines` via Council arbitration and update `.planning/SKILL_COUNCIL_LEDGER.md`.

---

## 1. MISSION: ONE INCORRUPTIBLE RUST ENGINE RUNNING EVERYWHERE (SERVER, BROWSER WASM, ANDROID JNI, PYTHON AI)
Implement `crates/tola-ledger-core` in Rust (`edition = "2021"`, `#![forbid(unsafe_code)]` in core math/crypto crate, `#![deny(clippy::float_arithmetic, clippy::cast_possible_truncation, clippy::arithmetic_side_effects)]` using checked `i64`/`i128` arithmetic!) so that **every single milligram, fineness point, wastage basis point, tax rupee, scale serial byte, RFC 8785 canonical JSON payload, SHA-256 event hash, Merkle tree root, and Ed25519/ES256 signature verification is 100% identical across Go, Python, WebAssembly, and Kotlin Android!**

---

## 2. CHECKPOINTS TO EXECUTE (`CP-06-1` TO `CP-06-6`)

### `CP-06-1` — Core Integer Shop-Floor & Statutory Accounting (`src/math.rs`, `src/reconcile.rs`, `src/settle.rs`)
Implement checked integer `i64`/`i128` functions with zero floats:
1. **Units & Fine Gold:**
   - `weight_mg: i64`, `fineness_ppt: i32` (`1..=1000`, e.g., `999`, `995`, `916`, `750`, `585`), `norm_bps: i32` (`0..=10000`), `paise: i64`.
   - Exact deterministic rounding matching canonical Tola spec (`PROJECT_BRIEF.md` & `VALIDATED_100_PILOT_SPEC.md`), preserving canonical Order #14 test vectors (`40,000 mg` issued @ `916` ‰, `250 bps` = `1,000 mg` allowed wastage, `38,120 mg` piece + `500 mg` scrap = `1,380 mg` loss → `+380 mg` variance flag; `130 mg` adjustment → `250 mg` gross / `229 mg` fine; `₹4,800` + `₹240` GST = `₹5,040`) while supporting full *fine-hisab* & multi-stage chains!
2. **Real Shop-Floor Deductions & Assays:**
   - `net_gold_from_gross_mg(gross_mg, stone_mg, lac_mg, dori_mg, carat_stones_ct_x100)` (with `1.00 ct = 200 mg` exact integer conversion);
   - *Tunch* (purity assay) variance: `issued_fine_mg` vs `returned_fine_mg + scrap_fine_mg + dust_fine_mg`, flagging solder/alloy *tunch* dilution (`TUNCH_MISMATCH`) separately from weight loss (`OVER_NORM`);
   - *Nyara / Bhuka* workshop dust recovery pool allocation across active orders/shops;
   - Multi-stage karigar handoff conservation: `Stage[k].closing_mg == Stage[k+1].opening_mg`;
   - Robust anomaly scoring (`modified_z_score_x100` using integer median & Median Absolute Deviation over historical orders).
3. **Statutory Tax & Settlement Engine:**
   - *Kharchi* cash advance netting against *mazdoori* labour paise;
   - Dynamic GST: `5%` SAC `9988` (`gst_paise`) when `karigar_gst_registered == true`, `0` GST with unregistered job-work voucher flag when `false` (CGST Sec 9(4));
   - Income Tax **Sec 194C TDS** (`100 bps` = 1% Individual/HUF, `200 bps` = 2% Firm/Company when single settlement `> 30_00_000 paise` [₹30k] or YTD `> 1_00_00_000 paise` [₹1L], including gross-up when wastage/gold is retained in kind);
   - **MSMED Act Sec 43B(h)** 15-day / 45-day payment deadline calculator & overdue flag;
   - NPCI UPI limit router (`≤ ₹1L` standard P2P intent vs `≤ ₹5L` verified B2B/Jewellery MCC collect flow vs NEFT/RTGS split).

### `CP-06-2` — RFC 8785 Canonical JSON, SHA-256 Chain, Merkle Checkpoints & Dual Ed25519/ES256 (`src/crypto.rs`, `src/chain.rs`)
- Deterministic **RFC 8785 JSON Canonicalization Scheme (JCS)** serializer.
- Domain-separated signing preimage: `"TOLA-EVENT-V1\0" || canonical_event_body_with_readback_sha256`.
- Append-only per-(shop, karigar) hash chain (`seq`, `prev_hash`, `event_hash`) + **Merkle Tree Daily Checkpoint** (`E-17`) with compact inclusion proofs (`verify_merkle_inclusion`) so a ₹6k karigar phone can cryptographically prove an event belongs to a checkpointed ledger in `< 1 ms` without downloading 5 years of history!
- `ed25519-dalek` strict verification (rejecting small-order / malleable signatures) + `p256` WebAuthn/Android StrongBox ES256 signature verification!

### `CP-06-3` — Multi-Make Hardware Scale Frame Parser (`src/scale_parser.rs`)
Compile all Prompt 03 scale parsers directly into Rust (`Essae`, `Mettler MT-SICS`, `Sartorius`, `Citizen/Contech`, `TolaBenchRig`) + the **Zero-Pan Check (`0.000 g ± 1 mg`)** state machine so both the Web Serial browser client (via WASM) and the Kotlin Android USB/BLE client (via JNI) parse raw serial bytes through the exact same battle-tested Rust state machine!

### `CP-06-4` — Cross-Platform Bindings (WASM + Kotlin/JNI + Python/Go)
1. **WebAssembly (`packages/ledger-wasm`):** Build via `wasm-pack` / `cargo build --target wasm32-unknown-unknown` + TypeScript definitions, verifying gzipped WASM binary is **≤ 65 KB**!
2. **Android Kotlin (`crates/tola-ledger-jni` / UniFFI):** Safe JNI/UniFFI bindings with `std::panic::catch_unwind` at every exported symbol (`android-jni-security` compliant) generating clean Kotlin wrappers for `apps/android`.
3. **Python (`crates/tola-ledger-py` via PyO3/maturin) & Go C-ABI/CLI verifier (`tola-verify-cli`):** Fast bindings so `services/ai-adk` and `services/gateway-go` execute the exact same Rust core!

### `CP-06-5` — `proptest` Property-Based Fuzzing & Golden Cross-Language Vectors (`tests/vectors/chain_v2.json`)
- Run **10,000+ `proptest` cases** asserting:
  1. **Conservation of Fine Gold Mass:** No matter what combination of *stone*, *lac*, *tunch*, *scrap*, *dust*, and *adjustments* occurs, `issued_fine_mg - accounted_fine_mg == net_variance_fine_mg` with zero lost milligrams;
  2. **1-Bit Tamper Detection:** Flipping any bit in any event body, signature, `prev_hash`, `readback_sha256`, or Merkle proof fails verification 100% of the time;
  3. **Scale Parser Fuzzing:** Arbitrary malformed/hostile ASCII byte streams never panic (`0` panics across 50,000 random inputs) and never accept `ct`/`oz`/`US` frames as valid gram readings.
- Export `tests/vectors/chain_v2.json` (including Order #14 canonical vectors) and assert Rust, WASM (Node/Vitest), Python, and Go all produce byte-for-byte identical hashes!

---

## 3. EXIT GATES
- [ ] `cargo test --workspace` and `cargo clippy --workspace -- -D warnings` pass with 0 warnings and 10,000+ property test runs green.
- [ ] `packages/ledger-wasm` built, `< 65 KB` gzipped, and verified via Vitest against `chain_v2.json`.
- [ ] Kotlin JNI/UniFFI bindings and Python/Go bindings built and verified against `chain_v2.json`.
- [ ] Write `research/handoffs/HANDOFF-06.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-06:COMPLETE</promise>`.
