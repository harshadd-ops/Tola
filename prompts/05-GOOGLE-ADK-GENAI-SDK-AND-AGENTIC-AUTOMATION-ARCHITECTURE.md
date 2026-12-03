# PROMPT 05 — GOOGLE ADK (`google-adk`) + GOOGLE GENAI SDK (`google-genai`) + SARVAM + LYZR AGENTIC ENGINE

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 05 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.cursor\skills\gsd-ai-integration-phase\SKILL.md` — Structured AI system contract (`AI-SPEC.md`), guardrails, schemas, latency & cost budgets, fallback tiers.
2. `C:\Users\satav\.claude\skills\war-room-council\SKILL.md` — Adversarial red-team debate on every agent loop, hallucination risk, prompt injection, and cost-per-karigar gate.
3. `C:\Users\satav\.cursor\skills\mlkit-agent-api\SKILL.md` & `C:\Users\satav\.cursor\skills\ml-kit-genai-prompt-api\SKILL.md` & `C:\Users\satav\.cursor\skills\appfunctions\SKILL.md` — Android on-device AICore / Gemini Nano agentic parity & typed `AppFunctions` contract.
4. `C:\Users\satav\.cursor\skills\litert-lm\SKILL.md` — Open-weight `.litertlm` on-device fallback for non-AICore ₹6k Android phones!
5. `C:\Users\satav\.cursor\skills\karpathy-guidelines\SKILL.md` — Deterministic math boundary, zero speculative bloat, test-first verification.
6. `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Checkpoint & `<promise>` discipline.

### Step 0.2 — Initialize / Resume Goal & Read Context Baton
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`, `WebSearch`, `WebFetch`).
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-04.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `docs/00-overview/VALIDATED_100_PILOT_SPEC.md`, `research/real-world-corpus/06-ai-adk-and-polyglot-tech-specs.md`, `docs/04-ai/MODELS.md`, `docs/04-ai/PROMPTS.md`, and the salvaged `adk_agents.py`.**
3. **Unattended & Skill Council Rule:** Never pause for human prompts. Have the AI War Room Council debate `gsd-ai-integration-phase`, `mlkit-agent-api`, `ml-kit-genai-prompt-api`, `appfunctions`, `litert-lm`, and `karpathy-guidelines` on merit and update `.planning/SKILL_COUNCIL_LEDGER.md`.
4. **Rate-Limit & Quota Shield:** Default all automated unit/integration tests to `AI_FALLBACK_MODE=cached` (deterministic recorded ADK tool-call + Sarvam audio fixtures); gate live Gemini / Sarvam / Lyzr API calls with exponential backoff (`429` retry with jitter + automatic graceful degradation `live → secondary provider → cached → deterministic slot template`) so an API quota spike NEVER stalls a shop counter or stage demo!

---

## 1. MISSION: BUILD AN INDUSTRY-DEFINING AGENTIC AUTOMATION SERVICE (`services/ai-adk`)
Build `services/ai-adk` (Python 3.12 + FastAPI internal/public RPC + **Google ADK `google-adk`** + **Google GenAI SDK `google-genai`** + **Sarvam AI `sarvamai`** + **Lyzr `lyzr-adk` sponsor adapter** + **ReportLab statutory PDFs**), obeying Tola's Iron Law:
> **AI NEVER computes a gram, milligram, fineness, wastage allowance, variance, or rupee figure.** Every number comes exclusively from deterministic `tola-ledger-core` `FunctionTool` outputs and is rendered via immutable `{{slot}}` tokens + verified by an `after_model_callback` Zero-Unsanctioned-Digit Guardrail!

---

## 2. CHECKPOINTS TO EXECUTE (`CP-05-1` TO `CP-05-6`)

### `CP-05-1` — Multi-Agent Orchestration Architecture & `AI-SPEC.md`
Argue (Blue vs. Red) and implement 5 specialized Google ADK agents coordinated cleanly without wasting Manager runs on routine counter actions (keeping monthly AI cost **≤ ₹38 per active karigar**):
1. **`IntakeExtractionAgent` (`LlmAgent` + `google-genai` Structured Outputs + Sarvam `saaras:v4`):**
   - Calls Sarvam `saaras:v4` with **50 domain keyterms** (*tunch, ghaat, katran, nyara, bhuka, dhalai, jadai, meena, kundan, lac, dori, kharchi, hisab, sava, saade, paune, ratti, masa, tola*) in dual `verbatim` + `codemix` mode.
   - Extracts item description, stage (*casting/filing/setting/polishing*), defect/remark spans, and feeds spoken numerals ONLY to the deterministic Indic numeral parser (cross-checking against the authoritative `ScaleReading` — never overriding the scale!).
2. **`WeeklyReconcileForensicLoop` (`LoopAgent` wrapping `ForensicInvestigatorAgent` → `NeutralityCriticAgent`):**
   - Invokes deterministic `FunctionTool`s: `get_order_ledger_trace`, `get_karigar_mad_baseline`, `check_scale_calibration_history`, `check_tunch_and_stone_deltas`.
   - Iterates up to 3 turns until `NeutralityCriticAgent` verifies: (a) zero accusatory/defamatory language in `en`/`hi`/`bn`/`kn`/`mr`/`ta` (R-30), (b) every factual hypothesis (*stone/lac deduction missed*, *humid polishing loss*, *solder tunch drop*, *scale zero drift*) is grounded in tool outputs, and (c) 100% of numbers use `{{slot}}` placeholders before calling `exit_loop`!
3. **`CrossLingualDisputeMediatorAgent` (`LoopAgent` + `tool_context.request_confirmation()` HITL Gate):**
   - Mediates live asynchronous voice/text disputes where the Jeweller speaks Kannada/Hindi/English and the Karigar speaks Bengali/Tamil/Marathi!
   - Translates trade nuance accurately without hostility, computes candidate split/rework/scrap-credit options via `simulate_adjustment_impact` (`tola-ledger-core`), and pauses on Google ADK's native **`tool_context.request_confirmation()`** Human-in-the-Loop gate until **both humans sign with their Ed25519 keys**!
4. **`KarigarMunimVoiceAgent` (`LlmAgent` + Read-Only Scoped Tools):**
   - Answers spoken vernacular questions from the karigar (*"Mera teen dukan ka kul kitna sona aur mazdoori baaki hai?"*, *"PM Vishwakarma ke dusre tranche ke liye kitne UPI payment aur chahiye?"*) using strictly karigar-scoped read-only tools + Sarvam `bulbul:v3` voice synthesis with spelled-out Indic number words!
5. **`ComplianceAndTransitAgent` (`SequentialAgent`):**
   - Monitors Rule 55 365-day job-work return deadlines, Sec 194C TDS thresholds (`₹30,000` single / `₹1,00,000` aggregate), MSMED Sec 43B(h) 15/45-day payment clocks, Legal Metrology balance certificate expiry, and generates:
     - **Rule 55 Delivery Challan + Verifiable QR Transit Pass PDF** (Registered 5% SAC 9988 vs Unregistered Sec 9(4)-exempt Job-Work Voucher);
     - **Bharatiya Sakshya Adhiniyam (BSA), 2023 Sec 63(4) Schedule Electronic Evidence Certificate PDF** embedding SHA-256 chain hashes, Ed25519 public keys, and device attestation metadata.

### `CP-05-2` — Dual Sponsor & Ecosystem Showcase (Google ADK + GenAI SDK + Lyzr + Sarvam)
Implement clean provider & observability adapters in `services/ai-adk`:
- Native **Google ADK (`google-adk`)** runner with `DatabaseSessionService` + `before_model_callback` (PII pseudonymization `Rafiq → K1`, prompt-injection delimiter armor) + `after_model_callback` (Zero-New-Digit regex/AST verifier + banned-accusation filter).
- **Google GenAI SDK (`google-genai`)** client for `gemini-2.5-flash` structured JSON extraction, multimodal scale-photo sanity cross-checks (advisory flag only, never weight authority), and token-usage accounting.
- **Lyzr Optional Plug-In Adapter (Zero Hard Dependency!):** Per the Dec 4 AMA confirmation (*Lyzr is 100% optional, $100 hard cap, no BYOM, 0 points deducted if omitted*), **Google ADK (`google-adk`) + Google GenAI SDK (`google-genai`) is Tola's primary, sovereign runtime** with zero vendor lock-in or $0.18/run manager tax; keep `lyzr_adapter.py` strictly as an optional feature-flagged telemetry/agent sink (`ENABLE_LYZR_BRIDGE=false` by default) that never blocks or degrades the core system!
- **Sarvam AI (`sarvamai`)** `saaras:v4` STT + `bulbul:v3` TTS with deterministic Indic number-to-words verbalizer (`en`/`hi`/`bn`/`kn`/`mr`/`ta`) so Bulbul never misreads a decimal gram figure!

### `CP-05-3` — `AiTrace` (`E-19`) Telemetry & Hard ₹38/Month Cost Gate
Every single model/tool invocation writes an immutable `AiTrace` record (`model`, `provider`, `prompt_version`, `input_sha256`, `tool_calls_json`, `latency_ms`, `tokens_in`, `tokens_out`, `cost_paise`, `hitl_status`, `fallback_tier`) and exposes a `/v1/ai/cost-telemetry` endpoint proving per-karigar monthly spend stays **≤ ₹38**.

### `CP-05-4` — On-Device Android Edge AI Contract (`ML Kit GenAI` + `LiteRT-LM`)
Define the shared tool/schema contract (`docs/04-ai/ANDROID_EDGE_AI_SPEC.md`) consumed in Prompt 10 so:
- Flagship/mid-range Android devices with AICore use `com.google.mlkit:genai-agent` + `@AppFunctionDeclaration` local Room ledger tools;
- Entry-level ₹6k Android phones without AICore fall back cleanly to quantized `.litertlm` (`LiteRT-LM`) or deterministic offline vernacular templates + cached audio clips!

### `CP-05-5` — Unit & Adversarial Guardrail Tests (`pytest`)
Write comprehensive tests in `services/ai-adk/tests/` proving:
- Zero-New-Digit guardrail catches and blocks any hallucinated number 100% of the time;
- Accusation filter blocks `"stole"`, `"chori"`, `"চুরি"`, `"ಕಳ್ಳತನ"` in all 6 languages;
- `request_confirmation()` HITL gate never mutates ledger state without dual cryptographic signatures;
- Full `live → cached → template` fallback executes in `< 150 ms` when network is unplugged;
- Rule 55 QR Transit Pass PDF and BSA Sec 63 PDF generate valid, non-empty PDFs with verifiable QR payloads.

---

## 3. EXIT GATES
- [ ] `services/ai-adk` implemented with all 5 Google ADK workflows, `google-genai` structured outputs, `sarvamai` v4/v3, `lyzr-adk` bridge, and statutory PDF generators.
- [ ] All `pytest` suites and `ruff` / `mypy` checks in `services/ai-adk` pass with 0 errors.
- [ ] Write `research/handoffs/HANDOFF-05.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-05:COMPLETE</promise>`.
