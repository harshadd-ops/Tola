# `apps/android` Architecture & 42-Skill Triage Record (`ARCHITECTURE.md`)

## 1. Mission: `< 8 MB` Native Kotlin + Jetpack Compose App for `₹6,999` 2GB-RAM Phones
1. **`in.tola.app.core.jni` (`TolaLedgerNative.kt`):** Direct `jni` crate bridge to `crates/tola-ledger-jni` (`0 KB` JNA overhead vs `+405 KB` UniFFI), keeping `external` methods `private` behind bounds-checked Kotlin wrappers (`android-jni-security`) with a pure-Kotlin JVM test mirror.
2. **`in.tola.app.core.database` (`OfflineOutboxStore.kt`):** Direct WAL-mode SQLite with `BEFORE DELETE` immutability trigger + `WorkManager` `CoroutineWorker` exponential backoff to `/v1/sync`, 100% confined to `Dispatchers.IO` (`0` main-thread ANR risk).
3. **`in.tola.app.core.crypto` (`StrongBoxAndKarkhanaPin.kt`):** Hardware-backed `AndroidKeyStore` StrongBox/TEE signing + `TelephonyManager.getSimCarrierId()` TS.43 precheck + **Shared Karkhana `64dp` Grease-Proof PIN Switcher** for *Ostagar* + 10 artisans whose fingers carry waxy Red Rouge (*lal masala*).
4. **`in.tola.app.core.hardware` (`ScaleHardwareManager.kt`):** `UsbManager` OTG + BLE NUS + CameraX/LiteRT 7-segment OCR + **4-State `ZPLP-1` Zero-Pan Anti-Fraud Lock**.
5. **`in.tola.app.glance` (`TolaKarigarWidget.kt`):** Jetpack Glance Home-Screen Balance & Pending Co-Sign Widget (`SizeMode.Exact` + `WindowMetrics` `6 * w * h` bitmap cap guard).
6. **`in.tola.app.core.ai` (`EdgeMunimEngine.kt`):** 3-Tier Edge AI router + 5-script Indic `ZeroUnsanctionedDigitGuard`.

## 2. Explicit Scope & Conscious Exclusions (`karpathy-guidelines` `< 8 MB` Guard)
- **Adopted (`ADOPT_FULL`):** `adaptive`, `android-cli`, `android-intent-security`, `android-jni-security`, `android-permissions-security`, `anr-audit-and-fix`, `appfunctions`, `camerax`, `edge-to-edge`, `glance-appwidget-updates-and-memory`, `glance-canonical-layouts`, `jetpack-compose-performance`, `litert-runtime`, `ml-kit-genai-prompt-api`, `mlkit-agent-api`, `play-policy-insights`, `r8-analyzer`, `testing-setup`.
- **Technique Extracted (`EXTRACT_TECHNIQUE`):** `android-profiler`, `credential-holder`, `credential-issuer`, `credential-verifier`, `litert-lm` (external `filesDir` weights only, `0 MB` in APK), `navigation-3` & `navigation-event` (Predictive Back + two-pane scene discipline), `phone-number-verification`, `restore-credentials`, `verified-email` (optional CA challan email only, never required for karigars).
- **Consciously Exempted (`COUNCIL_EXEMPT` to prevent `< 8 MB` APK bloat):**
  - `android-for-cars-parked-apps` (automotive parked video/games),
  - `display-glasses-with-jetpack-compose-glimmer` & `projected-hardware` (Android XR eyewear),
  - `leanback-to-compose-tv-migration` (10-foot TV UI),
  - `wear-compose-m3` & `wear-widgets` (Wear OS watch targets),
  - `ink-app-builder` & `ink-custom-brush-builder` (cryptographic Ed25519 + voice `Haan` replaces forgeable finger-scribble signatures),
  - `media3-cast-integration` (Google Cast streaming bloat),
  - `engage-sdk-integration` (consumer merchandising clusters),
  - `play-billing-library-version-upgrade` (B2B SaaS / UPI job-work settlement, not Play digital goods),
  - `agp-9-upgrade` (clean greenfield AGP 8.8.2 + Gradle 8.13 build),
  - `ios-to-android` & `migrate-xml-views-to-jetpack-compose` (100% pure native Compose greenfield, zero iOS or legacy XML Views),
  - `heroui-native` (React Native / Uniwind — prevented mixing RN into pure Kotlin Jetpack Compose).
