# Tola — Ralph Loop Summary (`SUMMARY.md`)

Tola (*Two signatures on every gram*) is a polyglot gold job-work ledger (`crates/tola-ledger-core` Rust → WASM/JNI, `services/gateway-go` Go WebSockets & Sync, `services/ai-adk` Python Google ADK + FastAPI + Rule 55/BSA Sec 63 PDFs, `apps/web` Next.js 16 + HeroUI v3 + Tailwind v4 Obsidian/NeoPOP).

This Ralph cycle resolves all Wave 1 Backend & Frontend Audit findings in **6 sequential tasks**:
1. **Task 1 (`crates/tola-ledger-core`)**: Fix over-purity (`assayed_ppt > declared_ppt`) fine-gold conservation, symmetric negative `fine_mg` rounding, and negative `adjustments_mg` rejection.
2. **Task 2 (`services/gateway-go`)**: Harden bearer/persona auth, scope `idemResponses` by caller, bind device pubkeys & cooling-off checks, and verify Ed25519 + RLS on WebSocket room sealing.
3. **Task 3 (`services/ai-adk`)**: Fix `RUN-2026-W42` reconciliation fast-path, defer `Order` mutation until dual-sign + verify signatures, align ADK `allowed_lexicon`/bounds/zero-width guardrails, and fix transit key/passport expiry/settlement `SETTLED` + TDS compliance.
4. **Task 4 (`apps/web`)**: Wire signed offline outbox sync to `/v1/events`, align scale source & HTTP error handling in `CounterOps`, and resolve live/signed Rule 55 QR transit passes.
5. **Task 5 (`apps/web` UI)**: Build Live Google ADK Forensic Trace & HITL Inspector + WASM-backed Integer-mg Mass-Balance Waterfall & Rework Scrubber.
6. **Task 6 (`apps/web` UI & A11y)**: Build Unified Rust WASM Chain Inspector & 1-mg Tamper Simulator (`/ledger` + `TransitQrCard`) and fix mobile/touch/drawer a11y gaps.
