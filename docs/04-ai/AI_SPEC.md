# AI System Specification (`AI_SPEC.md`) — Sovereign Google ADK + GenAI + Sarvam Engine

> **Status:** Locked Production Contract (`Prompt 05`) · Updated: `2026-12-04`
> **Primary Engine:** `google-adk` + `google-genai` (`gemini-2.5-flash`) + `sarvamai` (`saaras:v4`, `bulbul:v4-flash` / `bulbul:v3`) + Android Edge AI (`ML Kit GenAI` / `LiteRT-LM`)
> **Optional Adapter:** `lyzr-adk` (`ENABLE_LYZR_BRIDGE=false` by default; `0` hard dependency per Dec 4 AMA)

---

## 1. The Iron Boundary: Zero-AI-Math & Defense-in-Depth

1. **Tool-Only Numeric Truth:** No LLM prompt may ask a model to add, subtract, multiply, round, or convert milligrams, fineness (`ppt`), wastage (`bps`), taxes, or rupees (`paise`). Every number originates from a deterministic `FunctionTool` backed by `ledger-core`.
2. **Pre-Model Armor (`before_model_callback`):**
   - Pseudonymizes PII (`Rafiq Sheikh` → `KARIGAR_01`, phones/GSTINs stripped);
   - Wraps untrusted STT transcripts inside `<untrusted_transcript>...</untrusted_transcript>` and flags prompt-injection imperatives (`"ignore scale"`, `"credit 50g"`, `"override norm"`).
3. **Post-Model Verification (`after_model_callback`):**
   - **Unicode + Indic-Script Digit Guard (`verify_zero_unsanctioned_digits`):** Transliterates Devanagari (`०-९`), Bengali (`০-৯`), Kannada (`೦-೯`), Tamil (`௦-௯`), and Gujarati (`૦-૯`) digits to ASCII (`[S390]`), extracts every numeric token, and **hard-rejects** any draft containing a number absent from the deterministic tool whitelist!
   - **6-Language Neutrality Filter (`verify_neutral_tone`):** Blocks defamatory/accusatory vocabulary (`stole`, `theft`, `fraud`, `chori`, `चोरी`, `চুরি`, `ಕಳ್ಳತನ`, `திருட்டு`, `चोरटा`) across `en`/`hi`/`bn`/`kn`/`ta`/`mr` (`R-30`).
4. **Human-in-the-Loop Cryptographic Gate (`tool_context.request_confirmation()`):**
   - Mutating proposals (`propose_mediation_option`, `draft_settlement_packet`) invoke Google ADK's `tool_context.request_confirmation()` without catching `NodeInterruptedError` (`[S424]`), holding execution until **both** humans co-sign with Ed25519/ES256 keys.

---

## 2. The 5 Specialized Google ADK Workflows

| # | Agent / Workflow | ADK Topology | Deterministic Tools Invoked | Output Contract |
|---|---|---|---|---|
| **1** | `IntakeExtractionAgent` | `LlmAgent` + `google-genai` Structured JSON + `saaras:v4` (50 trade keyterms) | `lookup_open_orders`, `parse_spoken_indic_check_mg`, `cross_check_scale_reading` | `IntakeDraft` (`order_code`, `stage_code`, `has_lac_or_stone`, `remark_nfc`, `scale_mismatch_warning`; **never** overwrites `ScaleReading`!) |
| **2** | `WeeklyReconcileForensicLoop` | `LoopAgent` (`ForensicInvestigator` → `NeutralityCritic`, `max_iterations=3`) | `get_order_ledger_trace`, `get_karigar_mad_baseline`, `check_scale_calibration_history`, `check_tunch_and_stone_deltas` | Neutral bilingual forensic explanation of variance flags (`OVER_NORM`, `TUNCH_SHORTFALL`) passing `Zero-Unsanctioned-Digit` & `Neutrality` checks |
| **3** | `CrossLingualDisputeMediatorAgent` | `LoopAgent` + `tool_context.request_confirmation()` HITL | `get_order_ledger_trace`, `get_karigar_baseline`, `check_nyara_dust_pool`, `simulate_rework_adjustment`, `propose_mediation_option` | Bounded rework/split candidates in `en` + karigar language, paused on HITL confirmation |
| **4** | `KarigarMunimVoiceAgent` | `LlmAgent` (karigar-scoped read-only tools) + `bulbul:v4-flash` TTS | `list_karigar_multi_shop_balances`, `get_unsettled_kharchi`, `get_vishwakarma_tranche2_progress` | Spoken + text vernacular answer with unambiguous verbalized gram/rupee words (`38 grams 120 milligrams`) |
| **5** | `ComplianceAndTransitAgent` | `SequentialAgent` (`DeadlineScanner` → `StatutoryPacketDrafter`) | `scan_rule55_and_43bh_clocks`, `check_sec194c_and_scale_certs`, `build_transit_pass_payload` | Expiring Rule 55 / `Sec 43B(h)` / LM stamp alerts + **QR Rule 55 Safe-Transit Pass PDF** + **BSA 2023 Sec 63 Certificate PDF** |

---

## 3. Verified Unit Economics (`≤ ₹38 / Active Karigar / Month` Hard Gate)

Calibrated at the official Dec 3, 2026 FBIL/RBI reference rate (`₹92.8649 / USD`, stress-tested at `₹95.00 / USD` `[S436, S447, S482]`):

| Component | Monthly Volume / Active Karigar | Unit Tariff | Monthly Cost (`INR`) |
|---|---|---|---|
| **Sarvam `saaras:v4` STT** (`keyterms` <= 50) | `14 min` (`~56` clips × `15 s`) | `₹0.49 / min` (per-second billing) | **₹6.86** |
| **Sarvam `bulbul:v4-flash` TTS** (`24kHz` Opus + cache hit `65%`) | `3,200` uncached chars | `₹2.00 / 1,000 chars` | **₹6.40** |
| **Gemini 2.5 Flash via ADK / GenAI SDK** (no Manager tax on routine counter ops!) | `48` light turns (`~62k` in / `14k` out tokens, cached system prompts) | `$0.15–$0.30 / 1M` in, `$2.50 / 1M` out | **₹3.22** |
| **On-Device Android AICore / LiteRT-LM / Deterministic Slot Fallback** | Unlimited local balance queries | `₹0.00` | **₹0.00** |
| **TOTAL OPTIMIZED MONTHLY AI SPEND** | **64 voice + agentic interactions** | — | **₹16.48 / mo** *(56.6% below `₹38` cap; uncached stress ceiling `₹31.52 / mo`)* |
