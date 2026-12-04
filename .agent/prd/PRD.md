# Tola — Enterprise Workflow, Compliance & Agentic Upgrade PRD

Derived from the **War Room Council Validation** ([research-report.md](file:///g:/HACKATHON_PROJECTS/TECH4BHARAT_GAVS_TOLA/.war-room/tola-enterprise-validation/research-report.md)) and the **Live Browser QA Audit**.

## Core Objectives
1. **Shop-Floor Realism (`ledger-core` + Operational APIs):** Support *tunch* (returned fineness assay), *stone/lac* net weight deductions, *kharchi* cash advances, *nyara/bhuka* dust recovery (`DUST_CREDIT`), partial returns, karigar `REJECT` workflows, and multi-karigar/multi-shop ledgers — all in exact 64-bit integer milligrams & paise.
2. **Verified Indian Statutory Compliance:**
   - **CGST Sec 143 / Rule 55 / Rule 46 / Sec 9(4) / ITC-04:** Distinguish unregistered vs GST-registered karigars (no fake 5% GST / RCM on unregistered artisans), dynamic Rule 55 challan serials, HSN `7108`/`7113`, taxable gold value (`Rule 55(1)(c)`), and annual/half-yearly ITC-04 tracking.
   - **Income Tax Sec 194C & MSMED Sec 43B(h):** Deterministic TDS preview & 45-day MSME due-date tracking.
   - **Legal Metrology Act 2009:** Persist `ScaleDevice` (`E-18`) with Class I/II `1 mg` readability, verification certificate ref & annual expiry warning.
   - **DPDP Act 2023 + Rules 2025:** Persist `ConsentRecord` (`E-15`) for granular purposes `C1–C4` with Bengali/English notice & 1-tap withdrawal.
   - **Bharatiya Sakshya Adhiniyam (BSA) 2023 Sec 63:** Generate downloadable Part A/B Schedule Integrity Certificate with SHA-256 chain hashes & device metadata.
   - **PM Vishwakarma Tranche 2:** Surface verified UPI digital wage transaction count for `vishwakarma_id` artisans.
3. **Genuine Autonomous Agent (`google-adk`):** Replace single-shot prompt templates for complex disputes and multi-shop karigar queries with a real Google ADK `LoopAgent` / `LlmAgent` calling deterministic `ledger-core` tools + `tool_context.request_confirmation()` HITL gate + `E-19 AiTrace` audit log + cached fallback.
4. **Live Counter & Karigar Apps + Zero UI/A11y Regressions:**
   - Replace the 4 redirect stubs (`/jeweller/issue`, `/jeweller/returns`, `/jeweller/reconcile`, `/karigar/passport`) with real operational screens.
   - Upgrade `/karigar` into a full multi-shop mobile workspace (while preserving `/stage` live mirror).
   - Fix all 14 stage/explore UI defects (`DEF-01`–`DEF-14`), `NET-01` (`/favicon.ico`), and `A11Y-01`–`04` (WCAG AA contrast, progressbar value, label mismatch, scroll reveal), while keeping all 13 stage beats (`S01`–`S13`) and existing tests 100% green.
