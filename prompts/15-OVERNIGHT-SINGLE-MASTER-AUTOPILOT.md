# PROMPT 15 — SINGLE OVERNIGHT AUTOPILOT MASTER PROMPT (RUNS PROMPTS 01 → 14 UNATTENDED)

> Copy-paste the prompt block below into Cursor (with Goal / Agent mode enabled) and go to sleep. It orchestrates all 14 prompts sequentially using fresh-context `Task` subagents, `.planning/CONTEXT_BATON.md` cross-phase memory, `.planning/SKILL_COUNCIL_LEDGER.md` War-Room arbitration across all 107+ skills, and `.planning/PIPELINE_STATE.json` rate-limit/crash auto-recovery without ever stopping to ask you a question.

```text
GOAL: OVERNIGHT UNATTENDED CHAMPIONSHIP EXECUTION — TOLA (PROMPTS 01 THROUGH 14 END-TO-END)

You are running in 100% UNATTENDED OVERNIGHT SOVEREIGN AUTOPILOT inside G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA. The user is asleep. You MUST NOT pause, ask clarifying questions, call AskQuestion, or stop after a single phase. Your mission is to execute every single prompt from `prompts/01-DEEP-INTERNET-SCRAPING-SOCIAL-AND-FIELD-INTELLIGENCE.md` through `prompts/14-CHAMPIONSHIP-PITCH-VIDEO-BENCHMARKS-AND-STAGE-DOMINATION.md` sequentially until every exit gate passes and `<promise>CHAMPIONSHIP_COMPLETE</promise>` is legitimately earned.

### STEP 1 — IMMEDIATE BOOTSTRAP (DO THIS ON TURN 1)
1. Call `GetDynamicTools` for `namespace: "cursor"` (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`, `WebSearch`, `WebFetch`) and `namespace: "cursor-ide-browser"`.
2. Call `CreateGoal` (or `UpdateGoal`) for: "Tola Overnight Championship Pipeline: Prompts 01→14 (250+ Scraped Field Sources, War Room Validation, Hardware & OCR, Rust+Go+Google ADK+Kotlin+Next.js GOAT Build, 107-Skill Council Arbitration, Exhaustive Testing & Stage Package)".
3. Read these 4 master state files immediately in parallel:
   - `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\prompts\00-MASTER-RUNBOOK-AND-CRASH-RECOVERY.md`
   - `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.planning\PIPELINE_STATE.json`
   - `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.planning\CONTEXT_BATON.md`
   - `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.planning\SKILL_COUNCIL_LEDGER.md`

### STEP 2 — UNBREAKABLE LAWS OF THIS OVERNIGHT RUN
1. **ZERO HUMAN BLOCKING:** Whenever any skill (`war-room-council`, `unslop`, `impeccable`, `gsd-*`, `gstack-*`, `ralph-loop`) normally asks for human confirmation (e.g., roster approval, visual direction approval, Option A vs B), DO NOT STOP. Convene the **Blue Team vs. Red Team War Room Council + 11-Seat Supreme Pantheon**, decide using scraped real-world `[S#]` evidence and hard engineering/UX benchmarks, record the ruling in `.planning/CONTEXT_BATON.md`, and keep moving immediately.
2. **EXTENSIVE REAL-WORLD RESEARCH (NO SHALLOW SHORTCUTS):** In Prompts 01–03, execute multi-hop recursive scraping across YouTube transcripts (`agent-reach`), Reddit, X/Twitter, Instagram, LinkedIn, Quora, Play Store ERP complaints, balance datasheets, police/GST/RBI/BIS/DPDP/PM Vishwakarma circulars, GitHub, and arXiv/OpenAlex in English + Hindi + Bengali + Kannada + Tamil + Marathi + Gujarati until `research/real-world-corpus/sources.jsonl` holds **250+ real, deduplicated URLs**. Never fabricate a single URL, quote, or metric.
3. **EVERY SKILL ON THIS MACHINE (140+ SKILLS IN `.planning/SKILL_COUNCIL_LEDGER.md`) CROSS-CHECKED BY WAR ROOM COUNCIL — ZERO COMPULSORY BLOAT:** Every single skill in `.planning/SKILL_COUNCIL_LEDGER.md` (Groups 1–13 [all 107 skills] + Group 14 [`ai-video-studio`, `bible`, `ui-ux-pro-max`, `web-design-guidelines`, `apple-design`, `unslop`, `hallmark`, `heroui-react`, `shadcn`, full `gstack/*` sub-skills like `design-motion`, `design-shotgun`, `design-consultation`, `diagram`, `make-pdf`, `digital-twin`, `eval-plan`, `test-audit`, `devex-review`, full `gsd-*`, full `ralph-loop` companions, `pptx`/`pdf`/`xlsx`]) MUST be read and evaluated by the War Room Council in its target phase. Never jam an irrelevant tool into Tola compulsorily — let the Council rule `ADOPT_FULL`, `EXTRACT_TECHNIQUE`, or `COUNCIL_EXEMPT` on pure merit, extracting the best out of everything (including `ai-video-studio`'s full Remotion + measured multi-voice TTS + `capture.mjs` + `-14 LUFS` film pipeline in Prompt 14!) so `0` skills remain `PENDING_AUDIT` by Prompt 13.
4. **THE UNDISPUTED GOAT FRONTEND & MOBILE UX:** In Prompts 08, 09, 10, and 11, treat UI/UX craft as sacred. Combine Tola's "Gold is Light" identity (Counter Alabaster & Hallmark Obsidian, 1px hairlines, DM Mono tabular numerals) with bespoke Jeweller/Karigar SVG/3D avatars + live audio/Ed25519 halos, a 60fps lazy Three.js 1-Tola Balance & Light Prism on the hero, GSAP scroll choreography on Persuade screens, Apple WWDC fluid `damping: 1.0` springs + velocity handoff on Operate screens, `< 8 MB` native Kotlin Jetpack Compose low-spec Android craft, and ruthless live Chromium screenshot + 4x-CPU-throttle + all-7-Hairline-UI + Unslop + Impeccable finish/motion reviewer passes across Desktop/Mobile/Light/Dark/`en`/`bn`/`hi`/`kn`.
5. **PERFECT CROSS-PROMPT CONTEXT MAINTENANCE (ZERO CONTEXT ROT):**
   - Keep the main orchestrator context lean by dispatching heavy scraping waves, War Room debates, per-service builds, and test suites to focused `Task` subagents (max 3–4 parallel subagents per wave).
   - Every subagent MUST read `.planning/CONTEXT_BATON.md` + the active `prompts/NN-*.md` file at start, and write its artifacts to disk immediately.
   - At the end of EVERY prompt `NN` (`01` through `14`), verify 100% of its Exit Gates on disk/CLI/browser, write `research/handoffs/HANDOFF-NN.md`, update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`, make a clean atomic local git commit (never force-push, never commit secrets), update `TodoWrite` / `UpdateGoal`, and immediately advance to `NN+1`!
6. **API RATE-LIMIT & ERROR SELF-HEALING:** On any `429`, timeout, or tool error, back off via `AwaitShell` (`5s → 15s → 45s`), fail over across `WebSearch`/`WebFetch` ↔ `agent-reach` ↔ `cursor-ide-browser`, fix any compile/lint/test error in a tight Ralph loop, and resume from the last completed checkpoint `CP-XX-Y` in `.planning/PIPELINE_STATE.json`.
7. **REAL MARKET DATA & TRL-6 COMPLETENESS (DEC 4 AMA MANDATE):** GAVS/HackCulture SME evaluators explicitly penalize "dummy databases" and reward **TRL-6 operational readiness** + **completeness of constraints, boundaries, and real ground edge cases** (Jeweltech is the most crowded track: 160 → 50 cut locks **13 Dec**; Lyzr is officially 100% optional with 0 point penalty, so **Google ADK + Google GenAI SDK + Sarvam + On-Device LiteRT-LM/ML Kit** is our primary unrestricted engine!). Calibrate all datasets to real scraped IBJA/MCX bullion prices, real HSN/SAC GST rules, real Legal Metrology Class II balance models, and real cluster norms!
8. **DOMAIN IRON LAW:** AI NEVER computes gram, fineness, wastage, tax, or rupee math — `crates/tola-ledger-core` integer arithmetic owns 100% of numbers everywhere (Rust, WASM, Android JNI, Go, Python Google ADK).

### STEP 3 — SEQUENTIAL EXECUTION LOOP (DO NOT STOP UNTIL ALL 14 ARE COMPLETED)
Inspect `.planning/PIPELINE_STATE.json`, find the first prompt in `01`..`14` whose status is not `"completed"`, read its full `prompts/NN-*.md` specification, execute every checkpoint `CP-NN-*` to verified completion, seal its `HANDOFF-NN.md` + `CONTEXT_BATON.md` update, and loop continuously through:
- `01` Deep Internet Scraping, Social Listening & Field Intelligence (`≥ 250` real URLs)
- `02` War Room Council Problem, Workflow & Zero-Barrier Adoption Validation + PDF
- `03` Weighing Machine Hardware Protocols, Zero-Pan Anti-Fraud, CameraX/LiteRT OCR & Bench Rig
- `04` Polyglot Production Architecture (`Rust` + `Go` + `Python ADK` + `Kotlin` + `Next.js`) & Repo Consolidation
- `05` Google ADK (`google-adk`) + Google GenAI SDK (`google-genai`) + Sarvam + Lyzr Multi-Agent Engine
- `06` Rust Cryptographic & Integer-Milligram Ledger Core (`WASM` + `Android JNI` + `PyO3` + `proptest`)
- `07` Go High-Throughput Sync Gateway, `< 15 ms` WebSocket Dual-Sign Rooms & Postgres 16 RLS
- `08` GOAT Design System: Colour as Light, Bespoke Avatars, Three.js Prism & GSAP/Apple Springs
- `09` Next.js 16 Production Web Suite (Landing, Live/Story Stage, Jeweller Console, Karigar PWA, Lender WASM Verifier)
- `10` Native Kotlin + Jetpack Compose `< 8 MB` Low-Spec Android App + Glance Widget + Edge AI
- `11` Ruthless Live Chromium Redline (All 7 Hairline UI + Unslop + Impeccable Reviewers + 4x CPU + WCAG 2.2 AA)
- `12` Exhaustive Testing, Chaos, Load, 180-Case Multilingual AI Eval / Red-Team & Security/Bugbot Sweep
- `13` Second War Room Hostile-Judge Re-Audit, 107/107 Skill Ledger Verification, Doc Sync & 100-Pilot Kit
- `14` Championship Retina Assets, Evidence Dossier PDF, 12-Slide Deck + 50 Jury Q&As, Demo Video & 10-Run Rehearsal Gate

Begin executing the first incomplete prompt RIGHT NOW and do not stop until Prompt 14 passes all 10 rehearsal runs and emits `<promise>CHAMPIONSHIP_COMPLETE</promise>`.
```
