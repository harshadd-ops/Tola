# Changelog

All notable changes to **Tola** are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [1.0.0-trl6] - 2026-12-04

### Added
- **432-Source Field, Statutory & Hardware Corpus (`research/real-world-corpus/`):** Verified primary evidence across IBJA Dec 2026 rates, Legal Metrology Rules 2011 7th Sched. Para `5(3)(vi)(b)`, CGST Sec 143 / Rule 55 / Rule 138F(2) / Sec 9(4) / HSN 7112, Income Tax Sec 132(1) / Sec 194C / Sec 43B(h), NPCI `OC-185B`, DPDP Act 2023, BSA 2023 Sec 63, and PM Vishwakarma.
- **Unified Polyglot Monorepo (`ADR-0010`):**
  - `crates/tola-ledger-core`, `crates/tola-ledger-wasm` (`39.60 KB` gzipped, `0.10 ms` browser verify), `crates/tola-ledger-jni` (`catch_unwind` + array bounds), and `tola-verify-cli` (`#![forbid(unsafe_code)]`, `#![deny(clippy::float_arithmetic)]`, `51,000+` `proptest` fuzz cases, 4 regional `WastageMode` variants, Unicode `NFC` + RFC 8785 JCS + `TOLA-ED25519-STRICT` + RFC 6962 Merkle proofs).
  - `services/gateway-go`: `< 15 ms` WebSocket dual-sign counter rooms (`API-25`), `800 syncs/s` idempotent batch sync (`POST /v1/sync`), `72h` new-device cooling-off, `1.0 ms` circuit-breaker failover, and PostgreSQL 16 append-only triggers + `ENABLE/FORCE ROW LEVEL SECURITY` (`infra/migrations/0001_initial_ledger_rls.sql`).
  - `services/ai-adk`: 5-agent Google ADK (`google-adk`) + Gemini 2.5 Flash + Sarvam (`Saaras v4` + `Bulbul`) engine (`₹16.48 / active karigar / month`), 5-script Indic numeral & 6-language anti-accusation guardrails (`180/180` multilingual & prompt-injection evals, `12/12` hostile-judge traps), Instant Offline QR CGST Rule 55 Safe-Transit Pass (`API-24`), and BSA 2023 Sec 63 Certificate PDF.
  - `apps/web`: Next.js `16.5.0` + React 19 + HeroUI v3 + Tailwind v4 + Three.js 1-Tola Balance & Prism + GSAP + IndexedDB offline outbox with Obsidian Dark Vault NeoPOP & Alabaster Light themes (`0` WCAG 2.2 AA `axe-core` violations in Light & Dark, `0 px` horizontal drift `320–1440px`, `< 100 ms` 4× CPU INP).
  - `apps/android`: Native Kotlin + Jetpack Compose low-spec app (`1.73 MB` R8-shrunk APK for ₹6,999 2GB-RAM phones) with Dark Vault NeoPOP UI, `64dp` grease-proof PIN + StrongBox key switcher, `ZPLP-1` Zero-Pan state machine, WAL SQLite outbox with update/delete immutability triggers, `ZeroUnsanctionedDigitGuard`, adaptive vector launcher icon, and Jetpack Glance home-screen widget.
  - `hardware/`: ESP32-S3 + HX711 bench rig (`bench_rig_v2.ino`) and multi-make zero-float balance parser (`Essae`, `Citizen`, `Mettler`, `Sartorius`, `Contech`).
  - `video/tola-film/`: Remotion `4.0.524` Championship Film (`docs/assets/video/tola-championship-film.mp4`, two-pass `-14.0 LUFS` master, multi-voice Whisper-verified narration + Sarvam Bengali read-backs + real `@2x` UI captures) and seamless counter-to-karigar loop (`tola-dual-sign-loop.mp4` / `.gif`).
  - **Championship Submission Package:** 12-slide `TOLA_Pitch_Deck.pptx` & `.pdf`, `TOLA_100_PILOT_EVIDENCE_DOSSIER.pdf`, `DEC13_SUBMISSION_ANSWERS.md`, `PITCH.md` (50-question hostile Jury Q&A), `PILOT_100_PLAYBOOK.md`, and dynamic `TOLA_100_Pilot_Unit_Economics.xlsx` (`79.1%` Growth SaaS gross margin).
  - MIT `LICENSE`, TolaMark balance-beam branding, Order `#14` fine-gold return/scrap/rework assertions, Work Passport `194.000 g` formatting tests, and S01..S13 five-chapter stage rail partition tests.

### Removed
- Purged legacy duplicate `implementation/demo` and `implementation/scalable` wrappers in favor of the unified root monorepo (`0` lost assets).

## [0.1.0] - 2026-10-20

### Added
- Initial project specification (`docs/`), `api/openapi.yaml`, and canonical Order `#14` seed vectors.
