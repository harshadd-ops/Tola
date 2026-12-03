# PROMPT 04 — POLYGLOT PRODUCTION ARCHITECTURE (RUST + GO + PYTHON ADK + KOTLIN + NEXT.JS) & REPO PURGE

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 04 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.claude\skills\war-room-council\SKILL.md` — Blue vs. Red Systems Architecture Council (argue every language/runtime choice with hard benchmarks, never hype).
2. `C:\Users\satav\.cursor\skills\gstack-plan-eng-review\SKILL.md` — Lock module boundaries, FFI/IPC contracts, data flows, failure modes, and migration plan.
3. `C:\Users\satav\.cursor\skills\gstack-careful\SKILL.md` — Safe repository restructuring; preserve git history, salvage every valuable test/vector/audio cache before deleting demo clutter.
4. `C:\Users\satav\.cursor\skills\postgres\SKILL.md` — PostgreSQL 16 append-only ledger schema, partitioning, indexing, triggers, and Row-Level Security (RLS).
5. `C:\Users\satav\.cursor\skills\karpathy-guidelines\SKILL.md` — Simplicity within high performance: every polyglot boundary must earn its keep.
6. `C:\Users\satav\.cursor\skills\gsd-new-milestone\SKILL.md` — Initialize `.planning/PROJECT.md` & `.planning/ROADMAP.md` for the unified production build.
7. `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Initialize clean `.agent/prd/PRD.md`, `.agent/prd/SUMMARY.md`, and `.agent/tasks.json` for the unified repo.

### Step 0.2 — Initialize / Resume Goal, Read Context Baton & Inspect Repo
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`).
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-03.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `docs/00-overview/VALIDATED_100_PILOT_SPEC.md`, `docs/03-engineering/ARCHITECTURE.md`, `api/openapi.yaml`, `implementation/demo/`, and `implementation/scalable/`.**
3. **Unattended & Skill Council Rule:** Never pause for human approval; let the Systems War Room Council + Supreme Pantheon arbitrate every stack choice and audit `gstack-autoplan`, `gstack-careful`, `gstack-upgrade`, `postgres`, `karpathy-guidelines`, and `gsd-new-milestone` in `.planning/SKILL_COUNCIL_LEDGER.md` based strictly on engineering merit.
4. Check installed local toolchains (`rustc --version`, `cargo --version`, `go version`, `python --version`, `node --version`, `java -version`); if `cargo` or `go` is missing on the machine, install via `winget` / `rustup` / official portable toolchain cleanly before proceeding!

---

## 1. MISSION: REPLACE THE DUAL DEMO/EMPTY-SKELETON SPLIT WITH ONE INDUSTRY-GRADE POLYGLOT MONOREPO
Right now the repository has a split personality:
- `implementation/demo/` has working SQLite + FastAPI + Next.js + seeded stage beats + recently bolted-on ADK/compliance routes, mixed with demo-only shortcuts (`X-Tola-Persona` header spoofing, no real auth, single-node SQLite, duplicate components).
- `implementation/scalable/` is an **empty skeleton** with zero working code!

We are going to **win the hackathon AND be ready for 100 real shop pilots** by unifying Tola into **one cohesive, benchmarked, zero-compromise polyglot monorepo** where **demo/sandbox mode is simply a deterministic, isolated tenant/sandbox seed inside the REAL production architecture** (so judges see the exact real system running live, while 100 shops get real OTP/Passkey auth, Postgres RLS, Go WebSockets, Rust crypto, Google ADK agents, and native Kotlin Android!).

---

## 2. CHECKPOINTS TO EXECUTE (`CP-04-1` TO `CP-04-5`)

### `CP-04-1` — Blue vs. Red Polyglot Architecture Debate & ADR Lock
Run a focused Systems War Room (`Jeff Dean / Bryan Cantrill / Graydon Hoare / Rob Pike / Jake Wharton [Blue]` vs. `Karpathy Simplicity / Kelsey Hightower / Boring-Tech Skeptic [Red]`):
- **Challenge every layer:** Why Rust + Go + Python + Kotlin + TypeScript instead of all-Python or all-Node?
- **Prove why each boundary is the *simplest* exact tool for its domain and eliminates entire bug classes:**
  1. **Rust (`crates/tola-ledger-core`) — Single Mathematical & Cryptographic Source of Truth:**
     - Zero floating-point types allowed by compiler lints (`#![deny(clippy::float_arithmetic)]`)!
     - Compiles ONCE into **WebAssembly** (Next.js browser + offline PWA verifier), **Android JNI/UniFFI** (Kotlin low-spec phone offline ledger & scale parser), **C-ABI / CGO or gRPC/WASM** (Go gateway), and **PyO3 wheel** (Python Google ADK deterministic `FunctionTool`s)!
     - Result: **0% chance of rounding/canonical-JSON/hash divergence** between a ₹6k Android phone, a Chrome counter laptop, the Go sync server, and the Python AI service!
  2. **Go 1.23+ (`services/gateway-go`) — Edge API, Real-Time Dual-Sign WebSocket Relay & Offline Sync Engine:**
     - Sub-millisecond goroutine fan-out for live counter ↔ karigar phone dual-signature rooms (`ws://.../v1/rooms/{pairId}`), idempotent batch offline sync (`POST /v1/sync` with UUIDv7), high-burst WhatsApp/IVR/UPI webhooks, PostgreSQL 16 (`pgx/v5` + RLS session vars), Redis 7 rate-limiting, `< 25 MB` container RAM, instant cold start on Cloud Run `asia-south1`.
  3. **Python 3.12 (`services/ai-adk`) — Google ADK (`google-adk`) + Google GenAI SDK (`google-genai`) + Sarvam Speech (`sarvamai`) + Statutory PDFs:**
     - Python owns the official `google-adk` `LoopAgent`/`LlmAgent` runtime, `sarvamai` SDK, `lyzr-adk` bridge, and ReportLab statutory PDF generation (Rule 55 Delivery Challan + QR Transit Pass + BSA 2023 Sec 63 Certificate), calling `tola_ledger_rs` (PyO3) for 100% deterministic math!
  4. **Kotlin + Jetpack Compose (`apps/android`) — Native Low-Spec Karigar & Shop Counter Mobile App:**
     - `< 8 MB` R8-minified APK, `< 90 MB` RAM footprint on ₹6,000 2GB-RAM phones, direct Android `UsbManager` OTG serial + BLE + CameraX/LiteRT 7-segment `.tflite` OCR + StrongBox Keystore signing + Room offline queue + LiteRT-LM / ML Kit GenAI on-device vernacular assistant!
  5. **Next.js 16.4 + React 19 + HeroUI v3 + Tailwind v4 + Three.js + GSAP (`apps/web`) — Jeweller Counter Console, Lender Work Passport Verifier, Public Chain Explorer & Interactive Stage Showcase:**
     - Zero-login `/stage` interactive sandbox tenant preserved for 3-minute stage judging + full authenticated `/console`, `/karigar`, `/lender`, `/verify` production routes!
- Write `docs/03-engineering/adr/ADR-0010-unified-polyglot-production-architecture.md`.

### `CP-04-2` — Salvage Inventory & Safe Purge of Redundant Demo/Skeleton Clutter
1. Audit every file in `implementation/demo/` and `implementation/scalable/`.
2. **Salvage & Promote:**
   - Canonical test vectors (`canonical-vectors.json`), Sarvam pre-baked audio (`seed/audio/`) and AI cache (`seed/ai-cache/`) for air-gapped stage resilience;
   - Validated shop-floor domain math formulas (*tunch*, *stone/lac*, *kharchi*, *nyara*, Sec 194C, unregistered vs registered Rule 55, BSA Sec 63) to port cleanly into `crates/tola-ledger-core` and `services/ai-adk`;
   - Proven Sarvam/Vakyam/Apple design tokens (`tokens.css`) and stage story beats (`S01`–`S13`).
3. **Purge & Consolidate into a Clean Root Workspace Layout:**
   ```text
   TECH4BHARAT_GAVS_TOLA/
   ├─ crates/
   │  └─ tola-ledger-core/     # Rust core + scale parsers + WASM + UniFFI + PyO3 bindings
   ├─ services/
   │  ├─ gateway-go/           # Go 1.23+ HTTP/WebSocket API, Auth, Sync, Outbox Worker, Postgres RLS
   │  └─ ai-adk/               # Python 3.12 Google ADK + Google GenAI + Sarvam + Lyzr + BSA/GST PDFs
   ├─ apps/
   │  ├─ web/                  # Next.js 16.4 + HeroUI v3 + Tailwind 4 + Rust WASM + Three.js + GSAP
   │  └─ android/              # Kotlin + Jetpack Compose + Rust JNI + CameraX/LiteRT + USB/BLE Scale
   ├─ packages/
   │  └─ ledger-wasm/          # Generated TypeScript + WebAssembly package from crates/tola-ledger-core
   ├─ hardware/
   │  ├─ bench-rig-esp32/      # ESP32-S3 + HX711/ADS1232 firmware
   │  └─ emulator/             # Multi-make balance & physical edge-case simulator
   ├─ infra/
   │  ├─ docker/               # Unified docker-compose.yml (Postgres 16, Redis 7, gateway-go, ai-adk, web)
   │  ├─ migrations/           # SQL migrations (append-only triggers, RLS policies, indexes)
   │  └─ terraform/            # GCP asia-south1 Cloud Run + Cloud SQL + KMS + Secret Manager
   ├─ api/openapi.yaml         # Single OpenAPI 3.1 contract
   ├─ research/                # Real-world scraped corpus & sources.jsonl
   ├─ docs/                    # Synchronized product, design, engineering & compliance docs
   └─ prompts/                 # This 14-prompt execution suite
   ```
   *(Remove obsolete duplicate empty skeletons under `implementation/scalable/` and legacy dead files once everything salvaged is migrated and verified via `git status`!)*

### `CP-04-3` — PostgreSQL 16 + SQLite Offline/Sandbox Schema & RLS Security Design
Write `infra/migrations/0001_initial_ledger_rls.sql`:
- Tables for `shops`, `persons`, `person_keys` (device StrongBox, passkey ES256, KMS custodial), `karigar_profiles`, `scale_devices` (`E-18` + zero-pan attestation), `wastage_norms` (`E-05` versioned & dual-signed), `orders` (supporting multi-stage sequential job-work chains + *fine* vs *gross* accounting), `scale_readings` (`E-08` + photo hash + OCR confidence + zero-pan proof), `voice_notes` (`E-09`), `ledger_events` (`E-06`), `signatures` (`E-07`), `reconciliation_runs`, `variance_flags` (`E-10`), `disputes` (`E-11`), `kharchi_advances` (`E-20`), `settlements` (`E-12`), `payment_intents` (`E-13`), `passport_shares` (`E-14`), `consent_records` (`E-15`), `delegations` (`E-16` *ostagar* karkhana scoping), `checkpoints` (`E-17` Merkle root), `ai_traces` (`E-19`), `transit_passes` (QR Rule 55 police/GST verifiable pass!), and `outbox_jobs`.
- Database-level `BEFORE UPDATE OR DELETE` trigger raising `immutable_ledger_violation` on `ledger_events`, `signatures`, and `checkpoints`.
- Strict PostgreSQL Row-Level Security (`ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`) proving Jeweller A can NEVER query Karigar Rafiq's events with Jeweller B, while Rafiq sees all 3 of his linked shops!

### `CP-04-4` — Update OpenAPI 3.1 (`api/openapi.yaml`) & Master Docs (`MAP.md`, `CLAUDE.md`, `ARCHITECTURE.md`)
Update `api/openapi.yaml`, `MAP.md`, `CLAUDE.md`, and `docs/03-engineering/ARCHITECTURE.md` to reflect the unified polyglot architecture, WebSocket live rooms, QR Rule 55 Transit Pass verification endpoint, and multi-stage order support.

### `CP-04-5` — Refresh `.planning/ROADMAP.md` & `.agent/tasks.json`
Populate `.planning/ROADMAP.md` and `.agent/tasks.json` mapping Prompts `05`–`14` into atomic, test-gated milestones.

---

## 3. EXIT GATES
- [ ] Rust (`cargo`), Go (`go`), Python (`uv`/`python`), Node (`npm`/`pnpm`), and JDK/Kotlin toolchains verified working on this machine.
- [ ] Unified monorepo directory structure created cleanly; zero salvaged assets lost; dead empty skeletons purged.
- [ ] `infra/migrations/0001_initial_ledger_rls.sql`, `ADR-0010`, `api/openapi.yaml`, `MAP.md`, and `CLAUDE.md` updated and internally consistent.
- [ ] Write `research/handoffs/HANDOFF-04.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-04:COMPLETE</promise>`.
