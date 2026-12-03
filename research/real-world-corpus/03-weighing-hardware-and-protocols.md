# 03 — Real Jewellery Weighing Machines, Serial/BLE Protocols, Legal Metrology Seals & Fraud Vectors (`CP-01-3`)

> **Corpus Wave:** `CP-01-3` (3-Hop Recursive Hardware, Protocol, Statutory & Forensic Scrape)  
> **Verified Sources:** **57 deduplicated real `https://` URLs (`[S221]`–`[S277]`)** in `research/real-world-corpus/sources-cp01-3.jsonl`  
> **Target Pilot Readiness:** 100 Indian jewellery shops & *karkhanas* across Bengaluru (Avenue Road / Chickpet), Mumbai (Zaveri Bazaar), Kolkata / Howrah (Bowbazar / Domjur / Singur), Chennai / Coimbatore, Thrissur, Ahmedabad / Rajkot / Surat, Hyderabad, and Jaipur.

---

## 1. Executive Hardware Reality Check (What Naive Demos Miss)

Most hackathon prototypes assume a gold scale emits clean JSON or uniform `40.000\r\n` strings over Web Serial on every device. Multi-hop scraping of **10 OEM balance families**, **India's Legal Metrology (General) Rules, 2011 (`G.S.R. 71(E)`)**, **OIML R 76-1**, and **2023–2026 police/metrology raids** exposes **8 critical ground truths** that directly shape Tola's hardware and Rust/Go/Kotlin parser architecture:

1. **External RS-232 / USB Peripheral Connection Does NOT Break the Legal Metrology Lead Seal (`[S265]`, `[S266]`):** Under **Rule 13 & Seventh Schedule, Heading A, Paragraph 5(3)(vi)(b) of The Legal Metrology (General) Rules, 2011** (adopting **OIML R 76-1 Clause 5.3.6.2**), any "protective interface" through which calibration factors or displayed primary indications cannot be falsified **"need not be secured."** State Legal Metrology Officers lead-seal the **internal calibration jumper/switch screw** (`Paragraph 4(1)(ii)(d)`), leaving the rear DB9 / DIN-5 / Mini-DIN RS-232 port legally open for POS, BIS assaying (`[S256]`), and Tola capture!
2. **Schedule Trap Corrected (`Seventh Schedule` vs `Eighth Schedule`):** Under Rule 13 of the 2011 Rules (`[S265]`), **Non-Automatic Weighing Instruments (NAWI)** are governed by **Seventh Schedule — Heading A** (whereas Eighth Schedule covers volumetric/measuring instruments such as dispensing pumps and clinical thermometers).
3. **Class II Auxiliary Indicating Digit (`e = 10d`, e.g., `d = 1 mg`, `e = 10 mg`) Emits Brackets or Slashes in ASCII (`[S238]`, `[S252]`, `[S254]`, `[S266]`):** Verified Class II balances with differentiated `1 mg` digits transmit `+  123.5[6] g\r\n` (Sartorius / Shimadzu) or `+ 0040.00/0 G  S\r\n` (Shinko Denshi ViBRA / Essae AJ / Sansui AJ). Naive float parsers crash on `[6]` or `/0`!
4. **Reversed Line Terminators & Legacy Framing Quirks (`[S237]`, `[S240]`, `[S252]`, `[S253]`):**
   - **Citizen / Aczet (`CX`/`CY`/`CG`)** outputs 26 bytes ending in **reversed `LF CR` (`0x0A 0x0D`)**, NOT `CR LF` (`[S240]`)!
   - **Essae AJ & Sansui AJ (Shinko ViBRA OEM)** use **DIN 5-pin** connectors and **2 stop bits (`8N2`)** (`[S252]`).
   - **Legacy Sartorius (`GD`/`TE`/`Entris`)** defaults to **`1200` baud, `7-bit`, `Odd` parity (`7O1`)** with hardware `CTS/DTR` handshake, and **suppresses the unit symbol (`   `) when unstable** (`[S237]`, `[S238]`).
   - **Shimadzu (`ATX`/`AUW`)** defaults to standalone **`CR` (`0x0D`)** termination (`[S253]`, `[S254]`).
5. **Pinout Landmines That Fry Adapters (`[S230]`, `[S244]`, `[S261]`):**
   - **Mettler Toledo (`JE`/`ME`/`MS-TS`)** puts **`+12V` (40 mA)** on **DB9 Pin 9** for auxiliary displays (`[S230]`) — cables MUST leave Pin 9 unconnected (`NC`). Also Pin 2 is `TxD` (DCE layout → straight DB9 cable to PC/USB-Serial), whereas **Citizen/Aczet** puts `TxD` on Pin 3 (DTE layout → null-modem crossover cable) (`[S240]`).
   - **Contech (`CA`/`CB`/`CAS`/`CBB`)** wires **Signal Ground on DB9 Pin 7** (legacy DB25 convention on a 9-pin shell!) instead of Pin 5 (`[S244]`, `[S245]`).
   - Connecting `±12V` EIA-232 directly to a `3.3V` ESP32-S3 GPIO destroys the chip; a **`MAX3232` (`3.0–5.5V` charge-pump transceiver with `±15 kV` ESD protection)** is mandatory (`[S261]`).
6. **`navigator.serial` Fails Inside Android WebViews (`[S259]`, `[S262]`):** MDN's 2026 compatibility table confirms **Android `WebView` has zero `Web Serial API` support** (`[S262]`). Furthermore, budget USB-UART cables (`CH340G`, `FT232R`, `CP2102`, `PL2303`) are USB Vendor-Specific (`Class 0xFF`), not CDC-ACM (`Class 0x02`). This validates Tola's split architecture: native **`mik3y/usb-serial-for-android` (`v3.12.0`)** (`[S259]`, `[S260]`) on the `< 8 MB` Kotlin Android app + **`navigator.serial` / Web Bluetooth NUS (`6E400001-...`)** (`[S262]`, `[S263]`) on Desktop Chrome/Edge.
7. **68.4% Real-World Showroom Non-Compliance (`[S274]`, `[S275]`):** In January 2026, Gujarat Legal Metrology surprise-raided 370 jewellery showrooms and booked **253 prosecution cases (`68.4%`)** for expired stamps, missing standard check weights, and short weight (`[S274]`). Agartala raids seized jewellery scales drifting by **`15–50 mg`** (`[S275]`).
8. **Warm Freshly-Soldered Gold Reads LIGHTER (`[S276]`):** Due to upward convective air currents (*dynamic buoyancy*), an ornament still warm from annealing, soldering, pickling, or blow-drying reads **`5–20 mg` lighter** on a `1 mg` balance (`[S276]`) — falsely accusing the *karigar* of excess *ghaat* unless acclimatized to room temperature!

---

## 2. Master Matrix of 10 Real Jewellery Balance Brands Used in India

| # | Brand & Key Indian Models | Sensor Technology | Accuracy Class & Typical `Max / d / e` | Rear Port & Connector | Factory Serial Settings | Draft Shield & Power Backup | Sources |
|---|---|---|---|---|---|---|---|
| 1 | **Essae-Teraoka** `AJ-220E`, `AJ-320E`, `AJ-420E`, `AJ-620E` | Tuning-Fork (`MMTS`, Shinko OEM) | **Class II** · `220g–620g`, `d = 1 mg`, `e = 10 mg` | **Standard RS-232C** (DIN 5-pin) | `1200–9600` (`8N2`) | Standard windshield; `AC 230V / DC 9V` + battery | `[S222]`, `[S223]`, `[S252]` |
| 2 | **Essae-Teraoka** `FB-200`, `FB-300` / `DS-852G` | `FB`: EMFC (`MFRT`) · `DS-852G`: Load Cell | `FB`: **Class I** (`200/300g`, `d = 1 mg`) · `DS-852G`: **Class II** (`300g/5mg`, `600g/10mg`) | `FB`: **Standard RS-232C** · `DS-852G`: **Optional RS-232** (DB9) | `9600 8N1` (`C10–C23` menu codes) | `FB`: glass draft shield, Green VFD · `DS-852G`: `6V/4Ah` SLA battery, dual Green VFD | `[S221]`, `[S224]`, `[S225]`, `[S228]` |
| 3 | **Mettler Toledo** `JE203G`, `JE303G`, `JE503G`, `JE3002G`, `ME`, `MS303TS` | MonoBloc / EMFC | **Class II** (`/A`, `/M` legal-for-trade) · `220g–520g`, `d = 1 mg`, `e = 10 mg` (`JE703C`: `0.1 mg` Class I) | **Standard RS-232C** (DB9 Female, DCE) + USB on `MS-TS` + optional BLE | `9600 8N1`, `XON/XOFF` or `None`, `CR LF` (`MT-SICS`) | 173 mm glass draft shield; `AC/DC` adapter | `[S229]`–`[S236]` |
| 4 | **Sartorius** `Entris II`, `Quintix Pro`, `GD603` / `GE` / `TE` Carat & Gold | Monolithic EMFC | **Class I / II** · `220g–620g`, `d = 1 mg` (`0.1 mg` carat), `e = 10 mg` | **Standard RS-232** (DB9 / DB25 on legacy) + USB-C on Entris II | Legacy: `1200 7O1` (`CTS/DTR`) · Entris II: `9600 7O1` / `8N1` (`SBI` / `SICS`) | Glass draught shield (`172 mm`); mains adapter | `[S237]`, `[S238]`, `[S258]` |
| 5 | **Citizen Scales** `CX 220` (Class I), `CY 220` / `CY 220C` (Class II), `CG 613` / `CG 1202` | EMFC (`CX`/`CY`) / Load Cell (`CG`) | `CX 220`: **Class I** (`220g`, `d = 0.1 mg`) · `CY 220C`: **Class II** (`220g`, `d = 1 mg`, `e = 10 mg`) | **Standard RS-232** (DB9 Female, DTE) + optional USB | `1200` or `9600`, `8N1` / `8O1`, `No Handshake`, **`LF CR`** | Glass draft shield (`CX`/`CY`); `13V DC` | `[S239]`, `[S240]` |
| 6 | **Aczet** (formerly Citizen India) `CY 223`, `CY 323`, `CY 513`, `CY 1003`, `CY 223C`, `CG` | `MONO-TECH` EMFC (`CY`) / IP65 Al Load Cell (`CG`) | **Class II** · `120g–1000g`, `d = 1 mg`, `Min = 20 mg` (`CY-C`: motorized internal cal) | **Standard RS-232C** (DB9 Female) + optional USB | `9600` / `1200` `8N1`, 26-char Citizen/Aczet grammar | `158.5 mm` chamber draft shield (`CY`); built-in battery on `CG` | `[S241]`, `[S242]`, `[S243]` |
| 7 | **Contech Instruments** (Navi Mumbai) `CA-123`, `CA-223`, `CA-323`, `CBB-360D`, `CBB-600`, `CA-1202` | EMFC (`CA` `1 mg`) / High-Res ADC Load Cell (`CBB`) | **Class II** · `CA-223`: `220g / 1 mg`; `CBB-360D`: dual-range `60g/1mg` & `300g/10mg` | **Standard Bi-Directional RS-232** (DB9 w/ **Pin 7 GND!**) | `2400` or `4800` (or `9600` on Gem series), `8N1`, `No Handshake` | Standard breeze shield (`CA-x23`); backlit LCD or VFD | `[S244]`, `[S245]`, `[S246]` |
| 8 | **Wensar** `PGB200`, `PGB220`, `PGB301`, `PGB321`, `MAB220` | High-Precision Load Cell / EMFC | **Class II** (Legal Metrology Model Approved, HSN `90160010`) · `200g–330g`, `d = 1 mg` (`MAB`: `0.1 mg`) | **Standard RS-232C** (DB9) | `2400` / `9600` `8N1` | Draft shield (`Ø80–90 mm` pan) + **in-built rechargeable battery** | `[S247]`, `[S248]` |
| 9 | **Nitiraj PHOENIX** (Jalgaon) `Gold Series`, `Gold Series VFD`, `PJC` / `PHG` | Precision Load Cell | **Class II** (Legal Metrology Verification & Stamping Plate) · up to `1000g`, `5 mg` / `10 mg` / `1 mg` | **Standard RS-232** serial (PC / Printer) + extra customer display port | `2400` / `9600` `8N1` continuous or `PRINT` stream | Optional wind shield, Red LED or Green VFD, built-in battery + solar option | `[S249]`, `[S250]` |
| 10 | **Sansui** `AJ 220`, `AJ 420`, `JW 300`, `JW 600`, `HTR 220` & **Shimadzu** `ATX224`, `AUW220D` | Sansui `AJ`: Shinko Tuning-Fork · Shimadzu: `UniBloc` monolithic alloy | Sansui `AJ 220/420`: **Class II** (`1 mg`); `HTR 220` & Shimadzu `ATX/AUW`: **Class I** (`0.1 mg` / `0.01 mg`) | Sansui `AJ`: **DIN 5-pin RS-232C** · Shimadzu: `IFB-102A` DB9 RS-232C | Sansui `AJ`: `1200–9600 8N2` · Shimadzu: `1200–9600 8N1` (`CR` delimiter) | Draft shield standard; `6V` battery on Sansui `JW` | `[S251]`, `[S252]`, `[S253]`, `[S254]` |

---

## 3. Exact RS-232 ASCII Frame Grammars & Byte Layouts (Zero-Guesswork Spec for `tola-scale-parser`)

Every byte below is extracted directly from OEM reference manuals (`[S234]`, `[S237]`, `[S238]`, `[S240]`, `[S244]`, `[S252]`, `[S253]`, `[S254]`, `[S255]`). **`crates/tola-ledger-core`** (and Go/Kotlin edge drivers) MUST parse weight strings deterministically into **integer milligrams (`i64`)** — never IEEE-754 floats!

### Grammar A — Mettler Toledo `MT-SICS` (`JE`, `ME`, `MS-TS`, `ML-T`, `NewClassic`) `[S234]`, `[S235]`
- **Transport:** `9600 8N1` (default), `XON/XOFF` or `None`, terminator `CR LF` (`0x0D 0x0A`).
- **Host Polling Commands (Safe Read-Only Subset):**
  - `I4\r\n` → Returns factory serial number: `I4 A "B123456789"\r\n` (bound into Tola Event `E-08`!).
  - `SI\r\n` → Send net weight **immediately** (stable or dynamic).
  - `S\r\n` → Wait and send next **stable** weight (or `S I\r\n` on stability timeout).
  - `SIR\r\n` → Continuous immediate streaming (~10 Hz on `JE3002G` `[S236]`).
- **Exact Response Byte Layout:**
  ```text
  Byte:  1   2   3   4   5   6   7   8   9  10  11  12  13  14  15  16  17  18
  Char: 'S' ' ' 'S' ' ' ' ' ' ' ' ' ' ' '4' '0' '.' '0' '0' '0' ' ' 'g' \r  \n
  Hex:   53  20  53  20  20  20  20  20  34  30  2E  30  30  30  20  67  0D  0A
  ```
  - **Byte 1:** `'S'` (`0x53`).
  - **Byte 3 (Status):** `'S'` = **Stable**; `'D'` = **Dynamic / Unstable** (e.g. `S D     129.07 g\r\n`); `'I'` = Busy / not executable; `'+'` = Overload (`S +\r\n`); `'-'` = Underload / pan removed (`S -\r\n`).
  - **Bytes 5–14:** 10-character right-aligned ASCII weight including `-` sign and `.` decimal point.
  - **Byte 15:** `' '` (`0x20`) separator before variable-length unit (`g`, `mg`, `ct`, `ozt`, `dwt`).

### Grammar B — Sartorius `SBI` 16-Byte & 22-Byte Formats (`Entris`, `Entris II`, `Quintix`, `GD`, `TE`) `[S237]`, `[S238]`
- **Transport:** Legacy factory `1200 7O1` (`CTS/DTR`); Entris II factory `9600 7O1` (configurable `9600 8N1`). Host print poll: `ESC P\r\n` (`0x1B 0x50 0x0D 0x0A`).
- **16-Byte Standard Frame (Positions 1–16):**
  ```text
  Pos:   1   2   3   4   5   6   7   8   9  10  11  12  13  14  15  16
  Stable:+  ' ' ' ' ' ' '4' '0' '.' '0' '0' '0' ' ' 'g' ' ' ' ' \r  \n
  Class2:+  ' ' '1' '2' '3' '.' '5' '[' '6' ']' ' ' 'g' ' ' ' ' \r  \n
  Dynmc: +  ' ' ' ' ' ' '4' '0' '.' '0' '1' '2' ' ' ' ' ' ' ' ' \r  \n
  ```
  - **22-Byte ID Frame:** Prepends 6-byte ID code (`Pos 1–6`, e.g., `'N' ' ' ' ' ' ' ' ' ' '` when tared/net, `'G     '` gross, `'T1    '` tare) before the 16-byte payload (`[S237]`, `[S238]`).
  - **Stability Detection Rule:** When dynamic/unstable, Positions 12–14 (Unit) are **all spaces (`0x20 0x20 0x20`)**! Only when mechanical equilibrium is reached does Sartorius populate `'g  '` or `'ct '` (`[S238]`).
  - **OIML Class II Differentiated Digit:** Legal-for-trade balances with `e = 10 mg, d = 1 mg` wrap the final `d` digit in `[` and `]` (e.g. `123.5[6]`) (`[S238]`). Overload = `      High      \r\n`; Underload (pan lifted!) = `      Low       \r\n`.

### Grammar C — Shinko Denshi `ViBRA` 14/15/16-Byte Format (`Essae AJ-220E/620E` & `Sansui AJ-220/420`) `[S251]`, `[S252]`
- **Transport:** `1200 / 2400 / 4800 / 9600` bps, `8` data bits, **`2` stop bits (`8N2`)**, terminator `CR LF` (`0x0D 0x0A`).
- **7-Digit Format (15 Bytes, or 16 Bytes with Class II `/` Auxiliary Delimiter):**
  ```text
  Pos:   1   2   3   4   5   6   7   8   9  10  11  12  13  14  15  16
  Std:  '+' ' ' '0' '4' '0' '.' '0' '0' '0' ' ' 'G' ' ' 'S' \r  \n
  Aux:  '+' ' ' '0' '4' '0' '.' '0' '0' '/' '0' ' ' 'G' ' ' 'S' \r  \n
  ```
  - **`P1` (Byte 1):** `'+'` (`0x2B`), `'-'` (`0x2D`), or `' '` (`0x20`).
  - **`D1..D8/D9`:** Leading-zero-suppressed digits, `'.'` (`0x2E`), and optional `'/'` (`0x2F`) immediately preceding the auxiliary `d` digit (`[S252]`).
  - **`U1 U2` (2 Bytes):** `' G'` (`0x20 0x47`) = Gram, `'CT'` (`0x43 0x54`) = Carat, `'to'` (`0x74 0x6F`) = Tola (`11.6638 g` — must be rejected or explicitly flagged if shop is not in metric grams, since Legal Metrology Act Sec 5–8 mandates metric `g`/`mg`!).
  - **`S1` (1 Byte):** Limit judgment (`' '` none, `'L'` low, `'G'` good, `'H'` high).
  - **`S2` (1 Byte):** **`'S'` (`0x53`) = Stable**, **`'U'` (`0x55`) = Unstable**, **`'E'` (`0x45`) = Error**!

### Grammar D — Citizen Scales / Aczet 26-Byte Reversed-EOL Format (`CX 220`, `CY 220`, `CY 223`, `CG`) `[S240]`, `[S241]`
- **Transport:** `1200` or `9600` baud, `8N1` (or `8O1`), `No Handshake`. Host poll command: `[W]` (`0x5B 0x57 0x5D`).
- **Exact 26-Byte Layout:**
  ```text
  Pos:  1..4     5    6..20 (15 chars, space-padded)   21  22..24  25  26
  Char: "    "  '+'  "       40.0000"                  ' '  "g  "  \n  \r
  Net:  "N1  "  '+'  "       38.1200"                  ' '  "g  "  \n  \r
  ```
  - **CRITICAL:** Byte 25 is **`LF` (`0x0A`)** and Byte 26 is **`CR` (`0x0D`)** (`[S240]`). Special 26-byte error frames carry `OL` (overload) or `UL` (underload / missing pan). ID prefix `"N   "` or `"N1  "` indicates Net/tared mode!

### Grammar E — Contech Instruments 15-Byte Format (`CA-223`, `CAS`, `CAH`, `CBB-600`) `[S244]`, `[S245]`
- **Transport:** `2400`, `4800`, or `9600` baud, `8N1`, `No Handshake`. Host single-shot poll: `W1` (`0x57 0x31`).
- **Exact 15-Byte Layout:** `<+/->WWWWWW.WW  g\r\n` (e.g., `+000085.12  g\r\n` or `+00040.000  g\r\n`, `0x2B ... 0x20 0x20 0x67 0x0D 0x0A`).

### Grammar F — Shimadzu `UniBloc` (`ATX` / `ATY` / `AUW`) `[S253]`, `[S254]`
- **Transport:** `1200–9600` `8N1`, delimiter **`CR` (`0x0D`)** (or `CR LF` if configured).
- **12–16 Byte Layout:** Optional `'S'` (`0x53` stable) or `'U'` (`0x55` unstable) at Byte 1 + Sign (`' '` positive, `'-'` negative) + 8/9-char weight (with `[` `]` around auxiliary `d` digit on verified scales `[S254]`) + 2-char unit (`"g "`) + `\r`. Overload = `"     OL    \r"`, Pan removed underload = `"-    OL    \r"`.

### Grammar G — Generic Indicator / OEM `ST,GS` / `US,NT` 18-Byte Format (`Essae SI/DS`, `Phoenix`, `Wensar`, `JWL`) `[S227]`, `[S255]`
- **Transport:** `9600` or `2400` `8N1`, `CR LF` (`0x0D 0x0A`).
- **Exact 18-Byte Layout:**
  ```text
  ST,GS,+0040.000 g\r\n   <-- Stable, GROSS (untared!), +40,000 mg  [ACCEPT]
  US,GS,+0040.015 g\r\n   <-- Unstable / in-motion                  [WAIT]
  ST,NT,+0039.850 g\r\n   <-- Stable, NET (active tare offset!)     [FLAG TARE!]
  OL,GS,+9999.999 g\r\n   <-- Overload / Underload                  [REJECT]
  ```

---

## 4. Physical Wiring, USB-OTG Chipsets & Wireless BLE Bridge Engineering

### 4.1 Connector & Pinout Matrix (Preventing Field Wiring Failures)

| Balance Family | Scale Connector | Scale TX (Data Out) | Scale RX (Data In) | Signal GND | Handshake / Hazard Pins | Required Cable to USB-RS232 Adapter (DB9 Male DTE) |
|---|---|---|---|---|---|---|
| **Mettler Toledo** (`JE`, `ME`, `MS-TS`) `[S230]` | DB9 Female (DCE) | **Pin 2** | **Pin 3** | **Pin 5** | Pin 7 `CTS`, Pin 8 `RTS`, **Pin 9 `+12V` (DO NOT CONNECT!)** | **Straight-through** 3-wire (`2-2`, `3-3`, `5-5`, **Pin 9 NC**) |
| **Citizen / Aczet** (`CX`, `CY`, `CG`) `[S240]` | DB9 Female (DTE) | **Pin 3** | **Pin 2** | **Pin 5** | None | **Null-Modem Crossover** (`3->2`, `2->3`, `5-5`) |
| **Contech** (`CA`, `CB`, `CAS`, `CBB`) `[S244]` | DB9 (Custom GND!) | **Pin 3** | **Pin 2** | **Pin 7 (!)** | None | **CustomContech Adapter** (`Balance 3 -> PC 2`, `Balance 2 -> PC 3`, **`Balance 7 -> PC 5`**) |
| **Shimadzu** (`ATX`, `ATY`, `AUW`) `[S253]` | DB9 (`IFB-102A/103A`) | **Pin 2** | **Pin 3** | **Pin 7** | Pin 4 `RTS`, Pin 5 `CTS`, Pin 6 `DSR` | Cross-wire (`2->2`, `3->3`, **`Balance 7 -> PC 5`**) |
| **Essae AJ / Sansui AJ** (`ViBRA`) `[S252]` | **DIN 5-Pin** | **Pin 4** | **Pin 3** | **Pin 5** | Pin 1 `EXT.TARE` (leave NC!), Pin 2 `DTR` | DIN-5 Male to DB9 Female (`DIN 4 -> DB9 2`, `DIN 3 -> DB9 3`, `DIN 5 -> DB9 5`) |
| **Essae AX Series** `[S226]` | **Mini-DIN 6-Pin** | **Pin 1** | **Pin 2** | **Pin 5** | None | Mini-DIN-6 to DB9 Female (`Mini 1 -> DB9 2`, `Mini 2 -> DB9 3`, `Mini 5 -> DB9 5`) |

### 4.2 Android USB-OTG Chipsets & Web / BLE Transport Stack (`[S259]`–`[S263]`)

1. **Android Native USB Host (`apps/android` — Kotlin + `mik3y/usb-serial-for-android:3.12.0` `[S259]`, `[S260]`):**
   - Runs in pure user-space Java/Kotlin over `android.hardware.usb.UsbManager` on ₹5,500–₹9,000 Android Go / Redmi / Realme phones via a ₹50 USB-C OTG adapter + ₹180 USB-to-RS232 cable (zero root, zero kernel drivers).
   - **Mandatory `res/xml/device_filter.xml` VID:PID Whitelist (`[S260]`):**
     - **FTDI (`FtdiSerialDriver`):** `VID 0x0403` · `PID 0x6001` (`FT232R` — gold standard ESD resilience), `0x6015` (`FT231X`/`FT230X`).
     - **Qinheng WCH (`Ch34xSerialDriver` / `CdcAcmSerialDriver`):** `VID 0x1A86` · `PID 0x7523` (`CH340G`/`CH341A` — 70%+ of low-cost cables in Lamington Road / SP Road / Chandni Chowk), `0x55D3` (`CH343`), `0x55D4` (`CH9102`).
     - **Silicon Labs (`Cp21xxSerialDriver`):** `VID 0x10C4` · `PID 0xEA60` (`CP2102`/`CP2102N`), `0xEA70` (`CP2105`).
     - **Prolific (`ProlificSerialDriver`):** `VID 0x067B` · `PID 0x2303` (`PL2303HX`/`PL2303TA`/`PL2303GC` — note: counterfeit `PL2303HXA` chips fail on Windows 11 driver checks, but **work reliably on Android** via user-space `ProlificSerialDriver`!).
     - **Espressif USB-JTAG/CDC (`CdcAcmSerialDriver`):** `VID 0x303A` · `PID 0x1001` (`ESP32-S3` bench rig).
2. **Desktop Counter Browser (`apps/web` — `navigator.serial` `[S262]`):**
   - Supported natively in Desktop Chrome 89+ and Edge 89+ over HTTPS/localhost with transient user gesture (`requestPort()`), caching permissions via `navigator.serial.getPorts()`.
   - **Why Android Cannot Use a WebView Wrapper:** MDN explicitly documents `WebView Android = No` for `navigator.serial` (`[S262]`). Native Kotlin USB-OTG is non-negotiable for mobile field reliability.
3. **Wireless Bench Option — `ESP32-S3 + MAX3232` BLE NUS Dongle (`[S261]`, `[S263]`):**
   - Plugs inline onto the scale's DB9 port (`MAX3232` converts `±12V` EIA-232 with `±15 kV` HBM ESD protection down to `3.3V` UART `[S261]`) and broadcasts **Nordic UART Service (NUS)** (`Service: 6E400001-B5A3-F393-E0A9-E50E24DCCA9E`, `RX Write: 6E400002-...`, `TX Notify: 6E400003-...` `[S263]`).
   - Allows **simultaneous dual observation**: the Jeweller's desktop (`Web Bluetooth`) and the Karigar's low-end Android phone (`BluetoothLeScanner` / `BluetoothGatt`) both receive the live hardware-signed scale stream wirelessly!

---

## 5. Statutory & Inspector Analysis: Legal Metrology Act 2009, 2011 Rules & Lead Seals

### 5.1 Statutory Precision Mandate (`Class I` & `Class II`, `e`, `d`, `Min`, `MPE`)
- **Central Law (`[S264]`, `[S265]`):** Section 24 of **The Legal Metrology Act, 2009** mandates prior verification and periodic re-verification/stamping; Section 26 penalizes altering/tampering with any weight or measure; **Rule 13 & Seventh Schedule (Heading A) of The Legal Metrology (General) Rules, 2011 (`G.S.R. 71(E)`)** adopt **OIML R 76-1** (`[S266]`):
  - **Class I (Special Accuracy):** `e >= 1 mg`, `n = Max / e >= 50,000`, `Min = 100e` (typically `d = 0.1 mg, e = 1 mg`).
  - **Class II (High Accuracy — Standard Jewellery Shop Balance):** `1 mg <= e <= 50 mg`, `100 <= n <= 100,000`, `Min = 20e` (or `20d` when fitted with an auxiliary indicating device where `e = 10d`, e.g., **`Max = 300 g, d = 1 mg, e = 10 mg, n = 30,000, Min = 20 mg`**) (`[S265]`, `[S266]`).
  - **Maximum Permissible Error (MPE) for Class II (`[S266]` Table 6):**
    - `0 <= m <= 5,000e` (e.g., `0–50 g` at `e = 10 mg`, or `0–5 g` at `e = 1 mg`): **`±0.5e` on verification / `±1.0e` in service** (`±10 mg` if `e = 10 mg`; `±1 mg` if `e = 1 mg`).
    - `5,000e < m <= 20,000e` (`50–200 g` at `e = 10 mg`): **`±1.0e` on verification / `±2.0e` in service**.
    - `20,000e < m <= 100,000e` (`200–1,000 g` at `e = 10 mg`): **`±1.5e` on verification / `±3.0e` in service**.
- **State Enforcement Rules Across Gold Hubs (`[S267]`–`[S271]`):**
  - **Karnataka (`[S267]`), Tamil Nadu (`[S268]`), West Bengal (`[S269]`):** Enforce **annual** re-verification and stamping of Class I & II balances used *"in any transaction or protection in bullion, precious metals, ornaments"*. Note **"or protection"**: job-work issue/receipt with a *karigar* is legally a *protection* weighment, making unverified Class III kitchen scales illegal!
  - **Kerala (`G.O. (Ms.) No. 4/2024/CAD`, Oct 2024 `[S270]`):** Mandates `e <= 10 mg` Class I/II AND **Rule 9(2) statutory transparent wind/draft shield** on every gold scale!
  - **Rajasthan (`G.S.R. 77`, 29 Oct 2026 `[S271]`), Andhra Pradesh / Telangana, Maharashtra (`[S274]` context), Puducherry (Jun 2026), A&N (Aug 2026):** Explicitly mandate **verification interval `e <= 1 mg`** for gold/bullion!

### 5.2 Definitive Answer on Lead-and-Wire Seals & Remote `TARE`/`ZERO` Commands
- **Does plugging a serial/USB cable into a stamped Class II balance violate the Legal Metrology seal?**
  - **NO — 100% LEGAL (`[S265]`, `[S266]`).** Under **Seventh Schedule, Heading A, Paragraph 5(3)(vi)(b) of The Legal Metrology (General) Rules, 2011** (`[S265]`):
    > *"An interface through [which] the functions mentioned in sub-clause (a) [displaying undefined data mistaken for weight, falsifying weighing results, or changing calibration/adjustment factors] cannot be performed or initiated, **need not be secured**. Other interface shall be secured as per sub-clause (d) of clause (ii) of sub-paragraph (1) of paragraph 4."*
  - Physical lead-and-wire or tamper-evident destructive sticker seals cover the **enclosure screw and internal calibration switch/jumper** (under the platter or rear cover plate), while the external RS-232 DB9 / DIN-5 / Mini-DIN socket stays exposed outside the sealed boundary (`[S230]`, `[S250]`, `[S256]`, `[S266]`).
- **Are there metrological restrictions on sending remote `TARE` / `ZERO` commands from software?**
  - **YES (`[S265]`, `[S266]`):** Under OIML R 76-1 Clauses `4.5`, `4.6`, `4.7`, and `5.3.6`, any function initiated via an interface MUST obey Clause 4: semi-automatic zero is restricted to `±2%` of `Max`, cannot operate while tare is active, preset tare (`PT`) is prohibited or restricted in direct public trade, and display-write commands (`D "..."` in MT-SICS) are banned on verified scales.
  - **Tola Architectural Ruling (Strict Read-Only Serial Policy):** Tola **NEVER** transmits `T` (tare), `TI`, `PT` (preset tare), `Z` (zero), `CA` (calibrate), or `D` (display overwrite) commands over RS-232/BLE! Tola operates either in **passive listen mode** (continuous / `PRINT` key) or **strictly read-only query mode** (`SI\r\n`, `S\r\n`, `I4\r\n`, `[W]`, `W1`, `ESC P`). Physical zeroing remains on the balance's own sealed front panel.

---

## 6. Real-World Weighing Frauds, Bench Physics Hazards & Tola's Mandatory Defenses

### 6.1 Forensic Taxonomy of Real Jewellery Weighing Frauds & Errors

| Vector | Real-World Mechanism & Documented Cases | Typical Error Magnitude | Who Gets Cheated | Tola Hardware + Protocol Defense |
|---|---|---|---|---|
| **F-1: Hidden Pre-Tare / Negative Offset** | Counter clerk places a `150 mg` copper wire or paperclip, presses `TARE`, palms the wire while the karigar isn't looking at the `0.000` baseline (or covers `-0.150 g` with a tray), then weighs returned `38.120 g` bangles so the display reads **`37.970 g`**! | `50 mg – 500 mg` (`₹680 – ₹6,800` per batch) | Karigar on return; or Karigar cheated on issue if positive residue left on pan | **1. Protocol `NT` Rejection:** Reject `ST,NT` / Sartorius `N` / Citizen `N1` frames unless a documented container tare is explicitly part of a 2-step workflow (`[S237]`, `[S240]`, `[S255]`).<br>**2. Mandatory Zero-Pan Protocol** (Section 6.2 below!). |
| **F-2: Aftermarket RF Remote-Control Load-Cell PCB** | Rogue technicians solder an RF receiver PCB across the load-cell Wheatstone bridge / ADC inside the scale so pressing pocket remote buttons (`A`/`B`/`C`/`D`) scales readings by `+1%` or `-1%` (`17` arrested in Bengaluru `[S272]`; Hyderabad Begum Bazaar jewellery scale bust `[S273]`). | `0.5% – 3.0%` (`200 mg – 1,200 mg` on `40 g`) | Both Karigar & Consumer | **Stamped Reference Check-Weight Challenge:** Daily / random challenge requiring placement of the shop's stamped `10.000 g`, `50.000 g`, or `100.000 g` Class F1/M1 bullion weight (`[S230]`, `[S274]`) within `±1.0e` before unlocking high-value batches! |
| **F-3: Ferromagnetic Pan / Hidden Neodymium Magnet** | Tiny magnet under counter/tray or nickel/steel tweezers/bowl pulls on EMFC coil or steel pan support (`[S276]`). | `10 mg – 300 mg` (varies with pan rotation) | Either party | Zero-Pan check + Sartorius/Mettler rotation repeatability check when variance anomaly triggers. |
| **F-4: Ceiling Fan & AC Draft Turbulence** | Balance operated directly under shop ceiling fan or split-AC vent with glass draft shield open or removed (`[S270]`, `[S276]`). | `±5 mg – ±60 mg` oscillation or steady downward/upward bias | Random or exploited by pressing `PRINT` at peak/trough | Require **>= 8 consecutive stable (`ST` / `S S`) frames over `>= 1,200 ms`** with peak-to-peak jitter `<= 1d` (blocks cherry-picking transient fan gusts!) + UI prompt to close draft shield (`[S270]`). |
| **F-5: Warm Freshly-Soldered / Annealed Gold (*Dynamic Buoyancy*)** | In a *karkhana*, freshly torch-soldered, pickled, or hot-air-dried ornaments (`45–60°C`) generate upward convective air currents along the pan, making the gold read **artificially lighter** (`[S276]`). | **`-5 mg` to `-25 mg`** false deficit | **Karigar** (falsely blamed for extra *ghaat*!) | Intake/Reconcile checklist & voice prompt warns karigar/munim: *"Cool piece to room temperature before weighing; hot ornaments weigh lighter"* (`[S276]`), and detects monotonic upward drift (`+1 mg` every few seconds as sample cools!). |
| **F-6: Off-Center Corner Loading (*Eccentricity Error*)** | Heavy bangle stack hung on rim of `Ø118 mm` pan instead of center (`JE303G` limit `4 mg` `[S230]`; worn load cells drift `15–50 mg` `[S275]`). | `4 mg – 50 mg` | Either party | Visual pan-centering target + daily check-weight drift audit (`[S274]`, `[S275]`). |
| **F-7: Stone / Wax / Lac / Thread Gross-vs-Net Conflation** | Weighing stone-studded or lac-filled bangles as pure gold without separate *kundan/wax/stone* deduction (`85` Hyderabad jewellers booked `[S273]`wave; *Dedhia Jewellers* customs ruling). | `100 mg – 5,000 mg+` | Consumer or Karigar | Separate immutable ledger fields in `tola-ledger-core`: `gross_weight_mg`, `stone_wax_weight_mg`, `net_alloy_weight_mg`, `fineness_ppt`, `fine_gold_mg`. |
| **F-8: 7-Segment LCD/VFD Glare, Parallax & Segment Bleed** | When using CameraX OCR on scales without RS-232 (`DS-852G` base model), showroom LED spotlights cause cover-glass specular glare occluding decimals/minus signs, VFD/LED segment blooming (`1` -> `8`), or oblique LCD contrast inversion (`[S277]`). | Catastrophic `10×` (missing `.`) or digit swap (`0`↔`8`, `5`↔`6`) | catastrophic ledger error if unchecked | **Multi-Frame Geometric Consensus (`>= 5` frames, fixed decimal-place schema matching registered scale `d`) + Mandatory Dual Human Visual + Sarvam Bulbul Vernacular Audio Readback** before Ed25519 signing! |

---

### 6.2 Mandatory Tola Anti-Fraud **Zero-Pan Lock Protocol (`ZPLP-1`)**

To eliminate hidden pre-tare (`F-1`), pan removal underload, fan-gust cherry-picking (`F-4`), and thermal drift (`F-5`), **every Tola weighment (`Event E-08`) MUST pass a deterministic 4-state hardware state machine** inside `tola-ledger-core` / `ScaleSessionMachine` before the cryptographic `Sign` gate unlocks:

1. **State 1 — `AWAIT_ZERO_BASELINE` (Mandatory Empty-Pan Proof):**
   - Before placing gold on the pan, the balance MUST stream **`0.000 g` (`±1d`, i.e., `-1 mg .. +1 mg`)** with **Stable = `true`** and **Mode = `GROSS` (not `NT`/tared)** continuously for **`>= 1,000 ms`** (`>= 5` consecutive serial frames or `>= 5` CameraX OCR frames showing empty pan + `0.000`).
   - Records `zero_baseline_mg`, `zero_verified_at_unix_ms`, and raw ASCII frame hash.
2. **State 2 — `LOAD_TRANSITION_DETECTED` (Continuous Stream Continuity):**
   - Stream must remain uninterrupted (no cable unplugging or `Underload` pan-swap) as weight rises above `Min` (`>= 20 mg` on Class II `1 mg` balance `[S243]`, `[S266]`).
3. **State 3 — `STABILITY_PLATEAU_LOCK` (Anti-Draft & Anti-Thermal-Drift Filter):**
   - Requires **`>= 1,200 ms`** (`>= 8` consecutive frames at `~7–10 Hz`, or `2` consecutive `PRINT` frames `>= 1.5 s` apart on manual-print scales) where:
     - Hardware stability flag == `STABLE` (`MT-SICS 'S S'`, `ViBRA 'S'`, `SBI non-blank unit`, `Generic 'ST'`);
     - `max(window_mg) - min(window_mg) <= 1d`; and
     - **Monotonic slope == `0`** (if weight is creeping `+1 mg -> +2 mg -> +3 mg`, Tola raises a **`THERMAL_COOLING_OR_DRAFT_DRIFT`** warning instead of locking prematurely!).
4. **State 4 — `VERNACULAR_READBACK_AND_DUAL_ED25519_SIGN`:**
   - Locked integer milligrams (`e.g., 40000 mg`), raw ASCII frame bytes, scale model ID, Legal Metrology stamp expiry status, and `zero_verified_at_unix_ms` are hashed into `ScaleReading (E-08)`, spoken aloud in the karigar's language via **Sarvam Bulbul TTS**, and dual-signed by Jeweller + Karigar!
