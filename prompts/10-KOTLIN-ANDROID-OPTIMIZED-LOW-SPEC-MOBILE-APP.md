# PROMPT 10 — NATIVE KOTLIN + JETPACK COMPOSE ANDROID APP (`apps/android`) FOR ₹6K LOW-SPEC PHONES & SHOP COUNTERS

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 10 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
Load the core Android engineering & Impeccable native skills from disk:
1. `C:\Users\satav\.cursor\skills\android-cli\SKILL.md` — Android SDK/CLI & Gradle setup verification.
2. `C:\Users\satav\.cursor\skills\adaptive\SKILL.md` & `C:\Users\satav\.cursor\skills\edge-to-edge\SKILL.md` — Adaptive Compose layouts (360dp low-spec karigar phone ↔ 10-inch shop counter tablet/foldable) + edge-to-edge system bars.
3. `C:\Users\satav\.cursor\skills\navigation-3\SKILL.md` & `C:\Users\satav\.cursor\skills\navigation-event\SKILL.md` — Jetpack Navigation 3 & smooth Predictive Back gestures.
4. `C:\Users\satav\.cursor\skills\camerax\SKILL.md` & `C:\Users\satav\.cursor\skills\litert-runtime\SKILL.md` — Real-time CameraX `ImageAnalysis` + LiteRT `.tflite` 7-segment scale OCR.
5. `C:\Users\satav\.cursor\skills\mlkit-agent-api\SKILL.md`, `C:\Users\satav\.cursor\skills\ml-kit-genai-prompt-api\SKILL.md`, `C:\Users\satav\.cursor\skills\appfunctions\SKILL.md`, & `C:\Users\satav\.cursor\skills\litert-lm\SKILL.md` — On-device AICore / LiteRT-LM vernacular Munim agent & Android `AppFunctions` exposure.
6. `C:\Users\satav\.cursor\skills\phone-number-verification\SKILL.md`, `C:\Users\satav\.cursor\skills\restore-credentials\SKILL.md`, `C:\Users\satav\.cursor\skills\credential-holder\SKILL.md`, & `C:\Users\satav\.cursor\skills\credential-verifier\SKILL.md` — Frictionless SIM-verified onboarding, Restore Credentials on phone replacement, and OpenID4VP/verifiable Work Passport credential architecture!
7. `C:\Users\satav\.cursor\skills\glance-canonical-layouts\SKILL.md` & `C:\Users\satav\.cursor\skills\glance-appwidget-updates-and-memory\SKILL.md` — Zero-RAM-bloat Jetpack Glance Karigar Home-Screen Balance & Pending-Confirm Widget!
8. `C:\Users\satav\.cursor\skills\jetpack-compose-performance\SKILL.md`, `C:\Users\satav\.cursor\skills\anr-audit-and-fix\SKILL.md`, `C:\Users\satav\.cursor\skills\r8-analyzer\SKILL.md`, & `C:\Users\satav\.cursor\skills\android-profiler\SKILL.md` — Zero jank on 2GB RAM Helio A22 devices, zero main-thread I/O ANRs, R8 full-mode `< 8 MB` APK shrinking.
9. `C:\Users\satav\.cursor\skills\android-intent-security\SKILL.md`, `C:\Users\satav\.cursor\skills\android-jni-security\SKILL.md`, `C:\Users\satav\.cursor\skills\android-permissions-security\SKILL.md`, & `C:\Users\satav\.cursor\skills\play-policy-insights\SKILL.md` — Security & Google Play policy compliance.
10. `g:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA\.cursor\skills\impeccable\reference\android.md` — Native Material 3 + Tola brand craft floor.

*(Architectural Triage Note for Remaining Specialized Android Skills: Explicitly document in `apps/android/ARCHITECTURE.md` why `wear-compose-m3`/`wear-widgets` [optional wrist haptic confirm companion note], `ink-app-builder` [avoided for signing because cryptographic Ed25519 + voice `Haan` beats forged finger-scribbles, optional only for custom ornament sketch attachment], and non-applicable targets [`agp-9-upgrade` if already on latest AGP, `leanback-to-compose-tv-migration`, `android-for-cars-parked-apps`, `media3-cast-integration`, `engage-sdk-integration`, `play-billing-library-version-upgrade`, `display-glasses-with-jetpack-compose-glimmer`, `ios-to-android`, `migrate-xml-views-to-jetpack-compose`, `verified-email`] are either cleanly scoped or consciously excluded per `karpathy-guidelines` so zero bloat enters the `< 8 MB` karigar APK!)*

### Step 0.2 — Read Context Baton, Audit ALL 42 Android Skills via War Room Council & Verify Toolchain
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`).
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-09.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, and `.planning/PIPELINE_STATE.json`.**
3. **MANDATORY ANDROID WAR ROOM SKILL ARBITRATION (All 42 Skills in Group 6 of `.planning/SKILL_COUNCIL_LEDGER.md`!):**
   - Inspect every single one of the **42 Android `SKILL.md` files** in `C:\Users\satav\.cursor\skills\` (including the specialized ones like `ink-app-builder`, `wear-compose-m3`, `leanback-to-compose-tv-migration`, `android-for-cars-parked-apps`, `display-glasses-with-jetpack-compose-glimmer`, `media3-cast-integration`, `engage-sdk-integration`, `play-billing-library-version-upgrade`, `agp-9-upgrade`, `ios-to-android`, `migrate-xml-views-to-jetpack-compose`, `verified-email`, `credential-issuer`).
   - Have the **Android Systems & Low-Spec Karigar War Room Council** debate each of the 42 skills: **never bloat the `< 8 MB` APK compulsorily** — adopt what makes Tola unbeatable on ₹6k phones & shop tablets (`ADOPT_FULL`), extract cross-cutting patterns where smart (`EXTRACT_TECHNIQUE`), and formally exempt unrelated hardware form-factors (`COUNCIL_EXEMPT`) with clear reasoning logged in `.planning/SKILL_COUNCIL_LEDGER.md` so **0 of the 42 Android skills remain `PENDING_AUDIT`!**
4. Check JDK 17/21 and Android SDK / `gradlew` availability on the machine (`ANDROID_HOME` / `sdkmanager` / `android` CLI per `android-cli/SKILL.md`); configure `local.properties` cleanly so `./gradlew assembleDebug`, `./gradlew testDebugUnitTest`, and `./gradlew assembleRelease` (with R8) build reproducibly without human intervention!

---

## 1. MISSION: ENGINEER THE ULTIMATE LOW-SPEC KARIGAR & COUNTER ANDROID APP (`apps/android`)
A ₹6,000 Redmi A2 / itel P40 with **2 GB RAM, 32 GB slow eMMC flash, cracked 720p screen, polishing compound on the user's fingers, and 1 bar of 2G/Edge inside a basement Zaveri Bazaar *karkhana*** is where Tola wins or dies. Build `apps/android` as a real, compiling, unit-tested, R8-shrunk Kotlin + Jetpack Compose application (`minSdk = 24`, `targetSdk = 35`) powered by `crates/tola-ledger-core` over JNI!

---

## 2. CHECKPOINTS TO EXECUTE (`CP-10-1` TO `CP-10-6`)

### `CP-10-1` — Gradle Multi-Module / Clean Package Setup + Rust JNI Integration
Structure `apps/android`:
- `:app` (Adaptive Compose UI, Navigation 3, Predictive Back, Glance AppWidget, AppFunctions);
- `:core:ledger-jni` (Kotlin wrapper around `crates/tola-ledger-core` JNI/UniFFI with safe fallback pure-Kotlin mirror for JVM host unit tests);
- `:core:database` (Room SQLite with WAL mode, append-only triggers, offline signed-event outbox + `WorkManager` exponential backoff sync to `gateway-go` `/v1/sync`);
- `:core:crypto` (Android Keystore Hardware-Backed StrongBox / TEE signing + SIM `phone-number-verification` + `restore-credentials` seamless device migration + **Shared Karkhana Multi-Worker PIN Switcher** for *Ostagar* + 10 artisans on 1 phone!);
- `:core:hardware` (USB-OTG Serial `UsbManager` driver for FTDI/CH340/CP210x/CDC-ACM shop balances + BLE GATT Balance Client + CameraX/LiteRT 7-segment `.tflite` Optical Scale Reader).

### `CP-10-2` — Hardware Scale Suite (`USB-OTG` + `BLE` + `CameraX` + `LiteRT` `.tflite` OCR)
Implement `:core:hardware` strictly following `camerax` + `litert-runtime` + `android-permissions-security`:
- Background `Executors.newSingleThreadExecutor()` for `ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST` (zero frame queue buildup on 2GB RAM!) + off-main-thread LiteRT `CompiledModel` initialization & `AutoCloseable` lifecycle cleanup;
- Enforces Prompt 03's **Mandatory Zero-Pan Check (`0.000 g ± 1 mg`)** → **5-Frame Stability Lock (`confidence ≥ 0.985`)** → **SHA-256 Frame Attestation**!

### `CP-10-3` — Adaptive Karigar & Jeweller Counter Compose Screens (`adaptive` + `impeccable/reference/android.md`)
- **Karigar Mode (Compact Phone):**
  - High-contrast Counter Alabaster / Hallmark Obsidian Material 3 theme using Tola's exact tokens & tabular `DM Mono` numerals;
  - **Zero-Literacy Audio-Visual Home:** Multi-shop fine-gold balance ring, pending co-sign card with auto-playing Sarvam Bulbul vernacular read-back, massive `64dp` `Haan` (Confirm + StrongBox Sign + `HapticFeedbackType.Confirm`) / `Na` (Voice/Icon Reject) buttons positioned cleanly in the lower thumb zone (easy to hit with wrist/knuckle if fingertips have polishing rouge!);
  - **1-Tap Transit Pass QR Screen** (works 100% offline in train/bus if stopped by police/GST checkpost!);
  - **Consented Digital Work Passport + OpenID4VP Verifiable Credential Holder (`credential-holder`)** + DPDP voice-guided consent toggles;
  - **Jetpack Glance Home-Screen Widget (`glance-canonical-layouts`):** Shows live fine-gold balance & pending signature badge directly on the Android home screen within strict RemoteViews bitmap memory budgets!
- **Jeweller / Counter Tablet Mode (Expanded WindowSizeClass):**
  - Two-pane list-detail layout (`adaptive` canonical layout): live USB-OTG/BLE scale readout on left, karigar ledger + instant WebSocket co-sign status + Rule 55 challan print on right!

### `CP-10-4` — On-Device Edge AI (`mlkit-agent-api` + `appfunctions` + `litert-lm` Fallback)
- Expose typed `@AppFunctionDeclaration` local tools (`getKarigarShopBalances`, `getPendingEvents`, `explainLastVariance`, `getVishwakarmaTxnProgress`) so Android's system assistant and the in-app `AgentRunner` (`com.google.mlkit:genai-agent`) can answer offline vernacular questions with **0 cloud latency and 0 mobile data cost**;
- Include clean `LiteRT-LM` (`com.google.ai.edge.litertlm`) engine manager (background executor, single-owner `AutoCloseable`, external model path outside APK) + instant offline template fallback when no model is downloaded!

### `CP-10-5` — Ruthless Low-Spec Optimization, R8 Shrinking & Security Audit
1. Run `jetpack-compose-performance` audit: verify `@Immutable` / `@Stable` UI state classes, `key` in every `LazyColumn`, derived state reads deferred to draw/layout lambdas where animated.
2. Run `anr-audit-and-fix`: verify zero Room, Keystore, USB, Camera, or LiteRT calls ever touch `Dispatchers.Main`.
3. Run `r8-analyzer`: configure `isMinifyEnabled = true`, `isShrinkResources = true`, clean `proguard-rules.pro` (keeping JNI & serialization entrypoints only), and record exact release APK size (**target `< 8 MB`**!).
4. Run `android-intent-security`, `android-jni-security`, and `android-permissions-security`: verify `android:exported="false"` on internal components, verified App Links on deep links, scoped runtime permissions, and zero cleartext traffic in prod `network_security_config.xml`.

---

## 3. EXIT GATES
- [ ] `./gradlew assembleDebug`, `./gradlew assembleRelease`, and `./gradlew testDebugUnitTest` pass with 0 errors (`testing-setup` JUnit + Roborazzi/Compose tests green).
- [ ] Release APK size measured and documented in `apps/android/BENCHMARKS.md` (`< 8 MB` target).
- [ ] All 42 Android skills in Group 6 of `.planning/SKILL_COUNCIL_LEDGER.md` audited by the War Room Council with explicit verdicts (`0` left `PENDING_AUDIT`).
- [ ] Write `research/handoffs/HANDOFF-10.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-10:COMPLETE</promise>`.
