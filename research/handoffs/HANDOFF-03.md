# HANDOFF-03 — Weighing Machine Hardware Protocols, Zero-Pan Anti-Fraud, OCR & Bench Rig (`COMPLETED`)

- **Completed At:** `2026-12-04T03:38:00+05:30`

## 1. Artifacts Produced & Self-Tested
1. `docs/03-engineering/HARDWARE.md` — Upgraded to TRL-6 Production Specification v2.0 (`4-Tier Connection Architecture`, `G.S.R. 71(E)` 7th Schedule Heading A Para `5(3)(vi)(b)` seal legality proof, `8-family` protocol matrix, `ZPLP-1` Zero-Pan Lock state machine, CameraX `1.7.0` + LiteRT `2.3.0` `CompiledModel` INT8 OCR spec).
2. `hardware/bench-rig-esp32/bench_rig_v2.ino` — Production ESP32-S3 + HX711 firmware (`115200 8N1` CDC-ACM + BLE NUS `6E400001-...`, 15-sample median + fixed-point integer EMA, `ZPLP-1` states, `CHAL` HMAC-SHA256 attestation, `ft=0` `NOT-FOR-TRADE` flag).
3. `hardware/emulator/scale_parser_and_emulator.py`, `hardware/emulator/ws_scale_emulator.mjs`, & `hardware/emulator/test_hardware_protocols.py` — Zero-float multi-make parser + `ZPLP-1` guard + replay curves verified `100%` green via Python unit tests & Node CLI.

## 2. Locked Hardware Contracts for Prompts `04`, `06`, `07`, `09` & `10`
- **Parser & `ZPLP-1` Porting:** Port exact `parse_scale_frame` + `ZplpZeroPanGuard` integer rules into `crates/tola-ledger-core::scale` (Prompt 06) so Web WASM (`apps/web`), Kotlin JNI (`apps/android`), and Go/Python share 100% byte-identical frame validation!
- **Android Hardware Wiring (Prompt 10):** Use `mik3y/usb-serial-for-android:3.12.0` (`UsbManager`), BLE NUS GATT with Android 12+ `BLUETOOTH_SCAN` (`neverForLocation`) + `BLUETOOTH_CONNECT`, and `CameraX 1.7.0` + `com.google.ai.edge.litert:litert:2.3.0` `CompiledModel` confined to a single-thread background dispatcher with `TensorBuffer` reuse and `xnnPackFlags = 0x23`.
