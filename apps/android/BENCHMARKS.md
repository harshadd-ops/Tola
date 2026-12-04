# `apps/android` Measured APK Size, R8 & Low-Spec Benchmarks (`BENCHMARKS.md`)

- **Measured On:** `2026-12-04` (`Windows 10.0.26300`, `OpenJDK 17.0.20.8-hotspot`, `Gradle 8.13`, `AGP 8.8.2`, `Kotlin 2.1.10`, `compileSdk 35`, `minSdk 26`)

## 1. Exact Measured APK Sizes (`./gradlew assembleDebug assembleRelease`)

| Build Variant | R8 Full Mode | Resource Shrinking | Exact Measured Size (Bytes) | Size (`MB`) | Budget Gate (`< 8.00 MB`) |
|---|---|---|---|---|---|
| **`app-debug.apk`** | `false` | `false` | `11,191,950 B` | `10.67 MB` | *(unshrunk dev)* |
| **`app-release.apk`** | **`true` (`R8 Full`)** | **`true`** | **`1,742,175 B`** | **`1.66 MB`** | **PASS (`79.2%` under `8 MB` cap!)** |
| **Projected w/ ARM64 `libtola_ledger_jni.so` (`~260 KB`) + INT8 7-seg `.tflite` (`~140 KB`)** | **`true`** | **`true`** | **`~2,152,000 B`** | **`~2.05 MB`** | **PASS (`74.4%` under `8 MB` cap!)** |

## 2. Unit Test, Lint & Low-Spec Audit Summary
- `./gradlew testDebugUnitTest`: **`5/5` JUnit4 suites PASS (`0` errors)** — `canonicalOrder14MathAndScaleParser`, `zplpZeroPanAntiFraudStateMachine`, `karkhanaSharedPhonePinIsolation`, `zeroUnsanctionedDigitGuardBlocksAllIndicScripts`, and `matchesRustChainV2GoldenVectorsDigest`.
- `./gradlew lintVitalRelease`: **`0` fatal issues, `0` Kotlin warnings**.
- **ANR & Main-Thread Audit (`anr-audit-and-fix`):** `0` SQLite WAL, `AndroidKeyStore`, or `WorkManager` operations execute on `Dispatchers.Main` (`withContext(Dispatchers.IO)` enforced).
- **Glance Widget Memory (`glance-appwidget-updates-and-memory`):** `SizeMode.Exact` + `calculateWidgetMemoryCapBytes` (`6 * width * height`), `0` decoded bitmaps inside `provideContent`.
