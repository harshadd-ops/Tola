# Tola Android (`apps/android`)

Native Kotlin + Jetpack Compose low-spec (`< 8 MB` APK, `2 GB RAM` target) mobile application for Karigars, *Karkhana Ostagars*, and Jeweller Counters:
- Direct Rust JNI (`crates/tola-ledger-core` via `jni`) for zero-float integer `mg` math, `TOLA-ED25519-STRICT` verification, and `ZPLP-1` balance parsing;
- Android Keystore (`StrongBox` → `TEE` fallback) + grease-proof `64dp` PIN & shared-phone *karkhana* switcher (`E-16`);
- Hardware balance capture via `usb-serial-for-android:3.12.0` (`UsbManager`), BLE NUS GATT, and `CameraX 1.7.0` + `LiteRT 2.3.0` (`CompiledModel`) INT8 7-segment display OCR;
- Room offline outbox + `Glance` home-screen balance widget + on-device `ML Kit GenAI` / `LiteRT-LM` vernacular Munim.
*(Implemented in full in Prompt 10.)*
