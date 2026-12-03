# TOLA CHAMPIONSHIP MASTER RUNBOOK & AUTONOMOUS EXECUTION INDEX

> **Project:** Tola (`G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`) — *Two signatures on every gram.*
> **Target:** Win **Tech4Bharat · GAVS Hackathon 2026 (PS 2.2 — Jeweltech, Agentic AI)** at Bangalore Palace AND ship an **industry-ready, 100-pilot production platform** (Rust + Go + Python Google ADK/GenAI + Kotlin Android + Next.js 16/HeroUI v3/Three.js/GSAP Web).
> **How You Run Any Prompt:** Simply tell the agent in chat:
> `goal: execute prompts/01-DEEP-INTERNET-SCRAPING-SOCIAL-AND-FIELD-INTELLIGENCE.md`
> *(Then `02`, `03`, ... up to `14` — or tell it to run a range sequentially. You never need to invoke `/skills` manually; every prompt auto-loads its exact `SKILL.md` files on Turn 1 and auto-resumes from `.planning/PIPELINE_STATE.json` if interrupted by context limits or API rate limits.)*

---

## 1. Execution Order & Dependency Pipeline

1. **`prompts/01-DEEP-INTERNET-SCRAPING-SOCIAL-AND-FIELD-INTELLIGENCE.md`**
   - Looped multi-platform scraping across Reddit, X/Twitter, Instagram, LinkedIn, YouTube (karigar & Zaveri Bazaar/Bowbazar/Coimbatore/Bengaluru workshop transcripts & comments), Facebook, Quora, GitHub, Play Store ERP reviews, arXiv/OpenAlex papers, and statutory circulars (`[S101]`–`[S500+]`).
2. **`prompts/02-WAR-ROOM-PROBLEM-WORKFLOW-AND-ADOPTION-VALIDATION.md`**
   - Full Blue vs. Red War Room Council (82 standing seats + 12+ scraped-persona dynamic seats + 50–100x Metacognition + 5 Sacred Texts + 11-Seat Supreme Pantheon) auditing every workflow, assumption, tax/compliance rule, power-asymmetry trap, and zero-barrier low-spec karigar adoption path.
3. **`prompts/03-HARDWARE-WEIGHING-MACHINE-AND-PHYSICAL-EDGE-CASES.md`**
   - Industrial hardware & physical-world engineering: RS-232 / USB-OTG (FTDI/CH340/CP210x/CDC-ACM) shop balance profiles, BLE GATT bridge, ESP32-S3 + HX711/ADS1232 bench rig, CameraX + LiteRT `.tflite` 7-segment display OCR, anti-spoofing, air-draft stability, power-cut recovery, and Legal Metrology Act 2009 boundaries.
4. **`prompts/04-POLYGLOT-TECH-STACK-RUST-GO-KOTLIN-AND-REPO-PURGE.md`**
   - War-Room-verified polyglot architecture lock (**Rust `tola-ledger-core` → WASM + Android JNI/UniFFI + FFI**, **Go `gateway-go` + `sync-worker-go`**, **Python `ai-adk` Google ADK + GenAI SDK + Sarvam**, **Kotlin Jetpack Compose Android App**, **Next.js 16 + HeroUI v3 + Three.js + GSAP Web**) + ruthless purge/consolidation of demo-only clutter into a unified production monorepo.
5. **`prompts/05-GOOGLE-ADK-GENAI-SDK-AND-AGENTIC-AUTOMATION-ARCHITECTURE.md`**
   - Multi-agent Google ADK (`google-adk`) + Google GenAI SDK (`google-genai`) + Sarvam (`saaras:v4` + `bulbul:v3`) + Lyzr interoperability + On-Device Android ML Kit GenAI / LiteRT-LM system with strict `request_confirmation()` HITL gates and `≤ ₹38/karigar/month` cost ceiling.
6. **`prompts/06-RUST-CRYPTO-LEDGER-CORE-WASM-AND-JNI-ENGINE.md`**
   - Implementation & property-based fuzz testing (`proptest`) of `crates/tola-ledger-core` (integer `mg`, `ppt` fineness, `bps` wastage, *tunch*, *stone/lac*, *nyara* dust, *kharchi*, GST Rule 55 / Sec 9(4) / TDS 194C / MSMED 43B(h), RFC 8785 JCS, SHA-256 chain, Merkle checkpoints, Ed25519/ES256) + WASM, Kotlin UniFFI, and Go/Python bindings.
7. **`prompts/07-GO-HIGH-THROUGHPUT-SYNC-GATEWAY-AND-POSTGRES-RLS.md`**
   - Implementation of Go edge API gateway, `< 15 ms` WebSocket dual-sign live room, idempotent offline batch sync (`POST /v1/sync`), PostgreSQL 16 append-only triggers & Row-Level Security (cross-shop isolation), transactional outbox worker, WhatsApp/IVR/UPI webhooks, and OTP + 72h device cooling-off security.
8. **`prompts/08-GOAT-DESIGN-SYSTEM-COLOR-AVATARS-3D-AND-MOTION-DIRECTION.md`**
   - Award-level UI/UX architecture ("Gold as Light", alabaster & obsidian themes, Mobbin & 21st.dev grounded references, bespoke SVG/3D Jeweller & Karigar persona avatars + cryptographic seals, Three.js 1-Tola balance/light-prism WebGL scene, GSAP + Apple WWDC fluid spring choreography).
9. **`prompts/09-WEB-APPLICATION-JEWELLER-CONSOLE-LENDER-PORTAL-AND-SHOWCASE.md`**
   - Full Next.js 16.4 + React 19 + HeroUI v3 + Tailwind v4 + Rust WASM web suite: Landing Showcase, `< 12 s` Jeweller Counter Console, Offline-First Karigar Web Mirror, Lender Work Passport Verifier, and Public Chain + BSA Sec 63 Explorer.
10. **`prompts/10-KOTLIN-ANDROID-OPTIMIZED-LOW-SPEC-MOBILE-APP.md`**
    - Native Kotlin + Jetpack Compose Android app (`< 8 MB` R8-optimized APK for ₹6k 2GB-RAM phones): Rust JNI core, StrongBox/Keystore signing, Karkhana shared-phone PIN switcher, USB-OTG Serial + BLE + CameraX LiteRT 7-segment OCR, Room offline outbox, LiteRT-LM / ML Kit GenAI on-device vernacular Munim, Glance widget, Navigation 3, Predictive Back.
11. **`prompts/11-RUTHLESS-UI-UNSLOP-HAIRLINE-ACCESSIBILITY-AND-4X-CPU-POLISH.md`**
    - Live Chromium redline pass executing all 7 Hairline UI skills, `unslop`, `impeccable` (`critique`, `audit`, `polish`, `harden` + finish/motion reviewer subagents), `design-taste-frontend` gate, 4x CPU + Slow 3G profiling, dark-mode leak sealing, `320px`/`360px` mobile sweep, and WCAG 2.2 AA compliance.
12. **`prompts/12-EXHAUSTIVE-TESTING-CHAOS-SECURITY-AND-AI-EVALUATION-SUITE.md`**
    - End-to-end industrial verification: Rust `proptest`, Go `-race` + k6 load tests, 100+ multilingual Sarvam/ADK evals + 50-case voice prompt-injection red-team, Vitest + Playwright offline-sync E2E, Android JUnit/Compose tests, and Security + Bugbot audits.
13. **`prompts/13-CONVERGENCE-CONFORMANCE-WAR-ROOM-REAUDIT-AND-100-PILOT-KIT.md`**
    - Second adversarial War Room Council + Supreme Pantheon re-audit against the *built product*, 100% OpenAPI/docs/architecture conformance sync, Impeccable `doctor`, and the 100-Shop Pilot Deployment & Field Onboarding Kit.
14. **`prompts/14-CHAMPIONSHIP-PITCH-VIDEO-BENCHMARKS-AND-STAGE-DOMINATION.md`**
    - Data-backed Field & Benchmark Dossier PDF, upgraded 12-slide Bangalore Palace Pitch Deck + Judge Q&A Bank, `21st-video` / motion product reel, and 10-run air-gapped stage rehearsal verification.

---

## 2. Universal Context Relay, War-Room Skill Arbitration & Unattended Overnight Contract

Every prompt (`01`–`14`) obeys four iron laws so the entire pipeline can run **100% unattended while you sleep** without losing context, hitting deadlocks, or force-fitting skills blindly:

1. **Deterministic Context Baton (`.planning/CONTEXT_BATON.md` + `research/handoffs/HANDOFF-NN.md`):**
   - At **Step 0** of every prompt (and after any context compaction or restart), the agent MUST read `.planning/CONTEXT_BATON.md`, `.planning/PIPELINE_STATE.json`, `.planning/SKILL_COUNCIL_LEDGER.md`, and the preceding `research/handoffs/HANDOFF-*.md`.
   - At the **Exit Gate** of every prompt `NN`, the agent MUST write `research/handoffs/HANDOFF-NN.md` AND append a concise summary of locked decisions, schemas, discovered `[S#]` facts, UI tokens, and exact file paths into `.planning/CONTEXT_BATON.md`.
2. **War-Room-Governed Skill Arbitration (`.planning/SKILL_COUNCIL_LEDGER.md` — All 107+ Skills Audited, Zero Compulsory Bloat):**
   - Every single one of the **107 installed skills** (+ core ecosystem skills) is tracked in `.planning/SKILL_COUNCIL_LEDGER.md`.
   - **Never force a skill compulsorily where it hurts the product.** Instead, in each phase the **Blue vs. Red War Room Council + Supreme Pantheon** inspects that phase's candidate `SKILL.md` files, debates what elevates Tola vs what adds bloat, extracts the best techniques, and updates each skill's row in `.planning/SKILL_COUNCIL_LEDGER.md` from `PENDING_AUDIT` to `ADOPT_FULL`, `EXTRACT_TECHNIQUE`, or `COUNCIL_EXEMPT` with concrete reasoning. By Prompt 13, **0 of 107 skills may remain `PENDING_AUDIT`**.
3. **Unattended Overnight Sovereign Execution (`ZERO HUMAN PAUSES`):**
   - When executing via the Single Master Autopilot (`prompts/15-OVERNIGHT-SINGLE-MASTER-AUTOPILOT.md`), **NEVER call `AskQuestion` and NEVER stop on interactive confirmation prompts** inside skills (such as `war-room-council` roster confirmation, `unslop` direction pause, `gsd` interactive discuss, or `ralph-loop` single-task stop). The War Room Council + Supreme Pantheon is pre-authorized to adjudicate every decision using data and benchmarks, log it in `CONTEXT_BATON.md`, commit cleanly, and advance immediately to the next checkpoint and prompt.
4. **Fresh-Context Subagent Waves & Rate-Limit Shield (`.planning/PIPELINE_STATE.json`):**

```json
{
  "current_prompt": "01",
  "updated_at": "2026-12-04T00:00:00+05:30",
  "prompts": {
    "01": {
      "status": "in_progress",
      "completed_checkpoints": ["CP-01-1", "CP-01-2"],
      "pending_checkpoints": ["CP-01-3"],
      "rate_limit_events": [],
      "artifacts": ["research/scraped/index.json"]
    }
  }
}
```

### Mandatory Operational Rules for Every Agent Session
1. **Resume, Never Restart From Scratch:** On startup, read `.planning/PIPELINE_STATE.json`, `.agent/tasks.json`, `.agent/STEERING.md`, and `.agent/logs/LOG.md`. Verify existing artifacts on disk for any checkpoint marked completed; skip verified checkpoints and resume at the exact next incomplete checkpoint.
2. **Wave-Throttled Subagents & Exponential Backoff:** Launch at most **3–4 background/parallel subagents per wave**. If any API, search engine, CLI (`agent-reach`, `21st`), or MCP hits HTTP `429`, timeout, or auth/rate limit:
   - Log the event in `.planning/PIPELINE_STATE.json`;
   - Back off (`5s` → `15s` → `45s` via `AwaitShell`, never `sleep` in shell);
   - Fail over cleanly down the tool chain (`WebSearch`/`WebFetch` ↔ `agent-reach --backend public-web` ↔ `cursor-ide-browser` / `agent-browser`) without fabricating any quote, citation, or metric.
3. **Incremental Disk Persistence:** Write scraped items, war-room transcripts, schemas, and code modules to disk **immediately after each micro-batch** so context compaction or session interruption loses zero work.
4. **Non-Negotiable Domain Law:** **AI NEVER computes gram, fineness, wastage, or rupee arithmetic.** Deterministic integer code (`crates/tola-ledger-core`) owns 100% of weights (integer `mg`/`ug`), fineness (`ppt`), norms (`bps`), and money (`paise`). Every AI output is a slot-filled or schema-validated draft gated by human Ed25519/Keystore dual signatures.

---

## 3. Complete Skill Coverage Map (107+ Installed Skills Embedded Directly in Prompts)

- **Mobbin (4):** `best-practices`, `plain-writing`, `redesign-screen`, `search` (+ `user-mobbin` MCP) → Prompts `02`, `08`, `09`, `13`, `14`
- **21st.dev (8):** `21st-ai`, `21st-cli-use`, `21st-design-sync`, `21st-registry`, `21st-ui-build`, `21st-ui-explore`, `21st-ui-review`, `21st-video` → Prompts `08`, `09`, `11`, `14`
- **Hairline UI (7):** `fix-ai-tells`, `fix-buttons`, `fix-dark-leaks`, `fix-mobile`, `fix-scroll`, `fix-ui-lag`, `kill-framer-motion` → Prompt `11`
- **Agent Reach (1):** `agent-reach` → Prompts `01`, `02`, `03`
- **gstack (12+):** `gstack`, `gstack-autoplan`, `gstack-careful`, `gstack-freeze`, `gstack-office-hours`, `gstack-plan-ceo-review`, `gstack-plan-eng-review`, `gstack-qa`, `gstack-review`, `gstack-ship`, `gstack-unfreeze`, `gstack-upgrade` (+ `browse`, `scrape`, `design-review`, `benchmark`) → Prompts `01`–`07`, `11`–`14`
- **Android Skills (42):** Core production subset (`adaptive`, `camerax`, `jetpack-compose-performance`, `litert-lm`, `litert-runtime`, `mlkit-agent-api`, `ml-kit-genai-prompt-api`, `appfunctions`, `navigation-3`, `navigation-event`, `edge-to-edge`, `phone-number-verification`, `restore-credentials`, `credential-holder`, `credential-issuer`, `credential-verifier`, `glance-canonical-layouts`, `glance-appwidget-updates-and-memory`, `r8-analyzer`, `anr-audit-and-fix`, `android-profiler`, `android-intent-security`, `android-jni-security`, `android-permissions-security`, `testing-setup`, `android-cli`, `projected-hardware`, etc.) → Prompts `03`, `05`, `06`, `10`, `12` *(with explicit architectural evaluation of remaining specialized Android targets like Wear/TV/Cars/XR/Ink/Billing/Play Policy in Prompt `10` so none are blindly misused or ignored)*
- **Karpathy Guidelines (1):** `karpathy-guidelines` → Prompts `02`, `04`, `05`, `06`, `07`, `09`, `10`
- **Impeccable (1 + 5 subagents + hooks):** `impeccable` + `impeccable-asset-producer`, `impeccable-documenter`, `impeccable-finish-reviewer`, `impeccable-manual-edit-applier`, `impeccable-motion-reviewer` → Prompts `08`, `09`, `10`, `11`, `13`, `14`
- **Taste Skill (1) & Unslop / Hallmark:** `design-taste-frontend`, `unslop`, `hallmark` → Prompts `08`, `09`, `11`, `14`
- **Three.js Skills (13):** `threejs-animation`, `threejs-asset-pipeline`, `threejs-fundamentals`, `threejs-geometry`, `threejs-interaction`, `threejs-lighting`, `threejs-loaders`, `threejs-materials`, `threejs-performance`, `threejs-postprocessing`, `threejs-react-three-fiber`, `threejs-shaders`, `threejs-textures` → Prompts `08`, `09`
- **GSAP Skills (8):** `gsap-core`, `gsap-frameworks`, `gsap-performance`, `gsap-plugins`, `gsap-react`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-utils` → Prompts `08`, `09`
- **LottieFiles Motion Design (1) & Apple Design:** `motion-design`, `apple-design` → Prompts `08`, `09`, `11`, `14`
- **UI Skills — Mobile App Design (8):** `accessible-animation`, `apple-web-app`, `better-accessibility`, `figma-swiftui`, `improve-ui`, `interaction-design`, `react-native-best-practices`, `swiftui-ui-patterns` → Prompts `08`, `09`, `10`, `11`
- **War Room Council, Ralph Loop, GSD, Research & Testing:** `war-room-council`, `ralph-loop`, `gsd-*`, `deep-research`, `literature_search_arxiv`, `literature_search_openalex`, `vitest-best-practices`, `frontend-testing`, `e2e-tester`, `postgres`, `review-security`, `review-bugbot`, `cursor-ide-browser` → Woven continuously across Prompts `01`–`14`.
