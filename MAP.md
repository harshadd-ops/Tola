# MAP: How to Find Anything in Tola (Unified Polyglot Monorepo)
> Project: Tola · Status: TRL-6 Sovereign Production Layout (`ADR-0010`) · Updated: `2026-12-04`

## 1. Directory Tree
```text
TECH4BHARAT_GAVS_TOLA/
├─ README.md · MAP.md · CLAUDE.md · AGENTS.md · Cargo.toml
├─ api/openapi.yaml                  Single OpenAPI 3.1 contract (API-01..API-25)
├─ crates/
│  └─ tola-ledger-core/              Rust (#![deny(clippy::float_arithmetic)]) -> WASM, Android JNI, PyO3/FFI
├─ services/
│  ├─ gateway-go/                    Go 1.24+ <15ms WebSocket Dual-Sign Rooms, Offline Sync, Outbox, Postgres RLS
│  └─ ai-adk/                        Python 3.12+ Google ADK 2.15 + GenAI + Sarvam + QR Rule 55 & BSA Sec 63 PDFs
├─ apps/
│  ├─ web/                           Next.js 16 + HeroUI v3 + Tailwind 4 + Rust WASM + Three.js + GSAP
│  └─ android/                       Native Kotlin + Jetpack Compose (<8 MB APK) + USB/BLE/LiteRT OCR + Glance
├─ packages/
│  └─ ledger-wasm/                   Zero-dependency WebAssembly package (39.6 KB gzipped) built from crates/tola-ledger-core
├─ hardware/
│  ├─ bench-rig-esp32/               ESP32-S3 + HX711 bench_rig_v2.ino (USB CDC + BLE NUS + HMAC attestation)
│  └─ emulator/                      Zero-float multi-make parser, ZPLP-1 Zero-Pan guard & replay curves
├─ infra/
│  ├─ migrations/                    0001_initial_ledger_rls.sql (Postgres 16 append-only triggers + FORCE RLS)
│  ├─ docker/docker-compose.yml      Postgres 16, Redis 7, gateway-go, ai-adk, web
│  └─ terraform/main.tf              GCP asia-south1 Cloud Run + Cloud SQL + KMS + CERT-In 400d sink
├─ seed/                             Canonical Order #14 story.json, pre-baked Sarvam audio/ & ai-cache/
├─ video/tola-film/                  Remotion 4.0.524 multi-voice Championship Film source, capture.mjs & voiceover.json
├─ scripts/                          verify_championship_ready.ps1, build_tola_pitch_deck.py, build_unit_economics_xlsx.py
├─ tests/vectors/                    Cross-language canonical-vectors.json & chain_v2.json
├─ .github/workflows/                polyglot-ci.yml (Rust + Go -race + Python 180-eval + Web + Android) + dependabot.yml
├─ research/
│  ├─ real-world-corpus/             432 verified URLs (sources.jsonl), 01..08 corpus, real-market-reference-data.json
│  └─ handoffs/                      Deterministic cross-prompt handoffs (HANDOFF-01..14)
└─ docs/
   ├─ assets/                        Retina screenshots/ (2x/3x), architecture/ (.mmd+.excalidraw+.svg+.png), video/ (-14 LUFS MP4 + loop)
   ├─ 00-overview/                   PROJECT_BRIEF, VALIDATED_100_PILOT_SPEC, DEC13_SUBMISSION_ANSWERS, TOLA_Pitch_Deck (.pptx/.pdf), TOLA_100_PILOT_EVIDENCE_DOSSIER (.pdf), PITCH (50 Q&As)
   ├─ 01-product/                    PRD, PERSONAS, USER_JOURNEYS, USER_STORIES, FEATURES, COMPETITIVE_ANALYSIS
   ├─ 02-design/                     DESIGN, DESIGN_SYSTEM, UI_SPEC, ACCESSIBILITY, LOCALIZATION
   ├─ 03-engineering/                ARCHITECTURE, HARDWARE, DATA_MODEL, API_SPEC, BENCHMARKS_AND_PROOF, TRL6_VERIFICATION_MATRIX, adr/ADR-0001..0010
   ├─ 04-ai/                         AI_SPEC, ANDROID_EDGE_AI_SPEC, MODELS, PROMPTS, AI_EVALS, DATA_PIPELINE, RESPONSIBLE_AI
   ├─ 05-ops/                        CICD, DEPLOYMENT, INFRASTRUCTURE, OBSERVABILITY, RUNBOOK, COST, PERFORMANCE
   ├─ 06-security-compliance/        SECURITY_ARCHITECTURE, THREAT_MODEL, PRIVACY, COMPLIANCE, RISK_REGISTER
   ├─ 07-business/                   PILOT_100_PLAYBOOK, TOLA_100_Pilot_Unit_Economics.xlsx, BUSINESS_MODEL, GTM, FINANCIALS, IMPACT
   └─ 08-project/                    BACKLOG, TEAM, GLOSSARY
```

## 2. Quick Lookup
| Question | Go To |
|---|---|
| Locked TRL-6 equations, 4 WastageModes & statutory ceilings? | [VALIDATED_100_PILOT_SPEC](docs/00-overview/VALIDATED_100_PILOT_SPEC.md) |
| Why Rust + Go + Python ADK + Kotlin + Next.js? | [ADR-0010](docs/03-engineering/adr/ADR-0010-unified-polyglot-production-architecture.md) |
| Weighing balances, Legal Metrology 7th Schedule & `ZPLP-1`? | [HARDWARE](docs/03-engineering/HARDWARE.md) · `hardware/` |
| PostgreSQL 16 immutability triggers & cross-shop RLS? | `infra/migrations/0001_initial_ledger_rls.sql` |
| 432 real-world scraped sources & IBJA/BIS market data? | `research/real-world-corpus/08-MASTER-EVIDENCE-AND-CONTRADICTIONS.md` |
| 3-minute stage story numbers (`Order #14`)? | [DEMO_SPEC](docs/00-overview/DEMO_SPEC.md) · `seed/story.json` |
