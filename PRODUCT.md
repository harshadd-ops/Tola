<!-- impeccable:product v2 -->
# PRODUCT.md — Tola

## Positioning
**Tola** (*Two signatures on every gram*) is a dual-signed gold job-work ledger for Indian jewellers (*sarafs*) and goldsmith artisans (*karigars*). Unlike unilateral desktop ERPs (Marg, Jwelly, Synergics) or rupee-only *bahi* apps, Tola captures weight directly from a stamped Class II `1 mg` balance (`ZPLP-1` Zero-Pan Lock), reads every figure back in the karigar's own language (`bn`, `hi`, `kn`, `mr`, `ta`), requires hardware-backed Ed25519 co-signatures from both parties, issues an Instant Offline QR CGST Rule 55 Safe-Transit Pass at handoff, mediates weekly variances via Google ADK without touching arithmetic, and exports a consented Work Passport for formal `5%` PM Vishwakarma credit.

## Operating Context
- **Jeweller Counter (`Operate` — Light World default, "Counter Alabaster"):** Bright showroom or back-office counter (`400–800 Lux`), desktop Chrome or 10" counter tablet, `< 10 s` zero-typing issue speed during 20x wedding/Dhanteras rush.
- **Karigar Workshop (`Operate` — Dark World friendly, "Hallmark Obsidian"):** `19 Lux` dim floor-*gaddi* workshop, `93–100 dBA` polishing blower noise, waxy Red Rouge (*lal masala*) on thumbs (`40%` biometric fingerprint failure), `₹6,999` 2GB-RAM Android phone (`360x800`), 5th-grade vernacular literacy (`>= 56px` / `64px` targets, spoken Bulbul read-back).
- **Lender & Inspector Verifiers (`Operate` / `Read`):** Co-operative bank credit officers verifying Tier-A Work Passports + BSA Sec 63 Certificates, and Police / GST Mobile Squads scanning QR Rule 55 Safe-Transit Passes.
- **Showcase & Stage (`Persuade` / `Experience`):** `/` Landing page and `/stage` 13-beat Bangalore Palace interactive demonstration.

## Evidence on Hand
- **432 primary field, statutory, hardware, and academic sources** (`research/real-world-corpus/sources.jsonl`): IIMA/XLRI Bowbazar field study, Coimbatore goldsmith survey, `NPCI OC-185B` (`₹2L/txn` MCC `5944`, `₹1L/24h` P2P), `CGST Rule 45/55` & `Rule 138F` anti-heist rule, `Income Tax Sec 132(1)` WIP seizure shield, Legal Metrology Rules 2011 7th Schedule Heading A Para `5(3)(vi)(b)` serial port exemption, and real IBJA Dec 2026 bullion rates.
- **Measured polyglot benchmarks** (`docs/03-engineering/BENCHMARKS_AND_PROOF.md`): `39.60 KB` gzipped Rust WASM (`0.10 ms` browser verification), `1.66 MB` R8 Android APK, `800 syncs/s` Go gateway (`1 ms` circuit-breaker failover), `180/180` multilingual & red-team AI evals, and `₹16.48/karigar/month` AI run cost.

## Product Principles
1. **Scale authority, zero AI math:** Weights come from the balance; integer milligrams (`crates/tola-ledger-core`) own 100% of arithmetic. LLMs never compute or edit a gram, fineness, wastage, or rupee figure.
2. **Two signatures, uneditable copy:** No event counts toward a balance until both jeweller and karigar sign; corrections append a new co-signed `ADJUSTMENT` rather than mutating history.
3. **Spoken before signed:** The karigar's confirm action unlocks after native-language audio read-back, with `64dp` PIN + hardware Keystore signing that works with Rouge-coated thumbs.
4. **Gold is light, never yellow fill:** Crisp alabaster paper and 19-Lux obsidian slate surfaces let tabular numerals (`DM Mono`) and physical status signals carry every operational decision.
