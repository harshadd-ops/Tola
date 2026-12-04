# Tola — Validated 100-Pilot Sovereign Product & Engineering Specification (`TRL-6`)

> **Status:** Ratified by War Room Council & Supreme Pantheon (`2026-12-04`) · Backed by **432 Primary Sources (`[S101]`–`[S618]`)**
> **Target Milestones:** **13 Dec 2026** HackCulture Final Prototype Lock (`160 → 50` TRL-6 Shortlist) · **27 Dec 2026** GAVS Finale at Bangalore Palace · **Jan 2027** 100-Shop Cluster Pilot.

---

## 1. Completeness of Constraints & PS 2.2 Boundaries (Dec 4 AMA SME Scoring Matrix)

| Boundary / Ground Constraint | Verified Field / Statutory Reality | Tola Structural Enforcement |
|---|---|---|
| **PS 2.2 Bilateral Approval Rule** | *"Settlements go to both parties for approval, and each karigar has full access to his own account."* | Every `ISSUE`, `RETURN`, `HANDOFF_ENDORSE`, `DISPUTE_RESOLVE`, and `SETTLEMENT` requires two cryptographic signatures (`issuer` + `karigar`); karigar ledger copy is offline-cached and uneditable. |
| **Zero-AI-Math Boundary** | Indic ASR has `25.9–35.6%` numeral error rates `[S385]` and `34%` single-mic accuracy at `90–96 dBA` `[S391]`. | **LLMs/ASR never compute or set gram, fineness, wastage, tax, or rupee numbers.** `crates/tola-ledger-core` (`i64` integer `mg`, `ppt`, `bps`, `paise`) owns 100% of math across Rust, WASM, Android JNI, Go, and Python ADK. |
| **PS 2.1 Non-Encroachment** | BIS Oct 2024 AHC rules show even XRF has `±5 ppt` surface variance `[S615]`. | Tola never claims karat purity from a camera photo; it records declared/assayed `ppt` (`XRF` / `Kasauti` / `Fire Assay Cornet`) and computes fine-gold variance deterministically. |
| **No Credit Bureau / No LSP Violation** | `CICRA 2005 Sec 3` & `RBI Digital Lending Directions 2025` (`RBI/2025-26/36` `[S325, S326]`) bar unlicensed scoring and loan-percentage brokerage. | Work Passport exports **raw, karigar-consented operational metrics + BSA Sec 63 hash proof (`0` credit score)** for a flat `₹150` FIU verification fee (`0%` loan commission). |
| **No Unauthorized Tax Filing** | `CGST Sec 143` / `Rule 45` / `ITC-04` `[S281, S286]`. | Tola generates serialized **QR Rule 55 Safe-Transit Challans** and **CA-ready `ITC-04` CSV/XML/PDF drafts**; the shop's CA files on GSTN. |
| **Workshop Physical Reality** | `19 Lux` rooms `[S137]`, `93–100 dBA` buffing noise `[S141]`, `40%` Red Rouge + acid fingerprint failure `[S142, S143]`, `₹6,999` 2GB-RAM phones `[S145]`. | `Hallmark Obsidian` dark mode, `>= 56dp` grease-proof tap buttons (`64dp` PIN pad, `0` fingerprint-only gates, `0` drag sliders), close-talk PTT + high-gain Bulbul TTS, `< 8 MB` Kotlin APK + WhatsApp/IVR fallback. |

---

## 2. Locked Integer Metallurgy & Statutory Equations (`crates/tola-ledger-core`)

### 2.1 Units & Pre-Hashing Canonicalization
- **Weight:** `i64` integer milligrams (`mg`; `1.000 g = 1_000 mg`; `1 Tola = 11_664 mg`; `1 carat = 200 mg`). Ambiguous *ratti* (`121.5 mg` vs `182 mg` `[S606]`) is **banned** as a storage type.
- **Fineness:** `u16` parts per thousand (`ppt` $\in [1, 1000]$; BIS Oct 2026 grades: `375, 585, 750, 833, 916, 958, 995`, plus `999` bullion `[S517]`).
- **Wastage / Tax Rates:** `u32` basis points (`bps`; `250 bps = 2.50%`).
- **Currency:** `i64` integer `paise` (`₹1.00 = 100 paise`, half-up rounding on currency conversion only).
- **Pre-JCS String Law (`[S372, S395]`):** Every UTF-8 string in an event payload MUST undergo **Unicode `NFC` normalization** before RFC 8785 JSON Canonicalization Scheme (JCS) and `SHA-256` hashing.

### 2.2 Net Metal, Dual Gross/Fine Books & The 4 Signed Wastage Modes (`[S150, S155, S291, S613]`)
1. **Non-Gold Deductions:**
   $$\text{net\_metal\_mg} = \text{gross\_weighed\_mg} - \text{stone\_mg} - \text{lac\_wax\_mg} - \text{enamel\_spring\_thread\_mg}$$
2. **Fine Gold Conversion:**
   $$\text{fine\_mg} = \left\lfloor \frac{\text{net\_metal\_mg} \times \text{fineness\_ppt}}{1000} \right\rfloor$$
3. **4 Explicit `WastageMode` Variants (Dual-Signed on `WastageNorm` `E-05`):**
   - `PercentOfGross` *(Default Bengaluru/Kolkata plain work — Story Order #14)*:
     `allowed_gross_mg = floor(issued_net_mg * norm_bps / 10_000)`; `allowed_fine_mg = floor(allowed_gross_mg * declared_ppt / 1000)`.
     *(Verify Canonical Anchor: `40_000 mg` @ `916 ppt`, `250 bps` → `allowed = 1_000 mg`; return `38_120 mg` piece + `500 mg` scrap → `actual_loss = 1_380 mg` → `variance = +380 mg`; `130 mg` agreed split → `250 mg` gross = `floor(250 * 916 / 1000) = 229 mg` fine!)*
   - `PercentOfFine` *(Bullion-to-ornament manufacturing)*:
     `allowed_fine_mg = floor(issued_fine_mg * norm_bps / 10_000)`.
   - `ExtraTouchPpt` *(Zaveri Bazaar / Rajkot Fine Hisab `916 + 30 = 946‰` `[S150]`)*:
     `credited_fine_mg = floor(returned_net_piece_mg * (assayed_ppt + extra_touch_ppt) / 1000)`.
   - `SetharamInKind` *(Coimbatore / Thrissur zero-cash seikooli `[S155, S291]`)*:
     `labour_paise = 0`; retained `allowed_fine_mg` valued at timestamped IBJA spot (`paise/g`) for `23/WBAAR/2022-23` GST (`500 bps` if registered, `0 bps` if unregistered) and `Sec 194C` TDS tracking.
4. ***Tunch* Shortfall, Assay Cornets & *Nyara* Sweepings (`[S288, S611, S615]`):**
   - If `assayed_ppt < declared_ppt`, `tunch_loss_fine_mg = floor(returned_net_piece_mg * (declared_ppt - assayed_ppt) / 1000)` raises `TUNCH_SHORTFALL` (and warns if `< declared_ppt - 5` per BIS Oct 2024 XRF rule `[S615]`).
   - Returned BIS AHC fire-assay `cornet_mg` (`250–500 mg`) credits `ASSAY_CORNET_RETURN`.
   - *Nyara/Bhuka* sweepings (`DUST_CREDIT`) split assayed fine `mg` per signed ratio and map to **`HSN 7112` @ `300 bps` (`3%`) GST** `[S288]`.

### 2.3 Tax, TDS, `MSMED Sec 43B(h)` & `NPCI OC-185B` Settlement Engine
- **GST (`SAC 9988`):** `500 bps` (`5%`) when `karigar_gst_registered == true`; **`0 bps` (`0%`)** when `false` (`Notf. 07/2019-CT(R)` — zero RCM `[S290]`).
- **IT Act `Sec 194C` (`Sec 393` IT Act 2025 `[S310]`):** Triggered when `single_settlement_paise > 3_000_000` (`₹30k`) or `fy_cumulative_paise > 10_000_000` (`₹1L`): `100 bps` (`1%` Ind/HUF), `200 bps` (`2%` Firm/Co), `2000 bps` (`20%` no-PAN u/s `206AA`). Flags cash `KharchiAdvance` `> ₹10,000/day` (`Sec 40A(3)`).
- **`MSMED Sec 43B(h)` Clock (`[S316]`):** `DISPUTE_OPEN` within **14 days** records a timestamped written objection under `MSMED Sec 2(b)` (`15-day` statutory window), pausing the `15/45`-day disallowance timer until `DISPUTE_RESOLVE`.
- **`NPCI OC-185B` UPI Guardrails (`[S330]`):** P2P karigar VPA capped at **`₹1,00,000 / 24h`** (`10_000_000 paise`); Verified Merchant Jewellery MCC `5944` capped at **`₹2,00,000 / txn` (`₹6,00,000 / 24h`)**. Above ceiling → auto-generates split-tranche intent or IMPS/NEFT voucher.

---

## 3. Hardware, Transit Pass, Karkhana & Anti-Sybil State Machines

1. **4-State Zero-Pan Scale Lock (`ZPLP-1` — Prompt 03):**
   `UNVERIFIED → EMPTY_ZERO_VERIFIED (0.000g ± 1mg ST,GS for >=500ms; NT net-tare rejected!) → LOADING → STABLE_SETTLED (>=800ms, sigma <= 1mg, thermal/draft warning clean) → LOCKED`.
2. **Instant Offline QR Rule 55 Safe-Transit Pass (`C-02`):**
   Generated at `ISSUE` lock with all 9 `CGST Rule 55(1)` fields + live IBJA taxable value + `Sec 132(1)` stock-in-trade WIP notice + Ed25519 signature QR verifiable 100% offline in WASM (`0` vehicle plate exposed per `Rule 138F` anti-heist rule `[S294]`; Kerala `>= ₹10L` `Rule 138F Part-A` flag `[S296]`).
3. **Multi-Stage Sub-Lot Routing (`HANDOFF_ENDORSE`):**
   Optional 1-tap toggle on `Order` / `LedgerEvent` supporting `GALAAI → TARPATTA → DHALAI (80 bps) → GHAAT (60 bps) → JADAI (30 bps) → MEENAKARI → CHILAI → POLISH (50 bps) → RHODIUM → BIS_AHC_CORNET` under `CGST Rule 45` `[S285, S609]`.
4. **Tier-A Work Passport Anti-Sybil Provenance (`F-08`):**
   Segregates **Tier-A Verified Grams** (`GSTIN/BIS-verified shop` + `ZPLP-1 hardware serial/BLE scale` + `>= 90d tenure`) from Tier-B (`OCR/unregistered`) and completely excludes `sandbox/simulated` events.

---

## 4. TRL-6 Readiness & Keep / Upgrade / Cut Ledger (For Dec 13 Submission)

| Item | Verdict | Rationale (`GoI Jan 2026 TRL-6 Framework` `[S505]`) |
|---|---|---|
| **Canonical 13-Beat Story Mode (`Order #14`)** | **KEEP & ELEVATE** | Instant 3-minute stage comprehension; preserved 100% green alongside live unscripted mode. |
| **Real Market Data Seed (`IBJA + BIS + 6 Clusters`)** | **MANDATORY UPGRADE** | Eliminates "dummy database" penalty; seeds authentic Dec 2026 IBJA/MCX curves, 15 BIS AHCs, & 7 Class II balances `[S509, S517]`. |
| **Polyglot Core (`Rust + Go + Python ADK + Next.js 16 + Kotlin`)** | **MANDATORY UPGRADE** | Proves single integer/crypto source of truth (`TOLA-ED25519-STRICT`), `< 15 ms` WS dual-sign, Postgres 16 RLS, & `< 8 MB` Android APK. |
| **Lyzr Hard Dependency** | **OPTIONAL PLUGIN ONLY** | Per Dec 4 AMA (`0` point deduction), `google-adk 2.15.1` + `google-genai` + `sarvamai` + Android Edge AI is primary; Lyzr stays clean optional adapter. |
| **Camera Karat Purity / Credit Scoring / Blockchain / Retail POS** | **HARD CUT (`NON-GOAL`)** | Scientifically/legally invalid or dilutes Tola's `0 → 1` bilateral karigar wedge. |
