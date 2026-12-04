# Tola — Unified 100-Pilot Polyglot Platform (`PROJECT.md`)

- **Tagline:** *Two signatures on every gram.* (तोला · তোলা · ತೊಲ)
- **Competition:** Tech4Bharat · GAVS Hackathon 2026 — Theme 2 Jeweltech, **PS 2.2** (Agentic AI)
- **Deadlines:** **13 Dec 2026** HackCulture Final Prototype Lock (`160 → 50` TRL-6 cut) · **27 Dec 2026** Bangalore Palace Finale
- **Architecture (`ADR-0010`):**
  1. `crates/tola-ledger-core` (Rust `#![deny(clippy::float_arithmetic)]` → WASM + Android JNI + PyO3/FFI)
  2. `services/gateway-go` (Go 1.24+ `< 15 ms` WebSocket dual-sign rooms + offline batch sync + Postgres 16 RLS)
  3. `services/ai-adk` (Python 3.12+ `google-adk 2.15` + `google-genai` + `sarvamai` + QR Rule 55 & BSA Sec 63 PDFs)
  4. `apps/web` (Next.js 16 + React 19 + HeroUI v3 + Tailwind v4 + Rust WASM + Three.js + GSAP)
  5. `apps/android` (Native Kotlin + Jetpack Compose `< 8 MB` APK + `UsbManager` + BLE + `CameraX/LiteRT` 7-seg OCR + `Glance` + Edge AI)
  6. `hardware/` (`ESP32-S3 + HX711` `bench_rig_v2.ino` + Multi-make `ZPLP-1` emulator)
