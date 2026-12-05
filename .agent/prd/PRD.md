# Tola — Post-Audit Engineering Hardening & UI Upgrade PRD

> **Scope:** Hardening and high-impact UI/UX upgrades across the unified polyglot monorepo (`crates/tola-ledger-core`, `services/gateway-go`, `services/ai-adk`, `apps/web`) derived from the Wave 1 Backend & Frontend Audits.
> **Invariant:** Preserve canonical Order #14 demo story figures (`40.000 g` issued, `38.120 g` piece, `0.500 g` scrap, `0.380 g` variance, `0.130 g` rework, `0.250 g` / `0.229 g` fine net variance, `₹5,040.00` payout) and keep all existing test suites green.

---

## Objectives & Task Breakdown

### Task 1 — Rust `ledger-core` Math & Over-Purity Conservation
- **Problem:** `reconcile_order` in `crates/tola-ledger-core/src/reconcile.rs` checks `assayed_ppt < inp.declared_ppt` (`tunch_mismatch`), causing over-purity returns (`assayed_ppt > declared_ppt`) under `PercentOfGross` / `SetharamInKind` to drop extra returned fine gold by using `fine_mg(net_variance_gross, declared_ppt)`. Additionally, `fine_mg` (`crates/tola-ledger-core/src/math.rs`) uses `div_euclid(1_000)` which rounds asymmetrically toward $-\infty$ for negative `net_variance_gross` (under-norm return), and `reconcile_order` does not reject negative `adjustments_mg`.
- **Target:** Enforce exact fine-gold conservation when `assayed_ppt != inp.declared_ppt`, introduce symmetric signed fine-mg rounding for negative variances, reject `adjustments_mg < 0` with `MathError::NegativeWeight`, and cover with unit + `proptest` invariants.

### Task 2 — Go Gateway Auth, RLS, Idempotency & WebSocket Signature Hardening
- **Problem:** In `services/gateway-go`:
  1. `callerFromRequest` (`internal/server/server.go`) trusts raw `Authorization: Bearer <id>` and `X-Tola-Persona` unconditionally without token verification or shop restriction.
  2. `SyncBatch` (`internal/store/store.go`) keys `idemResponses` solely by `idempotencyKey` (before `CanAccessPair`), risking cross-tenant batch leaks; does not bind `JewellerPubHex`/`KarigarPubHex` to registered `DeviceKey`s; and skips the 72h `ErrDeviceCoolingOff` check when `SignerKeyID` is omitted.
  3. `ServePairRoom` (`internal/ws/rooms.go`) accepts unauthenticated WebSocket upgrades and promotes `KARIGAR_SIGNED` frames to `TWO_TICK_SEALED` without verifying `SignatureHex`.
- **Target:** Issue/verify HMAC-signed bearer tokens (restricting `X-Tola-Persona` strictly to `shop-shetty` sandbox), scope `idemResponses` by `(callerPersonID, idempotencyKey)`, bind pubkeys and enforce 72h cooling-off by pubkey/key ID, authenticate WS room upgrades against `CanAccessPair`, and verify Ed25519 signatures before broadcasting `TWO_TICK_SEALED`.

### Task 3 — Python ADK/API Reconciliation, Deferred Event Mutation, Guardrails & Compliance
- **Problem:** In `services/ai-adk`:
  1. `routers/reconciliation.py` checks `REC-2026-W42` instead of seeded `RUN-2026-W42`, bypassing dynamic multi-order reconciliation, and `_serialize_run` hardcodes `p-rafiq` / `380`.
  2. `routers/events.py` forces `sign_jeweller=... or True`, skips `verify_sig` on supplied `jeweller_sig`/`karigar_sig`, and mutates `Order` return fields/status (`RETURNED`) before karigar co-sign without rollback on `decision="reject"`.
  3. `ai/adk_agents.py` builds `allowed_lexicon` from deterministic `recommended` and hardcoded `14` instead of validated `candidate_prop`, creating text/number contradictions on fallback, lacks `0 <= allowance_mg <= variance_mg` bounds in `simulate_rework_adjustment`/`propose_mediation_option`, and hardcodes `380`/`45` in baseline/dust tools; `ai/guardrails.py` omits zero-width `Cf` character stripping before tone/injection checks.
  4. `pdf/transit_pass.py` calls `derive_server_keypair()` without `settings.tola_server_signing_key`; `routers/passport.py` ignores `share.expires_at` and never increments `share.views`; `routers/settlements.py` omits `SETTLED` order transition on dual approval (risking double-pay), ignores `in_kind_gold_mg` / YTD in `tds_194c_paise`, and uses `closed_orders[0].fineness`.
- **Target:** Fix all four subsystems with full unit/integration tests while keeping Story S01–S13 deterministic.

### Task 4 — Web Bug Fixes: Offline Outbox Sync, Scale Source / Error Handling & Signed QR Transit Pass
- **Problem:** In `apps/web`:
  1. `KarigarMirror.tsx` + `lib/offlineOutbox.ts` create unsigned offline drafts and `syncOutboxNow` flips `synced: true` locally without calling any backend API.
  2. `CounterOps.tsx` (`LiveIssueCounter` / `LiveReturnCounter`) logs `source` inconsistently with `ScalePanel` (`useSimulatedScale` vs WebSerial), ignores `res.ok` / errors in `submitIssue` and `submitReturn`, and offers non-`PercentOfGross` modes in UI without backend support.
  3. `/transit/[token]` (`transit/[token]/page.tsx`) falls back silently on `TP-SHETTY-ORD14-DEMO` 404s (hiding `pdfHref`), and `TransitQrCard.tsx` encodes unsigned `TOLA-R55|...` instead of signed JCS + `server_sig_hex`.
- **Target:** Sign & flush offline outbox drafts against `/v1/events` (only marking `synced: true` on HTTP 2xx with inline error feedback), align scale source + validate `res.ok` + restrict/sync `WastageMode` cleanly, and resolve seeded Order #14 transit pass token dynamically with signed QR payload and Ed25519 verification badge.

### Task 5 — UI Upgrade: Live Google ADK Forensic Trace & HITL Inspector + Integer-mg Mass-Balance Waterfall & Rework Scrubber
- **Design System:** Obsidian & NeoPOP (`DESIGN.md`, `0px` NeoButtons, `DM Mono` `tabular-nums`, `--tola-gold-ink`, `--paccha-text`).
- **Target:**
  1. Upgrade `WeekScene.tsx` and `CounterOps.tsx` (`LiveReconcileCounter`) with an expandable **Google ADK Forensic Trace & HITL Inspector** drawer showing `LoopAgent` tool-call timeline (`get_order_ledger_trace` → `get_karigar_baseline` → `check_nyara_dust_pool` → `simulate_rework_adjustment` → `propose_mediation_option`), guardrail pass pills (`Zero-Unsanctioned-Digit`, `6-Lang Neutrality`), monthly AI cost gauge (`/v1/agents/cost-telemetry`), and NeoPOP **Approve / Reject HITL Proposal** controls wired to `POST /v1/agents/dispute-mediate/{trace_id}/confirm`.
  2. Add a proportional **Integer-mg Mass-Balance Waterfall** (`Net Piece` + `Katran` + `Nyara Dust` + `Agreed Norm` + `Rework` vs `Issued Gross`) and tactile **Rework Scrubber** (`0 mg .. variance_mg`) backed by Rust WASM `fineMg()` in `WeekScene.tsx`, `SettleScene.tsx`, and `CounterOps.tsx`.

### Task 6 — UI Upgrade & A11y: Unified Rust WASM Chain Inspector & 1-mg Tamper Simulator + Mobile/Touch Accessibility Polish
- **Target:**
  1. Unify `LedgerPage` (`ExplorePages.tsx`) and `LedgerScene` (`ProofScenes.tsx`) so all karigars (`p-rafiq`, `p-manju`, `p-subrata`) share full chain history, RFC 8785 JCS digest accordions, real browser-side Rust WASM `computeChainHashHex` + Ed25519 verification with actual latency, cleared state on karigar switch (no blocking on `/v1/demo/state`), and per-row `"Tamper ±1 mg (sandbox)"` toggles demonstrating deterministic downstream cascade breakage (`--danger`). Pair with a `"Verify QR Ed25519"` check in `TransitQrCard.tsx`.
  2. Fix interactive & responsive/a11y gaps: `KarigarPhone.tsx` `"listen"` fallback/disabled clarity + `KarigarMirror.tsx` `tts_verbalized` playback, `StoryRail.tsx` `44px` minimum touch target on step buttons, `Stage.tsx` mobile navigation fallback for `< 640px` / `< 1024px`, and `SiteNav.tsx` mobile drawer focus trap + Escape/scroll-lock.
