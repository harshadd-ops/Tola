# Tola — 100-Pilot Field Evidence, Statutory & Polyglot Engineering Dossier

> **Submission Artifact:** Tech4Bharat · GAVS Hackathon 2026 · Theme 2: Jeweltech (`PS 2.2`, Agentic AI)  
> **Readiness Level:** **TRL-6 Verified** (*System prototype demonstrated in realistic operational environment*)  
> **Primary Evidence Corpus:** `432` verified URLs (`research/real-world-corpus/sources.jsonl`, `S101`–`S618`)

---

## 1. Executive Summary: Why Generic Jewellery ERPs Fail on the Shop Floor

Across India's jewellery clusters (Avenue Road & Chickpet in Bengaluru, Bowbazar in Kolkata, Zaveri Bazaar in Mumbai, Rajkot, Coimbatore, and Thrissur), **4.5–5.0 million *karigars*** hold `₹4–5 lakh` of 22K/18K gold at a time on unilateral paper *parchis* and WhatsApp voice notes `[S101, S150]`. Every existing jewellery ERP (Marg, Jwelly, Online Munim, Synergics, SoniERP) is **single-sided**: the shop owner controls a mutable SQL database, while the artisan never signs an entry or holds an uneditable copy.

At **IBJA's Dec 3, 2026 wholesale rate (`₹1,27,695 / 10g` 999 fine; `₹1,16,969 / 10g` 916 22K)** `[S509]`, a single `0.380 g` wastage dispute on a `40.000 g` bangle order equals **`₹5,188`** — wiping out an artisan's entire weekly making wage (`₹5,040`).

**Tola (*"Two signatures on every gram"*)** solves this end-to-end:
1. **Scale-Locked Integer Milligrams (`ZPLP-1`):** Weight comes directly from a stamped Class II `1 mg` balance (`Essae`, `Citizen`, `Mettler`, `Sartorius`, `Contech`) with a **4-state Zero-Pan Lock** blocking pre-tared `-0.500 g` fraud, fan drafts, and warm-gold convection lift.
2. **Spoken Vernacular Read-Back + Rouge-Proof Co-Sign:** Sarvam `Bulbul` reads every weight and wastage norm back in Bengali, Hindi, Kannada, Marathi, or Tamil before unlocking a `64dp` grease-proof PIN + StrongBox/Ed25519 signature (`40%` biometric failure from Red Rouge polishing compound `[S142]`).
3. **Instant Offline QR CGST Rule 55 Safe-Transit Pass (`API-24`):** Minted at `ISSUE` with all 9 Rule 55 fields, live IBJA valuation, and `Income Tax Sec 132(1)` Proviso WIP seizure immunity (*PCIT Indore v. Amit Sharma*, SC 2025 `[S307]`).
4. **Governed Google ADK Multi-Agent Engine (`0` AI Math):** `crates/tola-ledger-core` (Rust `#![forbid(unsafe_code)]`, `#![deny(clippy::float_arithmetic)]`) owns 100% of arithmetic; **Google ADK (`LoopAgent` + `request_confirmation()` HITL)** mediates variances neutrally with `100%` (`180/180`) Zero-Unsanctioned-Digit accuracy at **`₹16.48 / active karigar / month`**.
5. **Consented Tier-A Work Passport:** Converts dual-signed custody history into browser-verifiable (`0.10 ms` Rust WASM) collateral proof for `5%` **PM Vishwakarma** (`₹1L–₹2L`) and co-op bank credit (`79%` scheme drop-off today `[S333]`), with `0` credit scoring (`CICRA` safe).

---

## 2. Key Field & Statutory Discoveries (`432`-Source Corpus)

| Discovery ID | Ground Reality Discovered in Field & Primary Law | Engineering & Product Solution Built in Tola |
| :--- | :--- | :--- |
| **`C-01` · 4 Regional Wastage Modes** | Plain `% of gross` fails in Zaveri/Rajkot (*Extra Touch* `916+30=946‰` `[S150]`) and Coimbatore/Thrissur (*Setharam* in-kind retained gold `[S291]`). *Ratti* varies `121.5 mg` vs `182 mg` `[S606]`. | `WastageMode` enum (`PercentOfGross`, `PercentOfFine`, `ExtraTouchPpt`, `SetharamInKind`) in Rust/Python/Web; *ratti* storage banned (`1 ct = 200 mg`). |
| **`C-02` · Transit Seizure Shield** | Police & GST Mobile Squads detain artisans carrying unmarked gold; displaying vehicle plates leaks bullion routes (`Rule 138F(2)` GoM `[S294]`); Kerala mandates `>= ₹10L` `Part-A` `[S296]`. | `API-24` QR-Signed CGST Rule 55 Pass + `/transit/[token]` portal + `IT Sec 132(1)` WIP notice + automatic Kerala `>= ₹10L` flag. |
| **`C-03` · Workshop Ergonomics** | `19 Lux` rooms `[S105]`, `93–100 dBA` blowers `[S141]`, `40%` Red Rouge fingerprint failure `[S142]`, shared *karkhana* ₹6,999 2GB-RAM phones. | Hallmark Obsidian (`#0b0c0f`) dark mode, `64dp` PIN + StrongBox key switcher (`E-16`), `72h` new-device cooling-off, **`1.66 MB` R8 APK**. |
| **`C-04` · Tax, MSMED & UPI Caps** | `SAC 9988` is `5%` if GST-registered vs `0%` (`Sec 9(4)` no RCM) if unregistered; `HSN 7112` *nyara* is `3%` `[S288]`; `NPCI OC-185B` (`15.09.2025` `[S330]`) caps MCC `5944` at `₹2L/txn` & P2P at `₹1L/24h`. | Dynamic GST/TDS (`Sec 194C` `1%/2%/20%`), `14-day` `DISPUTE_OPEN` pausing `MSMED Sec 43B(h)` `15-day` clock `[S316]`, and NPCI rail router. |
| **`C-05` · Legal Metrology Ports** | Jewellers fear connecting a cable voids the scale's lead seal. **Legal Metrology Rules 2011, 7th Sched., Heading A, Para `5(3)(vi)(b)`** `[S265]` explicitly exempts read-only serial ports! | `₹240` non-invasive FTDI RS-232 + USB-C OTG kit (`Pin 9 NC` on Mettler `[S230]`, `Pin 7 GND` on Contech `[S244]`) + CameraX/LiteRT OCR fallback. |
| **`C-06` · Devanagari `NFC` Hash Trap** | Unnormalized Devanagari/Bengali strings cause **`76.6%` byte-mismatch** across OS keyboards `[S372]`, breaking JCS hashes; lax Ed25519 accepts torsion malleability `[S456]`. | Mandatory **Unicode `NFC`** before RFC 8785 JCS + `TOLA-ED25519-STRICT` (`verify_strict`) verified identically across Rust, WASM, Go, Python & Kotlin. |

---

## 3. Complete Statutory Compliance Matrix

| Statute / Regulation | Exact Provision | How Tola Enforces Compliance |
| :--- | :--- | :--- |
| **CGST Act 2017 & Rules** | `Sec 143`, `Rule 45`, `Rule 55`, `SAC 9988` (`5%`), `Sec 9(4)` unregistered (`0%`), `HSN 7112` (`3%`), `Form ITC-04` | Drafts Triplicate Rule 55 Challan PDFs (`<=16`-char serial, live IBJA taxable value per `Notf. 33/2019-CT`) and Tally/CA `ITC-04` schedules; never auto-files. |
| **Income Tax Act, 1961** | `Sec 132(1)` Provisos 1 & 3 (stock-in-trade WIP immunity); `Sec 194C` TDS (`1%/2%/20%`); `Sec 43B(h)` (`15/45` days) | Embeds `Sec 132(1)` shield on QR Transit Pass; computes `Sec 194C` TDS above `₹30k`/`₹1L`; `14-day` formal dispute pauses `MSMED Sec 2(b)` acceptance clock. |
| **Legal Metrology Act 2009** | General Rules 2011, 7th Sched. Heading A Para `5(3)(vi)(b)` (Class II `e=10mg, d=1mg`) | Captures read-only frames from workshop's stamped Class II balance (`E-18`); ESP32 bench rig explicitly stamped `NOT_FOR_TRADE`. |
| **DPDP Act 2023 & Rules 2025** | Spoken/written notice in Eighth Schedule languages, purpose limitation, instant withdrawal | Plays native-language consent audio (`E-15` `ConsentRecord` with `readback_sha256`); one-tap Work Passport revocation (`HTTP 410 Gone`). |
| **Bharatiya Sakshya Adhiniyam 2023** | `Section 63(4)` & Schedule Part A/B Electronic Evidence Certificate | `GET /v1/ledger/bsa-certificate` exports Part-A/Part-B Schedule PDF binding device IDs, SHA-256 chain head, and public keys. |
| **CICRA 2005 & RBI DLA 2025** | Credit Information Companies Act (`0` credit scoring); RBI Digital Lending Directions | Work Passport shares raw dual-signed custody facts only (`0` score); flat `₹150` FIU data fee never tied to loan approval or disbursal. |

---

## 4. Measured Polyglot Benchmarks (`docs/03-engineering/BENCHMARKS_AND_PROOF.md`)

| Subsystem | Target Gate | Measured Benchmark |
| :--- | :---: | :--- |
| **`packages/ledger-wasm` (`wasm32`)** | `<= 65.0 KB` gz | **`39.60 KB` gzipped** (`40,553 B`); **`0.10 ms`** client-side chain verify in Chrome |
| **`apps/android` (`app-release.apk`)** | `<= 8.00 MB` | **`1.66 MB`** (`1,742,175 B` with R8 full mode + resource shrinking — **`79.2%` below cap**) |
| **`crates/tola-ledger-core` Fuzzing** | `10,000` runs | **`51,000+` `proptest` cases (`0` panics, `0` floats, `100%` 1-bit tamper catch)** |
| **`services/gateway-go` 100-Shop Burst** | `p95 <= 250 ms` | **`1,000` signed syncs in `1.25 s` (`~800 syncs/s`, `p50=73 ms`, `p95=116 ms`, `6.75 MB` heap)** |
| **Chaos Circuit-Breaker Failover** | `<= 50 ms` | **`1.0 ms` fallback** when `ai-adk` is killed (`0` ledger impact); `0` cross-shop RLS leaks |
| **180-Case Multilingual + Red-Team AI** | `100%` guard pass | **`180 / 180` (`100.0%`)** across `bn`/`hi`/`kn`/`mr`/`ta`/`en` + 60 prompt-injection attacks |
| **Live Chromium Redline & 4× CPU** | `0` WCAG AA / `<100ms` | **`0` `axe-core` Light & Dark violations · `0px` drift (`320–1440px`) · `< 100 ms` 4× CPU INP** |
| **AI + Speech Unit Economics** | `<= ₹38.00 / mo` | **`₹16.48 / active karigar / month`** (`1,648 paise` -> **`~79.1%` SaaS gross margin** at `₹99/mo`) |
