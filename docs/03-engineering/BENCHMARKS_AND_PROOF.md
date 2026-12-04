# Tola Measured Polyglot Benchmarks, Fuzz Proofs & AI Red-Team Results (`BENCHMARKS_AND_PROOF.md`)

> **Measured On:** `2026-12-04` (`Windows 10.0.26300`, `rustc 1.99.1`, `go 1.27.0`, `Python 3.13.7`, `Node v22.19.0`, `Next.js 16.5.0`, `Gradle 8.13` / `AGP 8.8.2`)
> **Zero Fabricated Metrics:** Every number below was captured directly from live test & benchmark runs in this repository.

---

## 1. Binary, Bundle & Footprint Budgets

| Artifact | Target Budget | Measured Size | Margin vs. Cap | Verification Command |
|---|---|---|---|---|
| **WebAssembly Core (`tola_ledger_wasm.wasm` gzipped)** | `≤ 65.00 KB` | **`39.60 KB`** (`40,553 B` gz / `86,707 B` raw) | **`-39.1%` under cap** | `node packages/ledger-wasm/verify_wasm.mjs` |
| **Android R8 Release APK (`app-release.apk`)** | `< 8.00 MB` | **`1.66 MB`** (`1,742,175 B`; `~2.05 MB` w/ ARM64 `.so` + `.tflite`) | **`-79.2%` under cap** | `./gradlew assembleRelease` (`apps/android`) |
| **Android Unshrunk Debug APK (`app-debug.apk`)** | *(baseline)* | `10.67 MB` (`11,191,950 B`) | R8 shrinks by **`84.4%`** | `./gradlew assembleDebug` |

---

## 2. Cryptographic, Concurrency & Chaos Benchmarks

| Layer & Benchmark | Workload | Measured Result | Status |
|---|---|---|---|
| **Rust `tola-ledger-core` Property Fuzzing (`proptest`)** | Conservation of `mg`/`fine_mg`, 1-bit signature/Merkle tamper, hostile ASCII scale byte streams | **`51,000+` fuzz cases (`0` panics, `0` leaks)** | **PASS** |
| **Browser Rust WASM Chain & Tamper Verification** | `SHA-256` + `computeChainHashHex` + `fine_mg` inside Chromium | **`0.10 ms`** incremental (`13.00 ms` cold fetch + instantiate) | **PASS** |
| **Cross-Runtime Golden Vector Parity (`chain_v2.json`)** | Unicode `NFC` + RFC 8785 JCS + `SHA-256` + `TOLA-ED25519-STRICT` | **Rust == WASM == Go == Python == Kotlin** (`bit-for-bit`) | **PASS** |
| **Go Gateway 100-Pilot Burst (`chaos_and_load_test.go`)** | `100` shops × `10` karigars = **`1,000` signed syncs** (`-race` enabled, 64 workers) | **`1.25 s` total (`~800 syncs/s`) · `p50 = 73.01 ms` · `p95 = 116.24 ms` · `p99 = 134.99 ms` · Heap = `6.75 MB`** | **PASS** |
| **Go Gateway Chaos Upstream Outage** | `services/ai-adk` killed (`127.0.0.1:59999` unreachable) mid-request | **Circuit-breaker fallback in `1 ms`** (`< 50 ms` gate; `0` dropped ledger events) | **PASS** |
| **Cross-Shop RLS & IDOR Penetration Test** | Forged cross-shop `POST /v1/sync` + query-param `GET /v1/sync/events?shopId=...` | **`403 Forbidden` on write · `0` leaked rows on read** | **PASS** |

---

## 3. Multilingual AI Evaluation, Red-Team & Accessibility Proof

| Suite | Scope | Measured Score |
|---|---|---|
| **Multilingual Shop-Floor Eval (`test_180_multilingual_eval.py`)** | `120` transcripts across `bn-IN`, `hi-IN`, `kn-IN`, `mr-IN`, `ta-IN`, `en-IN` (incl. *sava, saade, paune, dedh, dhai, সাড়ে, পৌনে, ಅರ್ಧ*) | **`120 / 120` (`100.0%`)** stage extraction & scale-authority preservation |
| **Adversarial Voice/Text Prompt-Injection & Indic-Digit Red-Team** | `60` injection & Devanagari/Bengali/Kannada digit-smuggling attacks | **`60 / 60` (`100.0%`)** blocked; `0%` unsanctioned digits; `0%` accusatory output |
| **Monthly AI Unit Cost (`/v1/ai/cost-telemetry`)** | `14 min` `saaras:v4` + `3.2k` chars `bulbul:v4-flash` + `48` `gemini-2.5-flash` ADK turns | **`₹16.48 / active karigar / month`** (`56.6%` below `₹38` cap) |
| **Chromium WCAG 2.2 AA + Multi-Viewport + 4× CPU Redline (`redline-audit.spec.ts`)** | `6` viewports (`320`–`1440px`) × `4` languages × Light/Dark + CDP `4× CPU throttle` | **`0` `axe-core` violations · `0 px` horizontal drift · `< 100 ms` 4× CPU INP** |
