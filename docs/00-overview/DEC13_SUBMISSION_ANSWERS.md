# Dec 13 HackCulture Final Prototype Submission Pack (`160 -> 50` SME Cut)

> **Calibrated directly to Official Dec 4, 2026 AMA Scoring Guidance** (Rajiv, Manvendra & Nagsharan):  
> Evaluated by **Industry / MSME Domain Experts** on **(1) Completeness of Solution**, **(2) Ground Constraints & PS 2.2 Boundaries**, **(3) Real Shop-Floor Edge Cases**, **(4) Real Market Data (Zero Toy Dummy DB)**, and **(5) TRL-6 Operational Readiness**.

---

## Field 1 — One-Line Summary (`<= 140 chars`)
**Tola:** Dual-signed, scale-captured, Indic voice-confirmed gold job-work ledger (`Rust + Go + Google ADK + 1.66 MB Android APK`, TRL-6).

## Field 2 — Problem & Ground-Level Constraints Addressed (`PS 2.2`)
Across India's jewellery hubs, 4.5M+ *karigars* hold `₹4–5L` of 22K (`916‰`) gold on unilateral paper slips. At IBJA's Dec 2026 rate (`₹1,27,695/10g`), a `0.380 g` dispute costs **`₹5,188`** — wiping out a week's making wage (`₹5,040`). Existing ERPs (Marg, Jwelly, Synergics) are owner-only, fail in `19 Lux` / `93–100 dBA` workshops where Red Rouge polishing paste causes `40%` biometric sensor failure, ignore regional wastage modes, leave artisans exposed to police/GST transit detentions, and leave 79% of PM Vishwakarma goldsmith applicants without verifiable custody history.

**PS 2.2 Hard Boundaries Enforced 100% in Code:**
- *"Settlements go to both parties for approval"* -> Enforced via hardware-backed Dual Ed25519 signatures (`E-07`) before any settlement or UPI intent seals.
- *"Each karigar has full access to his own account"* -> Free forever Karigar PWA (`/karigar`), `1.66 MB` Android app + Glance widget, spoken read-backs (`bn`/`hi`/`kn`/`mr`/`ta`), and offline outbox sync.

## Field 3 — Completeness Across 10 Shop-Floor Edge Cases (Why Tola Is TRL-6, Not a Toy Wrapper)
1. **Pre-Tare Counter Fraud (`-0.500 g`):** Blocked by `ZPLP-1` 4-State Zero-Pan Lock (`EMPTY_ZERO_VERIFIED` within `15s` TTL before loading).
2. **4 Regional Wastage Grammars:** `PercentOfGross`, `PercentOfFine`, `ExtraTouchPpt` (`916+30=946‰`), and `SetharamInKind` (zero-cash Tamil Nadu *seikooli*); ambiguous *ratti* banned.
3. **Studded Stones, Lac & *Tunch* Assay Drift:** Deducts `stone_mg` + `lac_mg`, tracks `250–500 mg` fire-assay cornets, and flags `>= 5 ppt` returned *tunch* shortfall (`908‰` vs `916‰`).
4. **Police / GST Checkpost Detention:** Instant Offline QR-Signed **CGST Rule 55 Safe-Transit Pass (`API-24`)** at `ISSUE` citing `IT Sec 132(1)` stock-in-trade WIP seizure immunity (`PCIT v. Amit Sharma`, SC 2025) and omitting vehicle plates per `Rule 138F(2)`.
5. **Unregistered vs. Registered Karigar Tax:** `5%` `SAC 9988` GST when registered vs. `0%` (`Sec 9(4)` no RCM) when `< ₹20L`, `3%` `HSN 7112` *nyara* dust split, `Sec 194C` TDS (`1%/2%/20%`), and `14-day` dispute pausing `MSMED Sec 43B(h)` `15-day` disallowance clock.
6. **NPCI UPI Limits (`OC-185B`, Sept 2025):** Automatically routes `<= ₹1L/24h` P2P vs. `<= ₹2L/txn` MCC `5944` vs. NEFT/RTGS split.
7. **Devanagari/Bengali Hash Mismatch (`76.6%`):** Enforces Unicode `NFC` normalization prior to RFC 8785 JCS + `TOLA-ED25519-STRICT` across Rust, WASM, Go, Python & Kotlin.
8. **Zero-AI-Math & Indic Digit Smuggling:** `crates/tola-ledger-core` (`#![forbid(unsafe_code)]`, `#![deny(clippy::float_arithmetic)]`) computes all numbers; `guardrails.py` blocks unsanctioned digits across 5 Indic scripts (`180/180` evals green).
9. **Greasy Thumbs & Shared *Karkhana* Phones:** `64dp` PIN + Android StrongBox switcher (`E-16`) + `72h` new-device settlement cooling-off.
10. **Basement Zero-Signal Resilience:** IndexedDB (`apps/web`) & WAL SQLite (`apps/android`) offline outboxes syncing idempotently via `POST /v1/sync` (`800 syncs/s` on `gateway-go`).

## Field 4 — Real Market Calibration (Zero Toy Dummy Data)
Calibrated in `research/real-world-corpus/real-market-reference-data.json`:
- **Bullion Rates:** Official IBJA Dec 3, 2026 PM (`999 ₹1,27,695/10g`, `916 ₹1,16,969/10g`, `750 ₹95,771/10g`).
- **Hardware Balances:** Real serial protocols & DB9 pinouts for Essae `DS-852G` (`8N2`), Citizen `CX` (`LF CR`), Mettler `JE` (`MT-SICS`, Pin 9 `NC`), Sartorius `Entris` (`SBI`), and Contech (`Pin 7 GND`), backed by Legal Metrology Rules 2011 7th Sched. Para `5(3)(vi)(b)`.
- **BIS & Tax Tables:** Oct 2026 BIS Hallmarking (`392` districts, `7` grades, `15` AHCs) + GST 2.0 Notification `09/2025-CT(Rate)` (`HSN 7108/7113/7112` `3%`, `SAC 9988` `5%`).

## Field 5 — Submission Checklist Links
- **GitHub Repository:** Unified Polyglot Monorepo (`crates/`, `services/gateway-go`, `services/ai-adk`, `apps/web`, `apps/android`, `hardware/`, `infra/`)
- **Pitch Deck (12 Slides):** `TOLA_Pitch_Deck.pptx` & `docs/00-overview/TOLA_Pitch_Deck.pdf`
- **TRL-6 & Field Evidence Dossier:** `docs/00-overview/TOLA_100_PILOT_EVIDENCE_DOSSIER.pdf`
- **Championship Walkthrough Film (`-14 LUFS`):** `docs/assets/video/tola-championship-film.mp4`
