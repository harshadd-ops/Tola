# CLAUDE.md: instructions for AI coding agents

## Project summary
**Tola** (*Two signatures on every gram*) is a unified polyglot gold job-work ledger that both the jeweller and the karigar cryptographically sign.
- Weight comes from a stamped balance via `ZPLP-1` Zero-Pan Lock (`serial`, `ble`, `display_ocr` LiteRT 7-segment, or labelled sandbox simulator) — never from typing or ASR.
- The karigar hears every entry spoken back in his own language (Sarvam Bulbul TTS) and co-signs with hardware-backed Ed25519 / ES25519 keys.
- Events are append-only, Unicode `NFC` + RFC 8785 JCS canonicalized, SHA-256 hash-chained, and anchored by C2SP Merkle checkpoints (`E-17`).
- Every `ISSUE` generates an **Instant Offline QR-Signed CGST Rule 55 Safe-Transit Pass (`API-24`)**.
- **Google ADK (`google-adk`) + Google GenAI SDK (`google-genai`) + Sarvam (`sarvamai`)** (+ optional Lyzr adapter) power cross-lingual intake, forensic `LoopAgent` variance mediation, and the Karigar *Munim* — strictly behind `request_confirmation()` HITL & Zero-Unsanctioned-Digit guardrails.

Hackathon: Tech4Bharat · GAVS 2026, PS 2.2 (Jeweltech, Agentic AI).
**Sources of truth:** [docs/00-overview/PROJECT_BRIEF.md](docs/00-overview/PROJECT_BRIEF.md) & [docs/00-overview/VALIDATED_100_PILOT_SPEC.md](docs/00-overview/VALIDATED_100_PILOT_SPEC.md).

## Unified Polyglot Monorepo Layout (`ADR-0010`)
- `crates/tola-ledger-core/` — **Rust** (`#![deny(clippy::float_arithmetic)]`) single mathematical & cryptographic source of truth → compiles to WASM (`packages/ledger-wasm`), Android JNI (`apps/android`), and PyO3/FFI.
- `services/gateway-go/` — **Go 1.24+** edge API, `< 15 ms` WebSocket dual-sign live rooms (`API-25`), idempotent offline sync (`API-18`), outbox worker, and Postgres 16 RLS (`pgx/v5`).
- `services/ai-adk/` — **Python 3.12+** `google-adk` + `google-genai` + `sarvamai` + statutory PDFs (QR Rule 55 Safe-Transit Pass & BSA 2023 Sec 63 Certificate) + deterministic `/stage` sandbox API.
- `apps/web/` — **Next.js 16 + React 19 + HeroUI v3 + Tailwind 4 + Rust WASM + Three.js + GSAP** (Landing, `/stage` 3-min zero-login sandbox, `/jeweller/*` `< 10 s` Console, `/karigar/*` Offline PWA, `/passport/*` & `/ledger` WASM Verifiers).
- `apps/android/` — **Native Kotlin + Jetpack Compose (`< 8 MB` APK)** for `₹6,999` 2GB-RAM phones (`UsbManager` OTG, BLE NUS, `CameraX 1.7 + LiteRT 2.3` 7-seg OCR, `StrongBox`/`TEE` + `64dp` grease-proof PIN, `Glance` widget, Edge AI).
- `hardware/` — `bench-rig-esp32/bench_rig_v2.ino` + `emulator/` multi-make `ZPLP-1` simulator.
- `infra/` — `migrations/0001_initial_ledger_rls.sql` (Postgres 16 append-only triggers & RLS), `docker/docker-compose.yml`, `terraform/main.tf` (`asia-south1`).

## Commands
| Layer | Build / Lint / Test |
|---|---|
| Rust Core | `cargo test --workspace && cargo clippy --workspace -- -D warnings` |
| Go Gateway | `cd services/gateway-go && go test -race ./... && go build ./...` |
| Python ADK & API | `cd services/ai-adk && pytest -q && ruff check .` |
| Next.js Web | `cd apps/web && npm run lint && npm run typecheck && npm test && npm run build && npm run e2e` |
| Hardware | `python hardware/emulator/test_hardware_protocols.py -v` |
| Full Stack | `docker compose -f infra/docker/docker-compose.yml up --build` |

Fixed local ports: web **3000**, ai-adk/api **8000**, gateway-go **8080**.

## Non-Negotiable Laws
- ✅ Store all weights as **integer milligrams (`mg`)**, fineness in `ppt` (`‰`), wastage/tax in `bps`, money in `paise`.
- ✅ Normalize strings to **Unicode `NFC`** before RFC 8785 JCS hashing; verify Ed25519 under `TOLA-ED25519-STRICT` (`{ zip215: false }`).
- ✅ Keep `/stage` zero-login for instant 3-minute stage judging while enforcing full OTP/Keystore/RLS auth on pilot routes.
- ❌ Never let an LLM compute or alter any weight, fineness, wastage, tax, or rupee figure.
- ❌ Never claim gold purity from a photo. ❌ No credit scoring (`CICRA` safe). ❌ No blockchain. ❌ No `GPL`/`AGPL` dependencies. ❌ Never use Sarvam's proprietary fonts (`Matter`, `Season Mix`) or logo.
