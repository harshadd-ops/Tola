# ADR-0010: Unified Polyglot Production Architecture (Rust + Go + Python ADK + Kotlin + Next.js)

- **Status:** Accepted (Supersedes dual-folder split in `ADR-0001` & single-runtime assumption in `ADR-0003`)
- **Date:** `2026-12-04`
- **Deciders:** War Room Systems Architecture Council (`Graydon Hoare / Bryan Cantrill / Rob Pike / Jake Wharton / Andrej Karpathy [Blue]` ↔ `Yann LeCun / Nassim Taleb / Boring-Tech Skeptic [Red]`) + 11-Seat Supreme Pantheon

---

## 1. Context & Problem
Entering Prompt 04, Tola suffered from a structural split: `implementation/demo/` held a working stage prototype mixed with single-node SQLite shortcuts, while `implementation/scalable/` was an empty skeleton. Furthermore, Dec 4 AMA guidance confirmed:
1. Over **160 teams** compete for ~50 slots locking **13 Dec 2026**, graded by MSME & Jeweltech SMEs explicitly rewarding **TRL-6 operational readiness**, **real market data**, and **zero unhandled physical/statutory edge cases**;
2. **Lyzr AI is 100% optional** (`0` point penalty), freeing Tola to run **Google ADK (`google-adk 2.15`) + Google GenAI SDK (`google-genai`) + Sarvam AI (`saaras:v4` / `bulbul:v4-flash`) + On-Device Android AICore/LiteRT** as its primary unrestricted agentic engine;
3. Prompt 01 (`[S372, S451, S456, S470]`) proved that maintaining separate TypeScript, Python, Go, and Kotlin re-implementations of integer gold math, Unicode `NFC` + RFC 8785 JCS canonicalization, and Ed25519 signature verification invites fatal split-brain chain forks (`{ zip215: true }` vs strict RFC 8032, `76.6%` Devanagari non-NFC mismatch).

---

## 2. Blue vs. Red Debate: Why Polyglot Instead of Single-Language?

- **Red Team Challenge (`Karpathy Simplicity` / `Boring-Tech Skeptic`):** *"Adding Rust and Go alongside Python, TypeScript, and Kotlin looks like resume-driven complexity unless each runtime eliminates an entire class of production bugs."*
- **Blue Team Proof (Accepted):** Every boundary in Tola's 5-component monorepo *reduces* duplicate logic rather than multiplying it:
  1. **`crates/tola-ledger-core` (Rust 2021, `#![deny(clippy::float_arithmetic)]`) — Write Math & Crypto ONCE, Compile Everywhere:**
     - Instead of maintaining 4 fragile copies of *tunch*/*ghaat*/GST/JCS/Ed25519/scale-frame code in JS, Python, Go, and Kotlin, **Rust owns 100% of domain math, `ZPLP-1` scale parsing, Unicode `NFC` + RFC 8785 JCS, `SHA-256` chaining, and `TOLA-ED25519-STRICT` verification**, compiling to:
       - **WebAssembly** (`packages/ledger-wasm`) for browser/offline PWA & Lender Work Passport verification;
       - **Direct Android JNI (`jni` crate, `0 KB` JNA overhead vs `+405 KB` UniFFI `[S470]`)** for `< 8 MB` Kotlin Android;
       - **PyO3 / Native CLI & FFI** for Python `services/ai-adk` deterministic `FunctionTool`s and Go verification.
  2. **`services/gateway-go` (Go 1.24+, `pgx/v5`, `coder/websocket`, `chi/v5`) — `< 15 ms` Dual-Sign Rooms & Postgres 16 RLS:**
     - Live counter ↔ karigar phone co-signing requires thousands of concurrent stateful WebSocket rooms (`ws://.../v1/rooms/{pairId}`), idempotent offline outbox batch ingestion (`POST /v1/sync`), transactional Postgres 16 `set_config('app.current_person_id', ..., true)` RLS enforcement, and `< 25 MB` Cloud Run cold-start footprint in `asia-south1`.
  3. **`services/ai-adk` (Python 3.12+, `google-adk`, `google-genai`, `sarvamai`, `reportlab`) — Sovereign Agentic & Statutory Engine:**
     - Official home of `google-adk` `LoopAgent`/`LlmAgent` (`tool_context.request_confirmation()` HITL + `after_model_callback` Zero-Unsanctioned-Digit guard), `sarvamai` speech, optional `lyzr-adk` plugin, and ReportLab QR Rule 55 Safe-Transit Pass + BSA 2023 Sec 63 PDFs.
  4. **`apps/web` (Next.js 16 + React 19 + HeroUI v3 + Tailwind v4 + Rust WASM + Three.js + GSAP):**
     - Serves `/` Landing Showcase, `/stage` 3-minute deterministic Story Sandbox (`Order #14` preserved 100% intact!), `/jeweller/*` `< 10 s` Counter Console, `/karigar/*` Offline-First PWA, and `/passport/*` & `/ledger` WASM Verifiers.
  5. **`apps/android` (Native Kotlin + Jetpack Compose, `< 8 MB` R8 APK):**
     - Serves `₹6,999` 2GB-RAM migrant karigar & *karkhana* phones with native `UsbManager` OTG serial, BLE NUS, `CameraX 1.7.0` + `LiteRT 2.3.0` (`CompiledModel`) 7-segment OCR, `StrongBox`/`TEE` Keystore + `64dp` grease-proof PIN, `Glance` home-screen widget, and offline `ML Kit GenAI` / `LiteRT` Munim.

---

## 3. Consequences
- **Zero Drift:** One `crates/tola-ledger-core` crate backed by `proptest` fuzzing and `tests/vectors/canonical-vectors.json` guarantees bit-for-bit hash and milligram identity across every device and cloud service.
- **Zero Clutter:** Obsolete `implementation/demo` and `implementation/scalable` wrapper trees are consolidated into a clean root monorepo (`crates/`, `services/`, `apps/`, `packages/`, `hardware/`, `infra/`, `api/`, `docs/`, `seed/`, `tests/`).
