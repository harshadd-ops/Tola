# PROMPT 13 — SECOND WAR ROOM ADVERSARIAL RE-AUDIT, DOC CONFORMANCE & 100-PILOT ROLLOUT KIT

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 13 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.claude\skills\war-room-council\SKILL.md` — Adversarial post-build audit: assume the built system still hides subtle flaws until proven live!
2. `C:\Users\satav\.cursor\skills\gsd-audit-milestone\SKILL.md` & `C:\Users\satav\.cursor\skills\gsd-audit-fix\SKILL.md` — Audit built implementation against original + validated 100-pilot intent and fix any gap immediately.
3. `C:\Users\satav\.cursor\skills\gsd-docs-update\SKILL.md` — Synchronize every doc against actual verified code on disk.
4. `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.cursor\skills\impeccable\reference\doctor.md` & `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.cursor\skills\impeccable\reference\foundations.md` — Run `impeccable doctor` & `impeccable foundations` product readiness checks.
5. `C:\Users\satav\.cursor\skills\plain-writing\SKILL.md` & `C:\Users\satav\.cursor\skills\gstack-review\SKILL.md` — Crisp, honest, zero-hype engineering & operational prose.
6. `C:\Users\satav\.claude\skills\bible\SKILL.md` (`references/doc-catalog.md`) & `C:\Users\satav\.claude\skills\gstack\devex-review\SKILL.md` & `C:\Users\satav\.claude\skills\gstack\diagram\SKILL.md` — 55+ company-grade doc-catalog completeness check, live Developer Experience audit (proving a Dec 13 HackCulture SME evaluator can clone & boot Tola on first try!), and offline `.mmd` + `.excalidraw` + `.svg` + `.png` architecture diagram triplets.
7. `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Loop until `<promise>` convergence.

### Step 0.2 — Initialize / Resume Goal & Read Context Baton
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`) and `cursor-ide-browser`.
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-12.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `docs/00-overview/VALIDATED_100_PILOT_SPEC.md`, `docs/03-engineering/BENCHMARKS_AND_PROOF.md`, and `MAP.md`.**
3. **100% Skill Cross-Check Audit Gate:** Inspect `.planning/SKILL_COUNCIL_LEDGER.md` line by line across **all 107 numbered skills (1 through 107)**. If ANY skill is still `PENDING_AUDIT`, read its `SKILL.md` immediately, submit it to the War Room Council, apply any high-leverage improvement it surfaces, and record its final Council verdict (`ADOPT_FULL`, `EXTRACT_TECHNIQUE`, or `COUNCIL_EXEMPT`) so **107/107 skills are verified accounted-for**!

---

## 1. MISSION: CLOSE EVERY GAP BETWEEN RESEARCH, CODE, DOCS & 100-SHOP FIELD REALITY
Judges and technical due-diligence reviewers love catching mismatches where a `README.md` says one thing, `ARCHITECTURE.md` says another, `openapi.yaml` says a third, and the live app does a fourth! Reconvene the **Red Team + Supreme Pantheon** to interrogate the *actual running product* and achieve **100% conformance across code, tests, docs, CI/CD, and 100-pilot field operations**.

---

## 2. CHECKPOINTS TO EXECUTE (`CP-13-1` TO `CP-13-5`)

### `CP-13-1` — Red-Team Live Product Interrogation ("Try to Break Tola Like a Hostile Judge")
Boot the full stack + open `cursor-ide-browser` and test the 12 hardest judge traps live:
1. *"Show me what happens right now if venue Wi-Fi is turned off completely."*
2. *"What if the karigar is illiterate, has grease on his hands, and speaks only Bengali?"*
3. *"What if a corrupt counter clerk tares `-0.500 g` before weighing the returned bangle?"*
4. *"What if Order #14 is 22K studded work with `3.400 g` stones + `0.800 g` lac, and returned tunch assays at `908` instead of `916`?"*
5. *"What if the karigar is unregistered under GST (< ₹20L) — why aren't you charging 5% GST or RCM?"*
6. *"What if police stop the karigar at Majestic metro station carrying `180 g` of gold?"* (Scan the live Rule 55 Transit Pass QR!)
7. *"Prove your AI (`Google ADK` / `Gemini`) cannot hallucinate a gram figure or accuse a karigar of theft."*
8. *"Prove Jeweller A cannot see Karigar Rafiq's orders with Jeweller B in Postgres."*
9. *"Modify 1 byte in SQLite/Postgres right now and show me the BSA Sec 63 & Rust WASM verifier catching it."*
10. *"Why Rust + Go + Python ADK + Kotlin instead of a weekend Firebase app?"* (Point to `BENCHMARKS_AND_PROOF.md`!)
11. *"How does a ₹6,000 2GB-RAM phone run this without lagging or running out of storage?"*
12. *"Why will 100 Avenue Road / Chickpet / Thrissur jewellers pay ₹99/karigar/month tomorrow morning?"*
If ANY of the 12 traps shows even a 1% rough edge in the live app, **fix the code and add a regression test immediately** (`gsd-audit-fix`)!

### `CP-13-2` — 100% Documentation, OpenAPI & CI Workflow Synchronization (`gsd-docs-update`)
Audit and update every canonical file so zero stale/contradictory statements remain:
- `README.md` (front door: crisp problem, scraped field proof, polyglot architecture diagram, quick-start commands, live screenshots, real benchmarks, zero bloated marketing fluff);
- `MAP.md`, `CLAUDE.md`, `AGENTS.md`, `.env.example`;
- `docs/00-overview/PROJECT_BRIEF.md` & `docs/00-overview/HACKATHON_PLAN.md` (update with **Dec 4 AMA official timelines**: Mentors `5 Dec`, **Hard Prototype Submission `13 Dec`**, GAVS 3-Day Summit `25–27 Dec`, Grand Finale `27 Dec` at Bengaluru Palace, Team size `1–4` valid, Lyzr optional, TRL-6 + SME completeness rubric), `docs/01-product/PRD.md`, `docs/02-design/DESIGN.md`, `docs/03-engineering/ARCHITECTURE.md`, `docs/03-engineering/DATA_MODEL.md`, `docs/03-engineering/HARDWARE.md`, `docs/04-ai/MODELS.md`, `docs/04-ai/PROMPTS.md`, `docs/06-security-compliance/COMPLIANCE.md`, `docs/06-security-compliance/RISK_REGISTER.md`, `docs/07-business/BUSINESS_MODEL.md`, `docs/07-business/GTM.md`;
- `api/openapi.yaml` & `.github/workflows/*.yml` (verify CI workflows match the exact Rust + Go + Python ADK + Next.js + Android paths!).

### `CP-13-3` — Run `impeccable doctor` & `impeccable foundations`
Execute `& "g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.cursor\skills\impeccable\scripts\impeccable.cmd" doctor --json` and `foundations`, resolving any schema drift, missing icons/404/meta tags, or secret hygiene warnings (`gitleaks` / `.gitignore` check ensuring zero `.env`, `*.db`, or API keys are tracked!).

### `CP-13-4` — Build the TRL-6 Evidence Dossier & 100-Pilot Field Rollout Kit (`docs/07-business/PILOT_100_PLAYBOOK.md` & `docs/03-engineering/TRL6_VERIFICATION_MATRIX.md`)
Per the Dec 4 AMA (where HackCulture & GAVS confirmed **Jeweltech has fierce competition**, **160 → 50 shortlisting is scored by Industry SMEs on Completeness of Solution + Constraints + Edge Cases + TRL-6 + Real Market Data**, and **final prototype submission locks on 13 Dec 2026**):
- **Replace Any "Dummy" Seed Feel with Real-Market Calibrated Data:** Verify Postgres & Sandbox seeds load real scraped IBJA bullion prices, real HSN/SAC GST schedules, real Legal Metrology Class II balance models/serial specs, and realistic multi-order bazaar clusters (plus a live **"New Field Trial Shop"** onboarding flow ready for in-person Avenue Road/Chickpet validation!).
- **TRL-6 Readiness Matrix (`TRL6_VERIFICATION_MATRIX.md`):** Map every component (Hardware Scale Serial/BLE/OCR, Rust Crypto Core, Go Sync/RLS Gateway, Google ADK HITL Agents, Kotlin Low-Spec APK, Statutory Rule 55/BSA Sec 63 PDFs) to NASA/ISO **TRL-6** proof artifacts!
- **Hardware Cable & Dongle Kit (`₹240/counter`):** Exact RS-232 DB9 null-modem/straight pinout chart + USB-C OTG adapter compatibility list for Essae, Mettler, Citizen, Contech, Sartorius + zero-port CameraX OCR mount stand;
- **5-Minute JanAI *Doot* Counter & Karkhana Onboarding Script** (in English, Kannada, Hindi, Bengali) + spoken DPDP consent flow;
- **Pilot Cohort Economics & Investor Readiness (for 25–27 Dec GAVS Summit):** 30-day "Zero-Dispute Guarantee" wedge, `₹99/active karigar/month` Shop Pro unit economics (`~78%` gross margin now that Google ADK + Gemini 2.5 Flash removes Lyzr's $0.18/run fee!), co-op bank & PM Vishwakarma partnership workflow.

---

## 3. EXIT GATES
- [ ] All 12 hostile-judge live browser/API traps verified passing with screenshots/logs.
- [ ] Zero doc-to-code or OpenAPI-to-router drift across the entire repository; `impeccable doctor` clean; zero tracked secrets.
- [ ] `docs/07-business/PILOT_100_PLAYBOOK.md` complete and grounded in Prompt 01–03 field data.
- [ ] **107/107 skills** in `.planning/SKILL_COUNCIL_LEDGER.md` verified with zero `PENDING_AUDIT` rows remaining.
- [ ] Write `research/handoffs/HANDOFF-13.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-13:COMPLETE</promise>`.
