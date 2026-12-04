<div align="center">

<img src="docs/assets/branding/tola-mark.svg" alt="Tola" width="68" />

# Tola

**Two signatures on every gram.**  
*Dual-Signed, Scale-Captured, Voice-Confirmed Gold & Wage Ledger for India's Jewellery Job-Work Supply Chain*

**Tech4Bharat · GAVS Hackathon 2026** (*JanAI Mass Entrepreneurship Challenge*)  
**Theme 2: Jeweltech · Problem Statement PS 2.2 · Track: Agentic AI · TRL-6 Verified**

[Quick Start (`< 2 min`)](#1-quick-start--2-minutes-100-offline-safe) · [Problem & Field Evidence](#2-the-ground-truth-problem-432-primary-sources) · [Polyglot Architecture](#3-unified-polyglot-architecture-adr-0010) · [Order `#14` Walkthrough](#4-product-walkthrough--canonical-order-14) · [Governed Google ADK + Sarvam AI](#5-governed-google-adk--indic-voice-engine) · [Measured Benchmarks](#6-measured-benchmarks--trl-6-proof) · [100-Pilot Kit](#7-100-pilot-field-rollout--unit-economics) · [Documentation Map](MAP.md)

</div>

---

<div align="center">
  <a href="https://youtu.be/CnNJD3p0CYQ" target="_blank" rel="noopener noreferrer">
    <img src="docs/assets/branding/demo-video-banner.png" alt="Tola End-to-End Stage Walkthrough" width="100%" />
  </a>
  <p>
    <em><strong>Live Synchronized Counter + Karigar Walkthrough (`S01` -> `S13`).</strong> Stamped Class II balance capture (`ZPLP-1` Zero-Pan Lock), Sarvam Bengali voice read-back, hardware Ed25519 co-signing, Instant Offline QR CGST Rule 55 Safe-Transit Pass, Google ADK forensic variance mediation, NPCI UPI settlement, and client-side `0.10 ms` Rust WebAssembly chain verification.</em>
  </p>
  <p>
    <a href="docs/00-overview/DEC13_SUBMISSION_ANSWERS.md"><strong>Dec 13 SME Pack</strong></a> ·
    <a href="docs/00-overview/TOLA_Pitch_Deck.pdf"><strong>12-Slide Deck (PDF)</strong></a> ·
    <a href="docs/00-overview/TOLA_Pitch_Deck.pptx"><strong>Editable PPTX</strong></a> ·
    <a href="docs/00-overview/TOLA_100_PILOT_EVIDENCE_DOSSIER.pdf"><strong>TRL-6 Evidence Dossier (PDF)</strong></a> ·
    <a href="docs/assets/video/tola-championship-film.mp4"><strong>Mastered Film (-14 LUFS MP4)</strong></a> ·
    <a href="docs/00-overview/PITCH.md"><strong>50-Question Jury Q&amp;A</strong></a> ·
    <a href="docs/07-business/TOLA_100_Pilot_Unit_Economics.xlsx"><strong>Unit Economics (.xlsx)</strong></a>
  </p>
</div>

---

## 1. Quick Start (`< 2 Minutes`, 100% Offline-Safe)

Tola boots **with zero external API keys** (`AI_FALLBACK_MODE=cached` serves verified Sarvam audio and deterministic ADK tool traces locally).

### Option A — Local Two-Terminal Boot (Fastest for Evaluators)

**Terminal 1 — Start the FastAPI + Google ADK + Statutory PDF Backend (`port 8000`):**
```bash
cd services/ai-adk
pip install -e ".[dev]"
uvicorn tola_api.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Start the Next.js 16.5 + Rust WASM Web Suite (`port 3000`):**
```bash
cd apps/web
npm install --legacy-peer-deps
npm run dev
```

Open these routes immediately in Chrome/Edge:
- **3-Minute Zero-Login Stage Sandbox (`S01` -> `S13`):** [http://localhost:3000/stage](http://localhost:3000/stage)
- **Showcase & Live Browser Rust WASM Tamper Simulator:** [http://localhost:3000/](http://localhost:3000/)
- **Jeweller `< 10s` Counter Console (`4` Wastage Modes + QR Rule 55 Pass):** [http://localhost:3000/jeweller/issue](http://localhost:3000/jeweller/issue)
- **Karigar Greasy-Thumb PWA + IndexedDB Offline Outbox:** [http://localhost:3000/karigar](http://localhost:3000/karigar)
- **Police / GST Squad QR Safe-Transit Verification Portal:** [http://localhost:3000/transit/TP-SHETTY-ORD14-DEMO](http://localhost:3000/transit/TP-SHETTY-ORD14-DEMO)
- **Append-Only Hash-Chain & BSA Sec 63 Certificate Verifier:** [http://localhost:3000/ledger](http://localhost:3000/ledger)

### Option B — Full Polyglot Docker Stack (`Postgres 16 RLS + Go Gateway + Python ADK + Web`)
```bash
cp .env.example .env
docker compose -f infra/docker/docker-compose.yml up --build
```

### Run Every Polyglot Verification Suite Locally
```bash
# 1. Rust Zero-Float Ledger Core, 51,000+ Proptest Fuzzing & CLI Vector Generator
cargo clippy --workspace -- -D warnings
cargo test --workspace --release
cargo run --bin tola-verify-cli -- --help

# 2. Go High-Throughput Sync Gateway, <15ms WS Rooms & 1,000-Pair Burst (-race)
cd services/gateway-go && go test -race -count=1 ./... && cd ../..

# 3. Python Google ADK, 180 Multilingual/Red-Team AI Evals & 12 Hostile-Judge Traps
cd services/ai-adk && ruff check . && pytest -q -m "not live" && cd ../..

# 4. Multi-Make Weighing Balance Protocols & ZPLP-1 Anti-Tare-Fraud Suite
python hardware/emulator/test_hardware_protocols.py -v

# 5. Next.js 16.5 Lint, Strict TypeScript, Vitest & 6 Playwright E2E/WCAG-AA/Chaos Suites
cd apps/web && npm run lint && npx tsc --noEmit && npm test && npx playwright test && cd ../..

# 6. Native Kotlin + Jetpack Compose 1.66 MB Release APK & JUnit4 Suite
cd apps/android && ./gradlew testDebugUnitTest assembleRelease --no-daemon && cd ../..
```

---

## 2. The Ground-Truth Problem (`432` Primary Sources)

India's jewellery manufacturing supply chain relies on **4.5–5.0 million *karigars*** across Avenue Road/Chickpet (Bengaluru), Bowbazar (Kolkata), Zaveri Bazaar (Mumbai), Rajkot, Coimbatore, and Thrissur. Every week, jewellers hand out raw **22K (`916 ‰`) and 18K (`750 ‰`) gold** on informal *kaccha parchis* and WhatsApp notes. Our 432-source field & statutory corpus ([`research/real-world-corpus/`](research/real-world-corpus/08-MASTER-EVIDENCE-AND-CONTRADICTIONS.md)) established five realities generic ERPs miss:

1. **One-Sided Books Wipe Out Artisan Wages:** At `₹1,27,695 / 10g` (`24K` IBJA Dec 2026), a `0.380 g` dispute on a `40.000 g` 22K bangle order equals **`₹5,188`** — erasing the karigar's entire weekly making wage (`₹5,040`). Every incumbent ERP (Marg, Jwelly, Synergics, SoniERP) is owner-side only.
2. **4 Distinct Regional Wastage Grammars:** One percentage formula breaks outside plain bangles. Tola natively signs all 4 real bazaar modes: `PercentOfGross`, `PercentOfFine`, `ExtraTouchPpt` (Zaveri/Rajkot *Fine Hisab*, e.g. `916 + 30 = 946 ‰`), and `SetharamInKind` (Coimbatore/Thrissur zero-cash *seikooli* valued in INR for GST `SAC 9988`). Ambiguous *ratti* (`121.5 mg` vs `182 mg`) is banned.
3. **Police & GST Checkpost Seizures Are the #1 Day-1 Pain:** Informal slips trigger checkpost detentions. Every Tola `ISSUE` generates an **Instant Offline QR-Signed CGST Rule 55 Safe-Transit Pass (`API-24`)** carrying all 9 mandatory Rule 55 fields, live IBJA valuation, and **`Income Tax Sec 132(1)` Proviso stock-in-trade WIP seizure immunity** (*PCIT Indore v. Amit Sharma*, SC 2025), while omitting vehicle numbers per `Rule 138F(2)` anti-heist rules.
4. **Workshop Ergonomics Break Standard Fintech UX:** Polishing compounds (*Red Rouge / lal masala*) cause **`40%` biometric fingerprint failure**, rooms average **`19 Lux`**, blowers hit **`93–100 dBA`**, and `karkhanas` share ₹6,999 2GB-RAM phones. Tola uses `64dp` grease-proof PIN + Android StrongBox/TEE signing, spoken Bulbul read-backs, and a **`1.66 MB` R8-shrunk native APK**.
5. **79% PM Vishwakarma Credit Drop-Off:** Artisans handling `1.5–3.0 kg` of 22K gold/year lack verifiable work records. Tola's consented, revocable **Tier-A Work Passport** gives co-op banks browser-verified Ed25519 custody proof with zero credit scoring (`CICRA` compliant).

---

## 3. Unified Polyglot Architecture (`ADR-0010`)

Tola consolidates a unified production monorepo where **each language owns the exact physics it is best at**, and **AI never touches arithmetic**:

```mermaid
flowchart TB
  subgraph Edge["1. Shop Counter, Karkhana & Public Verifier Edge"]
    Scale["Class II 1mg Balance<br/>Essae · Citizen · Mettler · Contech<br/>ZPLP-1 4-State Zero-Pan Lock"]
    Web["apps/web (Next.js 16.5 · HeroUI v3)<br/>39.6 KB Rust WASM Verifier (0.10 ms)<br/>Three.js 1-Tola Balance · IndexedDB Outbox"]
    Android["apps/android (Kotlin Compose · 1.66 MB APK)<br/>USB-OTG · BLE · CameraX/LiteRT 7-Seg OCR<br/>StrongBox TEE + 64dp Rouge-Proof PIN · Glance"]
  end

  subgraph Core["2. Deterministic Math, Sync & Statutory Services"]
    Rust["crates/tola-ledger-core (Rust 2021)<br/>#![forbid(unsafe_code)] · Zero Floats<br/>i64 mg · ppt · bps · paise · Unicode NFC + JCS<br/>TOLA-ED25519-STRICT · RFC 6962 Merkle Proofs"]
    Go["services/gateway-go (Go 1.24+)<br/><15ms WebSocket Dual-Sign Rooms (API-25)<br/>800 syncs/s Batch Sync · 72h Cooling-Off<br/>Circuit-Broken Reverse Proxy (1ms failover)"]
    Py["services/ai-adk (Python 3.13 · FastAPI)<br/>Google ADK LoopAgent + HITL Confirmation<br/>Zero-Unsanctioned-Digit & 6-Lang Tone Guards<br/>QR Rule 55 Transit PDF & BSA Sec 63 PDF"]
  end

  subgraph DataAI["3. Storage & Speech Providers (asia-south1)"]
    PG[("PostgreSQL 16 + SQLite Sandbox<br/>BEFORE UPDATE/DELETE Immutability Trigger<br/>ENABLE + FORCE Row-Level Security")]
    CloudAI["Google Gemini 2.5 Flash (ADK)<br/>+ Sarvam Saaras v4 STT / Bulbul TTS<br/>(100% Offline Cached Fallback Ready)"]
  end

  Scale -->|"Read-only RS232/BLE/OCR (LM Para 5(3)(vi)(b))"| Web
  Scale --> Android
  Rust -.->|"Compiles to"| Web
  Rust -.->|"JNI Bridge"| Android
  Web <-->|"WS + REST /v1"| Go
  Android <-->|"POST /v1/sync"| Go
  Go <--> PG
  Go <-->|"Circuit Breaker"| Py
  Py <--> CloudAI
  Py --> PG
```

---

## 4. Product Walkthrough & Canonical Order `#14`

All arithmetic across Rust, Go, Python, WebAssembly, and Kotlin is exact 64-bit integer math (`1 g = 1,000 mg`, `22K = 916 ‰`, `2.50% = 250 bps`, `₹1 = 100 paise`):

| Event | Beat | Type | Gross (`mg`) | Fineness (`‰`) | Fine (`mg`) | Invariant & Signatures |
| :---: | :---: | :--- | ---: | :---: | ---: | :--- |
| **`R5`** | `S01`–`S03` | `ISSUE` | `40,000` (`40.000 g`) | `916` | `36,640` | `250 bps` (`1,000 mg`) norm locked; QR Rule 55 Safe-Transit Pass minted; Dual Ed25519. |
| **`R6`** | `S04` | `RETURN` | `38,120` (`38.120 g`) | `916` | `34,918` | Scale reading wins over voice; `IntakeExtractionAgent` tags `REWORK_SOLDER`; Dual Ed25519. |
| **`R7`** | `S04` | `SCRAP` | `500` (`0.500 g`) | `916` | `458` | Returned *katran* (`38,620 mg` total return -> `1,380 mg` actual loss). Dual Ed25519. |
| **`Flag`** | `S05` | `OVER_NORM` | `+380` (`+0.380 g`) | `916` | `+348` | `1,380 mg - 1,000 mg = +380 mg` (`₹5,188` at risk). Neutral EN + BN explanation. |
| **`R8`–`R10`** | `S06`–`S07` | `DISPUTE` -> `ADJUST` | `+130` (`+0.130 g`) | `916` | `+119` | `14-day` dispute pauses `MSMED Sec 43B(h)` clock; co-signed `130 mg` solder credit -> `250 mg` (`229 mg` fine) carried. |
| **`R11`** | `S08`–`S09` | `SETTLEMENT` | `250` (`0.250 g`) | `916` | `229` | Labour `₹4,800` + `5%` `SAC 9988` GST `₹240` = `₹5,040` UPI (`₹0` GST under `Sec 9(4)` if unregistered). |

---

## 5. Governed Google ADK & Indic Voice Engine

Detailed in [`docs/04-ai/AI_SPEC.md`](docs/04-ai/AI_SPEC.md) and [`docs/04-ai/ANDROID_EDGE_AI_SPEC.md`](docs/04-ai/ANDROID_EDGE_AI_SPEC.md):
- **5 Google ADK Workflows (`services/ai-adk/tola_api/ai/adk_agents.py`):** `IntakeExtractionAgent`, `WeeklyReconcileForensicLoop` (`LoopAgent`), `CrossLingualDisputeMediatorAgent` (gated by `tool_context.request_confirmation()` HITL), `KarigarMunimVoiceAgent`, and `ComplianceAndTransitAgent`.
- **Hard Deterministic Armor (`guardrails.py`):**
  1. **5-Script Indic Digit Canonicalizer + Zero-Unsanctioned-Digit Gate:** Normalizes Unicode `NFC`, transliterates Devanagari (`०-९`), Bengali (`০-৯`), Kannada (`೦-೯`), Tamil (`௦-௯`), and Gujarati (`૦-૯`) digits to ASCII, and blocks any LLM output containing a number outside `ledger-core`'s whitelist.
  2. **6-Language Anti-Accusation Filter:** Blocks defamatory terms (`theft`, `chori`, `चोरी`, `চুরি`, `ಕಳ್ಳತನ`, `திருட்டு`, `चोरटा`) across `en`/`hi`/`bn`/`kn`/`ta`/`mr`.
  3. **Spoken Prompt-Injection Armor & PII Redaction:** Redacts phone numbers/GSTINs and flags spoken override commands (`"ignore scale"`, `"credit 50g"`).

---

## 6. Measured Benchmarks & TRL-6 Proof

Every number below was measured on this repository's compiled artifacts (full commands & logs in [`docs/03-engineering/BENCHMARKS_AND_PROOF.md`](docs/03-engineering/BENCHMARKS_AND_PROOF.md) and [`docs/03-engineering/TRL6_VERIFICATION_MATRIX.md`](docs/03-engineering/TRL6_VERIFICATION_MATRIX.md)):

| Engineering Gate | Target Budget | Measured Result | Proof Artifact |
| :--- | :---: | :---: | :--- |
| **Rust WASM Verifier Bundle (gzipped)** | `<= 65.0 KB` | **`39.60 KB`** (`40,553 B`) | `packages/ledger-wasm/tola_ledger_wasm.wasm` |
| **Client-Side Browser WASM Chain Verify** | `<= 5.0 ms` | **`0.10 ms`** | `apps/web/src/components/tola/WasmTamperPlayground.tsx` |
| **Android R8 Release APK Size** | `<= 8.00 MB` | **`1.66 MB`** (`1,742,175 B`) | `apps/android/BENCHMARKS.md` (`79.2%` below cap) |
| **Rust `proptest` Property Fuzzing** | `10,000` cases | **`51,000+` cases (`0` panics)** | `crates/tola-ledger-core/tests/` |
| **Go 100-Shop × 10-Karigar Burst (`1,000` syncs)** | `p95 <= 250 ms` | **`1.25 s` total (`~800/s`, `p95=116 ms`, `6.75 MB` heap)** | `services/gateway-go/internal/server/chaos_and_load_test.go` |
| **Dead AI Upstream Circuit-Breaker Failover** | `<= 50 ms` | **`1.0 ms`** (`0` ledger impact) | `services/gateway-go/internal/server/chaos_and_load_test.go` |
| **180-Case Multilingual + Red-Team AI Suite** | `100%` guard pass | **`180 / 180` (`100.0%`)** | `services/ai-adk/tests/test_180_multilingual_eval.py` |
| **WCAG 2.2 AA (`axe-core`) & `320–1440px` Drift** | `0` violations / `0px` | **`0` Light & Dark violations · `0px` drift · `< 100 ms` 4× CPU INP** | `apps/web/e2e/redline-audit.spec.ts` |
| **Monthly AI + Speech Cost / Active Karigar** | `<= ₹38.00 / mo` | **`₹16.48 / mo`** (`1,648 paise`) | `GET /v1/ai/cost-telemetry` (`~79%` SaaS gross margin) |

---

## 7. 100-Pilot Field Rollout & Unit Economics

Full hardware BOM, DB9 pinouts, JanAI *Doot* vernacular scripts, and cohort economics are in [`docs/07-business/PILOT_100_PLAYBOOK.md`](docs/07-business/PILOT_100_PLAYBOOK.md):
- **Karigar Access:** **`₹0` forever** (PS 2.2 boundary).
- **Jeweller SaaS:** `₹299/mo` Starter (`<= 3` karigars), **`₹99/active karigar/mo`** Growth (`~79.1%` gross margin at `₹16.48` AI COGS), `₹1,499/mo` Showroom Pro cap.
- **Counter Hardware Kit (`₹240`):** Read-only FTDI USB-to-RS232 + USB-C OTG cable compliant with *Legal Metrology Rules 2011, 7th Schedule, Heading A, Para 5(3)(vi)(b)* (plus `₹80` acrylic CameraX OCR stand for portless scales).
- **Co-op Bank / FIU Pull:** `₹150` flat data pull fee per consented Work Passport (never loan-linked; `0` credit score).

---

## 8. Repository Layout & Documentation Index

See [**MAP.md**](MAP.md) for the complete 60+ file index across `crates/`, `services/`, `apps/`, `hardware/`, `infra/`, `research/`, and `docs/00-overview`..`docs/08-project`.

## 9. License

Licensed under the **MIT License** — see [`LICENSE`](LICENSE).
