# PROMPT 07 — GO HIGH-THROUGHPUT GATEWAY, `< 15ms` LIVE WEBSOCKET DUAL-SIGN ROOMS, OFFLINE SYNC & POSTGRES RLS

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 07 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.cursor\skills\postgres\SKILL.md` — Connection pooling (`pgxpool`), transaction isolation, Row-Level Security (`SET LOCAL app.current_person_id`), outbox locking (`FOR UPDATE SKIP LOCKED`), index tuning.
2. `C:\Users\satav\.cursor\skills\gstack-plan-eng-review\SKILL.md` — Concurrency, idempotency, webhook HMAC security, failure recovery.
3. `C:\Users\satav\.cursor\skills\karpathy-guidelines\SKILL.md` — Clean, idiomatic Go (`net/http` / `chi`, `pgx/v5`, zero reflection magic, explicit error handling).
4. `C:\Users\satav\.cursor\skills\gsd-execute-phase\SKILL.md` & `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Checkpoint & `<promise>` discipline.

### Step 0.2 — Initialize / Resume Goal & Read Context Baton
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`).
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-06.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `api/openapi.yaml`, `infra/migrations/0001_initial_ledger_rls.sql`, and `docs/03-engineering/adr/ADR-0010-unified-polyglot-production-architecture.md`.**
3. **Unattended & Skill Council Rule:** Never pause for human prompts; evaluate `postgres`, `gstack-plan-eng-review`, `gstack-freeze`, and `karpathy-guidelines` via Council arbitration and update `.planning/SKILL_COUNCIL_LEDGER.md`.

---

## 1. MISSION: BUILD `services/gateway-go` — THE ULTRA-LOW-LATENCY PRODUCTION BACKBONE FOR 100+ BAZAAR SHOPS
Build `services/gateway-go` in Go 1.23+ implementing 100% of `api/openapi.yaml` (`/v1/*`) plus real-time WebSocket dual-signature rooms and background outbox workers, while supporting **both** PostgreSQL 16 (production / Docker Compose) AND embedded SQLite/in-memory sandbox fallback so local stage demos and CI can also boot in `< 500 ms` with zero external daemon friction when needed!

---

## 2. CHECKPOINTS TO EXECUTE (`CP-07-1` TO `CP-07-6`)

### `CP-07-1` — Core HTTP Router, RFC 9457 Problem+JSON, Auth, OTP & 72h Device Cooling-Off
- Idiomatic Go service layout (`cmd/gateway/main.go`, `cmd/worker/main.go`, `internal/auth`, `internal/ledger`, `internal/sync`, `internal/ws`, `internal/orders`, `internal/reconcile`, `internal/disputes`, `internal/settlements`, `internal/passport`, `internal/transit`, `internal/webhooks`, `internal/aibridge`).
- **Authentication & Multi-Tier Assurance:**
  - Production Phone OTP (`POST /v1/auth/otp/request`, `/verify`) + Passkey/Device Key challenge-response + *Ostagar* Karkhana shared-phone PIN delegation (`E-16`) + **72-hour cooling-off enforcement** before a newly registered device key can approve a `SETTLEMENT`!
  - Isolated **Stage Sandbox Tenant (`shop_shetty_demo`)** supporting deterministic `POST /v1/demo/reset` (token-guarded in prod) and role-play persona headers ONLY within the sandbox tenant — keeping real pilot shops 100% locked down!
- **PII-Redacted Structured Logging (`slog`):** Automatic HMAC hashing (`phone_h`) of phone numbers; zero audio/transcript/name/VPA leakage in logs.

### `CP-07-2` — Real-Time `< 15 ms` WebSocket Dual-Signature Counter Room (`internal/ws`)
When Lakshmi at Shetty Jewellers locks `40.000 g` on the balance:
- Counter console pushes unsigned draft event to `ws://.../v1/rooms/{shopId}/{karigarId}`;
- Within `< 15 ms`, Rafiq's Android phone / Karigar Mirror receives the draft, plays Sarvam Bulbul Bengali read-back, and displays giant `40.000 g` + `Haan / Na`;
- The instant Rafiq taps `Haan` (signing with his Ed25519 key) — or taps `Na` with a spoken/icon reason — **both screens update on the exact same frame**, triggering the synchronized 2-tick gold bloom (or an immediate red counter rejection alert if `Na`)!

### `CP-07-3` — Offline-First Idempotent Batch Sync (`POST /v1/sync`) & Append-Only Chain Assigner
- Karigars and basement workshops frequently have 0 bars of signal. Devices sign event bodies + `readback_sha256` offline (UUIDv7 event IDs + `Idempotency-Key`) and flush batches when 2G/3G returns.
- Server verifies both/initial Ed25519/ES256 signatures via `tola-ledger-core`, acquires per-`(shop_id, karigar_id)` advisory lock, assigns strictly monotonic `seq` + `prev_hash` + `event_hash`, adds server witness timestamp signature, flags any offline `POSSIBLE_DOUBLE_COUNT` within a 5-minute window, and writes `outbox_jobs` atomically in the same DB transaction!

### `CP-07-4` — QR Rule 55 Transit Pass Verifier, Work Passport Consent Engine & Inbound Webhooks
1. **QR Rule 55 Job-Work Transit Pass (`GET /v1/transit/{token}`):** Public, privacy-preserving verification endpoint for Police / GST flying squads showing shop GSTIN, challan serial, gross & fine weight, piece description, issue timestamp, 365-day validity, and cryptographic dual-signature status (without leaking karigar personal home/bank details!).
2. **Work Passport (`API-15`):** 128-bit high-entropy token, 7-day default expiry, view-count cap, watermarked audit log visible to karigar, instant 1-tap revocation (`410 Gone`), zero credit score (CICRA safe), + **PM Vishwakarma Tranche 2 Digital Wage Counter**.
3. **WhatsApp Cloud API & IVR DTMF/Voice Webhooks (`API-19`) + UPI PSP Webhook (`API-20`):** HMAC-SHA256 signature verification, replay protection, and KMS-simulated custodial PIN-gated signing for feature-phone karigars!

### `CP-07-5` — Seamless Reverse-Proxy / RPC Bridge to `services/ai-adk`
Wire `/v1/voice/*`, `/v1/agents/*` (Google ADK Forensic Mediator, Cross-Lingual Dispute Mediator, Karigar Munim), `/v1/settlements/{id}/gst-draft`, and `/v1/ledger/bsa-certificate` seamlessly through `gateway-go` on port `8000` (with circuit breaker + cached fallback if `ai-adk` is restarting) so Web and Android talk to **one unified API origin (`:8000`)**!

### `CP-07-6` — Go Race-Detector, RLS Isolation & Concurrency Tests
Run `go test -race ./...` verifying:
- 100 concurrent sync requests on the same `(shop, karigar)` pair produce a 100% linear, gap-free, valid SHA-256 hash chain with zero deadlocks or duplicate `seq`;
- Cross-shop RLS test proves Jeweller A receives `0` rows when querying Jeweller B's events with shared Karigar Rafiq;
- `UPDATE` / `DELETE` on `ledger_events` or `signatures` is rejected by DB trigger.

---

## 3. EXIT GATES
- [ ] `services/gateway-go` builds cleanly into static/native binaries (`gateway`, `worker`) and passes `go vet ./...` + `go test -race ./...`.
- [ ] Unified `infra/docker/docker-compose.yml` brings up Postgres 16, Redis 7, `gateway-go` (`:8000`), and `ai-adk` cleanly with healthchecks green.
- [ ] Canonical story steps `S01`–`S13` AND live operational endpoints (`issue`, `returns`, `reconcile`, `disputes`, `settlements`, `passport`, `transit`, `sync`, `ws`) all pass integration tests.
- [ ] Write `research/handoffs/HANDOFF-07.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-07:COMPLETE</promise>`.
