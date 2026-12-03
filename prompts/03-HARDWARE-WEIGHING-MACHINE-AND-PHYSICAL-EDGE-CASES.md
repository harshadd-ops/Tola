# PROMPT 03 — REAL-WORLD WEIGHING MACHINE HARDWARE, PROTOCOLS, OCR & PHYSICAL EDGE CASES

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 03 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.cursor\skills\camerax\SKILL.md` — Android CameraX low-latency `ImageAnalysis` pipeline, exposure/focus lock, torch/glare handling for 7-segment displays.
2. `C:\Users\satav\.cursor\skills\litert-runtime\SKILL.md` — On-device `.tflite` `CompiledModel` inference for real-time 7-segment scale OCR & display tamper detection.
3. `C:\Users\satav\.cursor\skills\projected-hardware\SKILL.md` & `C:\Users\satav\.cursor\skills\android-permissions-security\SKILL.md` — Hardware peripheral permissions (USB OTG, BLE `BLUETOOTH_SCAN`/`CONNECT`, Camera).
4. `C:\Users\satav\.cursor\skills\gstack-plan-eng-review\SKILL.md` — Hardware-to-ledger state machine, failure modes, and edge-case engineering lock.
5. `C:\Users\satav\.cursor\skills\gsd-spec-phase\SKILL.md` — Zero-ambiguity hardware & protocol specification.
6. `C:\Users\satav\.claude\skills\war-room-council\SKILL.md` — Adversarial Dark-Hat hardware spoofing & Legal Metrology compliance challenge.
7. `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Checkpoint & `<promise>` discipline.

### Step 0.2 — Initialize / Resume Goal & Read Context Baton
1. Load Cursor dynamic tools (`CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`, `WebSearch`, `WebFetch`).
2. **Read `.planning/CONTEXT_BATON.md`, `research/handoffs/HANDOFF-02.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `docs/03-engineering/HARDWARE.md`, `research/real-world-corpus/03-weighing-hardware-and-protocols.md`, and `docs/00-overview/VALIDATED_100_PILOT_SPEC.md`.**
3. **Unattended & Skill Council Rule:** Never pause for human prompts. Have the Hardware War Room Council evaluate `camerax`, `litert-runtime`, `projected-hardware`, `android-permissions-security`, `gstack-plan-eng-review`, and `gsd-spec-phase` on merit and record verdicts in `.planning/SKILL_COUNCIL_LEDGER.md`.
4. Save checkpoints (`CP-03-1`..`CP-03-5`) incrementally so any interruption resumes cleanly.

---

## 1. MISSION: SOLVE EVERY PHYSICAL-WORLD WEIGHING CONNECTION & FRAUD EDGE CASE
A digital gold ledger is worthless if the weight entering it can be spoofed, blocked by a missing cable, broken by Legal Metrology seal rules, or confused by a ceiling fan! Engineer and write both the **definitive hardware protocol specification** AND the **reusable multi-make parser/firmware/OCR reference assets** so Tola works in **100% of Indian jewellery shops on Day 1** — whether the shop has a ₹65,000 Mettler Toledo Class II `1 mg` balance, an Essae DS-852G with RS-232, or an older sealed balance with NO data port at all!

---

## 2. CHECKPOINTS TO EXECUTE (`CP-03-1` TO `CP-03-5`)

### `CP-03-1` — Multi-Make Indian Jewellery Balance Protocol Matrix & Deterministic Parser Spec
Using scraped datasheets/manuals from Prompt 01 (and running targeted `WebSearch`/`WebFetch` if any model detail is missing), specify exact framing, baud rate, parity, stability tokens, tare/gross/net flags, and overload/underload tokens for:
1. **Essae DS-852G / AJ / FB Series** (widely used in Karnataka/South India jewellery counters);
2. **Mettler Toledo Standard Interface Command Set (MT-SICS)** (`S`, `SI`, `SIR` responses: `S S     40.000 g`, `S D ...`, `S +` overload, `S -` underload);
3. **Sartorius SBI /Menu Protocol** (`+   40.000 g  ` vs unstable blank unit);
4. **Citizen Scales (CX / CY / CG Series)** & **Contech (CA / CB Series)** & **Wensar / Aczet / Phoenix** continuous ASCII output;
5. **Tola ESP32-S3 Bench Rig Protocol (`TOLA-RIG-V2`)** over both USB CDC-ACM Serial (`115200 8N1`) and BLE GATT Notify Service (with signed device nonce challenge-response + explicit `for_trade=false` hardware flag).

 enforces **Zero-Float Integer Milligram Parsing**:
- Every parser converts ASCII digits directly to `int64` milligrams (`"40.000"` → `40000`, `"40.12"` → `40120`), rejecting float intermediates, negative net values on issue, `US` (unstable) frames, and jumps violating stability window (`Δ ≤ 2 mg` across ≥ 8 consecutive frames over `1,500 ms`).

### `CP-03-2` — The 4-Tier Physical Connection Architecture (Zero-Barrier Shop Onboarding)
Argue and lock all 4 capture tiers, ordered by cryptographic/metrological assurance:
- **Tier 1 — Direct Wired USB-OTG / Web Serial (`source = "serial"`):**
  - Shop Android phone/tablet via ₹180 USB-C OTG + FTDI/CH340/CP210x RS-232 cable (`UsbManager`), OR Shop Chrome desktop via Web Serial API.
  - **Legal Metrology Seal Verification:** Explicitly verify & document why plugging into an external factory RS-232 DB9 port does *not* break the Legal Metrology lead/wire housing seal, whereas opening an enclosure *does* (and forbid any internal modification of trade balances!).
- **Tier 2 — Plug-in External RS-232-to-BLE Dongle (`source = "ble"`):**
  - External DB9 BLE dongle powered via USB brick so counter staff have zero cables attached to their phone while walking around the counter.
- **Tier 3 — Dual-Lock CameraX + LiteRT 7-Segment Optical Capture (`source = "display_ocr"`):**
  - For shops whose balance has **no RS-232 port** or whose port is disabled:
    - Require **simultaneous framing** of (a) the pan/ornament + Legal Metrology stamp sticker AND (b) the illuminated 7-segment display;
    - Run on-device LiteRT `.tflite` 7-segment digit + decimal-point recognizer across **5 consecutive frames over 1.2 s** (`confidence ≥ 0.985`, identical mg value across all 5 frames, zero motion-blur variance via Laplacian sharpness check, glare/reflection warning if HSV value saturates segment gaps);
    - Compute SHA-256 of the captured photo + crop bounding box and bind it into `ScaleReading` (`E-08`) so either party or the ADK Forensic Mediator can visually inspect the exact balance photo during any dispute!
- **Tier 4 — Emergency Dual-Blind Manual Entry (`source = "manual_dual"`):**
  - Only when camera fails or remote reconciliation occurs: Jeweller and Karigar independently enter/speak the weight without seeing the other's input; only commits if exact match, permanently badged `MANUAL_DUAL` in ledger & Work Passport.

### `CP-03-3` — Comprehensive Physical & Fraud Edge-Case Catalog (20+ Scenarios Solved)
Document exact state-machine handling for all 20+ real-world edge cases:
1. **Ceiling fan / AC draft oscillation** (`±3–15 mg` flicker on `1 mg` Class II balance with open draft shield) → UI prompts *"Close glass draft shield — reading fluctuating ±8 mg"* with live stability ring;
2. **Pre-tare / hidden negative offset fraud** (jeweller tares `-0.200 g` before placing ornament on return, or places `+0.200 g` tare on issue) → Require mandatory **Zero-Pan Check (`0.000 g ± 1 mg` stable reading within ≤ 15 s prior to weight lock)** in the capture sequence! *(Huge anti-fraud breakthrough!)*;
3. **Cable unplugged / BLE drop mid-weighing** → Instant state rollback to `AWAITING_STABLE_ZERO`, zero partial writes;
4. **Power cut / inverter switchover resetting balance** → Detect `0.000` reset / serial disconnect, preserve draft order metadata in local storage/Room, re-verify zero pan on power restore;
5. **Batch weighing vs per-piece weighing** (e.g., 6 bangles weighed together vs individually; stone packet weighed separately before *jadai*);
6. **Wet / acid-pickled / wax-filled / thread-tied (*dori*) returns** → Explicit counter checklist toggle (*Dori/Thread weight*, *Lac/Wax weight*, *Stone packet ref*);
7. **Expired Legal Metrology annual verification stamp** (`verified_until < today`) → Hard warning banner on counter + recorded in `E-18` audit trail;
8. **Scale unit switched to `ct` (carats) or `tola` or `oz` instead of `g`!** → Parser strictly inspects unit suffix (`g` vs `ct`); converts `ct` (`1 ct = 200 mg` exact integer!) ONLY for stone sub-weighing when `unit_mode = "carat_stones"`, and **hard-rejects** non-gram units on gold bullion/ornament weighing!

### `CP-03-4` — Build Production ESP32-S3 + HX711/ADS1232 Firmware & Hardware Test Simulator
Create `hardware/bench-rig-esp32/`:
1. Production-clean Arduino/ESP-IDF firmware (`bench_rig_v2.ino`) supporting USB-Serial + BLE GATT Notify, 15-sample median + EMA filter, `ZERO_CHECK` → `WEIGHT_LOCK` state machine, NVS calibration, and hardware `NOT-FOR-TRADE` attestation banner.
2. Deterministic **Virtual Serial / WebSocket Balance Emulator (`hardware/emulator/`)** that replays realistic noisy load-cell curves (fan draft oscillation, zero-pan check, tare-fraud attempt, `ct`-unit mistake, Mettler MT-SICS / Essae / Citizen ASCII frames) so automated E2E tests and live Bangalore Palace stage demos can demonstrate every hardware edge case reproducibly!

### `CP-03-5` — Update `docs/03-engineering/HARDWARE.md`
Sync `docs/03-engineering/HARDWARE.md` with all verified protocols, the Mandatory Zero-Pan Check anti-fraud protocol, Legal Metrology compliance rules, and CameraX/LiteRT OCR architecture.

---

## 3. EXIT GATES
- [ ] Multi-make parser specification (Essae, Mettler MT-SICS, Sartorius, Citizen/Contech, Tola Rig) complete with test vectors (including `ct` rejection, tare fraud, unstable `US` rejection, zero-pan check).
- [ ] `hardware/bench-rig-esp32/bench_rig_v2.ino` and `hardware/emulator/` written and self-tested.
- [ ] `docs/03-engineering/HARDWARE.md` updated and consistent with `VALIDATED_100_PILOT_SPEC.md`.
- [ ] Write `research/handoffs/HANDOFF-03.md` AND update `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, and `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-03:COMPLETE</promise>`.
