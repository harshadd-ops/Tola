# Hardware: Weighing Machine Protocols, Zero-Pan Anti-Fraud (`ZPLP-1`) & Edge OCR
> Project: Tola · Status: TRL-6 Production Specification v2.0 · Last updated: 2026-12-04
> Related: [Project Brief F-01, R-03, R-04](../00-overview/PROJECT_BRIEF.md) · [Validated 100-Pilot Spec](../00-overview/VALIDATED_100_PILOT_SPEC.md) · [Data Model E-08, E-18](DATA_MODEL.md) · [Models M-04](../04-ai/MODELS.md) · [Compliance](../06-security-compliance/COMPLIANCE.md) · [Hardware Corpus](../../research/real-world-corpus/03-weighing-hardware-and-protocols.md)

**Domain Iron Law (`F-01`):** *Weights come from the physical balance, never from a keyboard or spoken number.* Every byte entering Tola is parsed via **zero-float integer string arithmetic** directly into signed 64-bit integer milligrams (`mg`).

---

## 1. The 4-Tier Physical Connection Architecture (Zero-Barrier Onboarding)

Ordered from highest metrological & cryptographic assurance to emergency fallback:

| Tier | `ScaleReading.source` | Physical Transport | Target Platforms | Work Passport Tier |
|---|---|---|---|---|
| **Tier 1** | `serial` | Stamped Class I/II balance RS-232 / USB port via USB-C OTG cable (`FT232R 0403:6001`, `CH340 1A86:7523`, `CP2102 10C4:EA60`, `PL2303 067B:2303`) or Desktop Web Serial (`navigator.serial`) `[S259, S262]` | Native Kotlin Android (`mik3y/usb-serial-for-android:3.12.0` `[S260]`) + Desktop Chrome/Edge *(Note: Android WebView lacks `navigator.serial` `[S262]`!)* | **Tier-A Verified** |
| **Tier 2** | `ble` | External `MAX3232` (`±15 kV` ESD `[S261]`) + ESP32-S3 RS-232-to-BLE GATT NUS dongle (`6E400001-B5A3-F393-E0A9-E50E24DCCA9E`) powered via USB brick (or passive RS-232 `TxD` Y-tap beside existing slip printer) | Native Kotlin Android (`BLUETOOTH_SCAN` `neverForLocation` + `BLUETOOTH_CONNECT`) + Desktop/Android Chrome Web Bluetooth | **Tier-A Verified** |
| **Tier 3** | `display_ocr` | **Dual-Lock CameraX `1.7.0` + LiteRT `2.3.0` (`CompiledModel`)** INT8 7-segment display OCR (`< 350 KB`, `Apache-2.0` `[S415]`) capturing pan + Legal Metrology sticker + 7-segment LED/LCD across **5 consecutive frames over `1.2 s`** (`conf >= 0.985`, Laplacian blur gate, HSV glare saturation gate, `SHA-256` photo crop hash bound to `E-08`) | All sealed/legacy shop balances lacking an active RS-232 port | **Tier-B Optical** |
| **Tier 4** | `manual_dual` | Emergency Dual-Blind Entry: Jeweller and Karigar independently enter/confirm weight without seeing the other's screen; commits only on exact `mg` match | Remote historical settlement or broken camera fallback | **Badged `MANUAL_DUAL` (Excluded from Tier-A)** |
| *Demo / Rig* | `simulated` / `bench_rig` | Stage simulator or `hardware/bench-rig-esp32/bench_rig_v2.ino` (`for_trade=false`) | Hackathon stage & CI/E2E (`hardware/emulator/`) | **Excluded (`sandbox`)** |

---

## 2. Statutory Legal Metrology Seal Proof (`G.S.R. 71(E)`)

- **Class I / II Requirement (`[S265]`):** Under **The Legal Metrology Act, 2009** and **The Legal Metrology (General) Rules, 2011 (`G.S.R. 71(E)`), Rule 13 & Seventh Schedule, Heading A (*Non-Automatic Weighing Instruments*)**, precious-metal trade balances must be **Class I or Class II** with readability **`d = 1 mg` (`0.001 g`)** and verification scale interval **`e = 10 mg` (`e = 10d`)**, enclosed in a draft shield (`Kerala Rule 9(2)` `[S270]`), bearing a valid annual Inspector verification stamp (`E-18 verified_until`).
- **Why Plugging Into RS-232 / USB Does NOT Break the Lead Seal (`[S265, S266]`):**
  **Seventh Schedule, Heading A, Paragraph `5(3)(vi)(b)`** (adopting **OIML R 76-1 Clause `5.3.6.2`**) explicitly states that an external *protective interface* through which displayed weighing results or calibration parameters cannot be falsified ***"need not be secured."*** State Inspectors wire-and-lead seal only the enclosure calibration switch/jumper (`Paragraph 4(1)(ii)(d)`). Tola operates **100% read-only** on trade balances (never sending remote `TARE` or `CAL` commands to trade instruments) and forbids opening any balance housing.

---

## 3. Multi-Make Indian Jewellery Balance Protocol Matrix (`CP-03-1`)

Reference implementation & test suite: `hardware/emulator/scale_parser_and_emulator.py` & `crates/tola-ledger-core`.

| Make & Counter Models | Framing & Baud | Sample Raw Frame | Critical Parser & Cable Traps (`[S221]`–`[S261]`) |
|---|---|---|---|
| **Essae (`DS-852G`, `FB`)** | `9600 8N1`, `CR LF` | `ST,GS,+  40.000 g\r\n` / `US,GS,+  39.985 g\r\n` | Reject `NT` (net tare) unless explicit container tare active. |
| **Essae (`AJ`) / Sansui (`AJ`) / Shinko ViBRA** | `1200/9600` **`8N2` (2 stop bits!)**, DIN-5 | `+ 0040.00/0 G  S\r\n` | OIML Class II differentiated `1 mg` digit follows `/` (`/0`); `S` = stable, `U` = unstable `[S252]`. |
| **Mettler Toledo (`JE303G`, `ME`, `MS-TS` — MT-SICS)** | `9600 8N1`, `CR LF` (`DCE`) | `S S     40.000 g\r\n` · `S D ...` · `S +` · `S -` | **DANGER (`[S230]`):** DB9 **Pin 9 outputs `+12V`** — leave Pin 9 `NC`! `TxD` is on Pin 2 (`DCE` straight cable). |
| **Sartorius (`Entris II BCE223i-1xIN`, `GD` — SBI)** | `9600 8N1` or legacy `1200 7O1`, `CR LF` | `+  123.5[6] g\r\n` vs `+  123.5[6]    \r\n` | Bracketed `[6]` is OIML Class II `d=1 mg` digit `[S238]`; **blank unit bytes (`   `) mean UNSTABLE** `[S237]`. |
| **Citizen (`CX 220`, `CY 220`, `CG`) & Aczet (`CY 223`)** | `9600 8N1`, **26 bytes** | `S +   40.000 g\n\r` | **Reversed `LF CR` (`0x0A 0x0D`)** line terminator `[S240]`; stream splitter MUST split on `[\r\n]+`. |
| **Contech (`CA-223`, `CB`) / Wensar / Nitiraj Phoenix** | `2400/9600 8N1`, `CR LF` | `+  040.000 g ST\r\n` | **Cable Trap (`[S244]`):** Contech DB9 wires **Signal Ground on Pin 7** (not Pin 5)! |
| **Shimadzu (`ATX224R`, `AUW` UniBloc)** | `1200/9600 8N1`, `CR` or `CR LF` | `+   40.00[0] g\r\n` | Class I/II bracketed auxiliary digit `[S254]`. |
| **Tola Bench Rig v2 (`ESP32-S3 + HX711`)** | `115200 8N1` USB CDC + BLE NUS | `TOLA2,ST,GS,+  40.000 g,mg=40000,d=1,st=LK,ft=0,seq=42\r\n` | Hardware-hardcoded `ft=0` (`for_trade=false`) + `CHAL <nonce>` HMAC-SHA256 attestation (`hardware/bench-rig-esp32/bench_rig_v2.ino`). |

---

## 4. Mandatory 4-State Zero-Pan Lock Protocol (`ZPLP-1`) & 22 Physical Edge Cases

```text
[AWAITING_ZERO] --(3 frames |mg|<=1mg, ST, GS)--> [EMPTY_ZERO_VERIFIED (TTL 15s)]
       ^                                                        |
       | (Disconnect / NT Tare / ct Unit / >15s idle)           | (Ornament placed: mg > 1mg)
       +-------------------- [FAULT_ROLLBACK] <-----------------+
                                                                v
                     [LOCKED (Median mg)] <--(8 frames <=2mg spread, no thermal creep)-- [LOADING]
```

### Physical & Fraud Edge-Case Handling Matrix (`CP-03-3`)
1. **Hidden Pre-Tare Offset (`-200 mg` on return / `+200 mg` tray trick):** Blocked two ways: (a) any `NT`/`TR` net-mode frame triggers immediate `NET_TARE_FORBIDDEN`, and (b) `ZPLP-1` refuses to transition to `LOADING` unless `EMPTY_ZERO_VERIFIED` (`0.000 g ± 1 mg ST,GS`) was observed within `≤ 15 s`!
2. **Aftermarket RF Remote Load-Cell PCB Fraud (`17` arrested in Bengaluru `[S272]`):** Periodic **Stamped Reference Check-Weight Challenge** prompts the counter to place its stamped `10.000 g` / `50.000 g` weight (`±2 mg` pass gate) and logs calibration drift to `E-18`.
3. **Ceiling Fan / AC Draft Oscillation (`±3–15 mg` flicker):** Spread `> 2 mg` across the 8-frame (`~1.5 s`) window holds state in `LOADING` and displays *"Close glass draft shield — fluctuating ±X mg"*.
4. **Warm Freshly-Soldered Gold Convective Lift (`5–25 mg` light reading `[S276]`):** Monotonic upward creep (`>= +4 mg` across 8 frames as warm piece cools on pan) raises `THERMAL_CONVECTION_DRIFT` until cooled to ambient temperature.
5. **Wrong Unit Button Pressed (`ct`, `tola`, `oz`, `dwt`):** `ct` (`1 ct = 200 mg` exact integer) is accepted **solely** when `unit_mode = "carat_stones"` for separate diamond/stone packet weighing; non-`g` units during bullion/ornament weighing trigger hard `INVALID_UNIT` rejection!
6. **USB Unplug / BLE Drop / Power-Cut Inverter Switchover:** `on_disconnect()` rolls state back to `AWAITING_ZERO` with zero partial ledger writes while preserving order selection in IndexedDB / Room.
7. **Wet / Acid-Pickled / *Dori* Thread / *Lac* / Wax Returns:** Explicit counter return checklist deducts `stone_mg`, `lac_wax_mg`, and `enamel_spring_thread_mg` before computing `net_metal_mg`.
8. **Expired Legal Metrology Certificate (`verified_until < today`):** Hard compliance banner + blocks `Tier-A` trade attestation until re-stamped.
9. **CameraX + LiteRT `2.3.0` Display OCR Hardening (`Tier 3`):**
   - Runs `com.google.ai.edge.litert:litert:2.3.0` `CompiledModel` on a dedicated single-thread executor (`stageModelAsset` in `noBackupFilesDir`, `xnnPackFlags = 0x23`, reused `TensorBuffer`s, zero `org.tensorflow.lite.*` legacy imports, zero `GPL/AGPL` code `[S412, S413]`).
   - Requires simultaneous detection of pan/sticker + 7-segment ROI, `>= 0.985` digit & decimal-point confidence across **5 consecutive frames (`1.2 s`)**, Laplacian sharpness check, and HSV specular-glare check before binding `photo_sha256` into `E-08` and speaking the result aloud via Sarvam Bulbul TTS.
