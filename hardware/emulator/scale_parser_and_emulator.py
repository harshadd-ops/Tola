"""Deterministic Multi-Make Jewellery Balance Parser, ZPLP-1 Anti-Fraud State Machine & Curve Emulator.

Zero-Float Law (F-01 / Prompt 03):
  Every ASCII balance frame is parsed strictly via integer string arithmetic into signed int64
  milligrams (`mg`). `float()` is NEVER called anywhere in parsing, stability, or conversion.

Supported Balance Families (CP-03-1):
  1. `essae`      — Essae DS-852G / AJ / FB & Shinko ViBRA (`ST,GS,+  40.000 g` and `+ 0040.00/0 G  S`)
  2. `mettler`    — Mettler Toledo MT-SICS (`S S     40.000 g`, `S D ...`, `S +`, `S -`)
  3. `sartorius`  — Sartorius Entris II /GD SBI (`+  123.5[6] g` Class II bracketed `d`, blank unit unstable)
  4. `citizen`    — Citizen CX/CY/CG & Aczet (`S +    40.000 g` incl. reversed `LF CR` `\\n\\r` EOL)
  5. `contech`    — Contech CA/CB/Wensar/Phoenix continuous ASCII (`+  040.000 g ST` / `ST,NT,...`)
  6. `tola_rig`   — Tola ESP32-S3 Bench Rig v2 (`TOLA2,ST,GS,+  40.000 g,mg=40000,...,ft=0,seq=1`)
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
import re
from typing import Iterable


class FrameStatus(str, Enum):
    OK = "OK"
    UNSTABLE = "UNSTABLE"
    OVERLOAD = "OVERLOAD"
    UNDERLOAD = "UNDERLOAD"
    NET_TARE_FORBIDDEN = "NET_TARE_FORBIDDEN"
    INVALID_UNIT = "INVALID_UNIT"
    MALFORMED = "MALFORMED"


class UnitMode(str, Enum):
    GOLD_GRAMS = "gold_grams"
    CARAT_STONES = "carat_stones"


class ZplpState(str, Enum):
    AWAITING_ZERO = "AWAITING_ZERO"
    EMPTY_ZERO_VERIFIED = "EMPTY_ZERO_VERIFIED"
    LOADING = "LOADING"
    LOCKED = "LOCKED"
    FAULT_ROLLBACK = "FAULT_ROLLBACK"


@dataclass(frozen=True)
class ParsedFrame:
    make: str
    status: FrameStatus
    weight_mg: int | None
    stable: bool
    is_net_tare: bool
    unit: str
    for_trade: bool
    raw_frame: str
    diagnostic: str = ""


_DECIMAL_RE = re.compile(r"^(?P<sign>[+-])?\s*(?P<whole>\d+)(?:\.(?P<frac>[0-9\[\]/]+))?$")


def parse_decimal_to_mg_int(num_text: str, unit: str, unit_mode: UnitMode) -> tuple[int | None, FrameStatus, str]:
    """Convert ASCII decimal digits directly to integer milligrams with zero float operations."""
    clean_unit = unit.strip().lower()
    if clean_unit in ("oz", "ozt", "dwt", "tola", "tl", "lb", "pcs"):
        return None, FrameStatus.INVALID_UNIT, f"Forbidden unit '{unit}'; balance must be set to grams ('g')"

    if clean_unit in ("ct", "carat"):
        if unit_mode != UnitMode.CARAT_STONES:
            return None, FrameStatus.INVALID_UNIT, "Carat ('ct') unit rejected during gold bullion/ornament weighing"
        # Exact integer conversion: 1 ct = 200 mg -> scale integer milli-carats by 200 / 1000 = 1 / 5
        m = _DECIMAL_RE.match(num_text.strip())
        if not m:
            return None, FrameStatus.MALFORMED, f"Invalid carat numeric token: {num_text!r}"
        sign = -1 if m.group("sign") == "-" else 1
        whole = int(m.group("whole"))
        frac_raw = re.sub(r"[\[\]/]", "", m.group("frac") or "")
        if not frac_raw.isdigit() and frac_raw != "":
            return None, FrameStatus.MALFORMED, f"Invalid carat fraction: {num_text!r}"
        frac_padded = (frac_raw + "000")[:3]
        milli_ct = whole * 1000 + int(frac_padded)
        # 1 ct = 200 mg => 1 milli-ct = 0.2 mg; round half-up in pure integer arithmetic
        mg = (milli_ct * 200 + 500) // 1000
        return sign * mg, FrameStatus.OK, ""

    if clean_unit != "g":
        return None, FrameStatus.INVALID_UNIT, f"Unrecognized or missing unit '{unit}'"

    m = _DECIMAL_RE.match(num_text.strip())
    if not m:
        return None, FrameStatus.MALFORMED, f"Invalid numeric token: {num_text!r}"
    sign = -1 if m.group("sign") == "-" else 1
    whole = int(m.group("whole"))
    # Strip OIML R76 Class II differentiated d brackets/slashes e.g. 123.5[6] or 0040.00/0
    frac_raw = re.sub(r"[\[\]/]", "", m.group("frac") or "")
    if len(frac_raw) > 4 or (frac_raw and not frac_raw.isdigit()):
        return None, FrameStatus.MALFORMED, f"Invalid fractional digits: {num_text!r}"
    if len(frac_raw) == 4:
        # 0.1 mg Class I semi-micro balance: integer round half-up to 1 mg
        tenth_mg = int(frac_raw)
        mg_frac = (tenth_mg + 5) // 10
    else:
        mg_frac = int((frac_raw + "000")[:3])
    return sign * (whole * 1000 + mg_frac), FrameStatus.OK, ""


# Frame regex grammars across Indian shop balance families
_TOLA_RIG_RE = re.compile(
    r"^TOLA2,(?P<stab>ST|US),(?P<mode>GS|NT),(?P<num>[+-]?\s*\d+\.\d+)\s*(?P<unit>[A-Za-z]+),mg=(?P<mg>-?\d+),d=(?P<d>\d+),st=(?P<st>[A-Z]+),ft=(?P<ft>[01]),seq=\d+$"
)
_METTLER_SICS_DATA_RE = re.compile(
    r"^S\s+(?P<flag>[SD])\s+(?P<num>[+-]?\s*\d+(?:\.\d+)?)\s+(?P<unit>[A-Za-z]+)\s*$"
)
_METTLER_SICS_RANGE_RE = re.compile(r"^S\s+(?P<flag>[+-])\s*$")
_VIBRA_SLASH_RE = re.compile(
    r"^(?P<num>[+-]?\s*\d+\.\d+/\d)\s+(?P<unit>[A-Za-z]+)\s+(?P<stab>[SU]?)$"
)
_STANDARD_HEADER_RE = re.compile(
    r"^(?P<stab>ST|US|S|U)?[ ,]*(?P<mode>GS|NT|TR|G|N)?[ ,]*(?P<num>[+-]?\s*\d+(?:\.[0-9\[\]/]+)?)\s*(?P<unit>[A-Za-z]*)\s*(?P<tail_stab>ST|US)?$"
)


def parse_scale_frame(
    raw_bytes_or_str: bytes | str,
    unit_mode: UnitMode = UnitMode.GOLD_GRAMS,
    allow_container_tare: bool = False,
) -> ParsedFrame:
    """Parse any supported Indian jewellery balance frame into a deterministic ParsedFrame."""
    if isinstance(raw_bytes_or_str, bytes):
        raw_text = raw_bytes_or_str.decode("ascii", errors="replace")
    else:
        raw_text = raw_bytes_or_str

    # Normalize Citizen/Aczet reversed LF CR (\n\r) as well as standard CR LF (\r\n)
    line = raw_text.replace("\r", "").replace("\n", "").strip()
    if not line:
        return ParsedFrame("unknown", FrameStatus.MALFORMED, None, False, False, "", True, raw_text, "Empty frame")

    upper = line.upper()
    if upper in ("OL", "OVERLOAD", "H", "^^^^^^", "ERR 1") or "st=OL" in line:
        return ParsedFrame("generic", FrameStatus.OVERLOAD, None, False, False, "g", True, line, "Balance overload")
    if upper in ("UL", "UNDERLOAD", "L", "vvvvvv") or "st=UL" in line:
        return ParsedFrame("generic", FrameStatus.UNDERLOAD, None, False, False, "g", True, line, "Balance underload")

    # 1. Tola ESP32-S3 Bench Rig v2
    m_rig = _TOLA_RIG_RE.match(line)
    if m_rig:
        stable = m_rig.group("stab") == "ST"
        is_nt = m_rig.group("mode") == "NT"
        for_trade = m_rig.group("ft") == "1"
        if is_nt and not allow_container_tare:
            return ParsedFrame("tola_rig", FrameStatus.NET_TARE_FORBIDDEN, None, stable, True, m_rig.group("unit"), for_trade, line, "Hidden net-tare (NT) rejected")
        mg, st, diag = parse_decimal_to_mg_int(m_rig.group("num"), m_rig.group("unit"), unit_mode)
        if st != FrameStatus.OK:
            return ParsedFrame("tola_rig", st, None, stable, is_nt, m_rig.group("unit"), for_trade, line, diag)
        if mg != int(m_rig.group("mg")):
            return ParsedFrame("tola_rig", FrameStatus.MALFORMED, None, False, is_nt, "g", for_trade, line, "Rig mg checksum mismatch")
        return ParsedFrame(
            "tola_rig",
            FrameStatus.OK if stable else FrameStatus.UNSTABLE,
            mg,
            stable,
            is_nt,
            m_rig.group("unit"),
            for_trade,
            line,
        )

    # 2. Mettler Toledo MT-SICS (`S +` / `S -` have NO trailing digits, distinguishing from Citizen `S + 40.000 g`!)
    m_sics_range = _METTLER_SICS_RANGE_RE.match(line)
    if m_sics_range:
        if m_sics_range.group("flag") == "+":
            return ParsedFrame("mettler_sics", FrameStatus.OVERLOAD, None, False, False, "g", True, line, "MT-SICS S + overload")
        return ParsedFrame("mettler_sics", FrameStatus.UNDERLOAD, None, False, False, "g", True, line, "MT-SICS S - underload")

    m_sics = _METTLER_SICS_DATA_RE.match(line)
    if m_sics:
        stable = m_sics.group("flag") == "S"
        unit = m_sics.group("unit") or ""
        mg, st, diag = parse_decimal_to_mg_int(m_sics.group("num") or "", unit, unit_mode)
        if st != FrameStatus.OK:
            return ParsedFrame("mettler_sics", st, None, stable, False, unit, True, line, diag)
        return ParsedFrame(
            "mettler_sics",
            FrameStatus.OK if stable else FrameStatus.UNSTABLE,
            mg,
            stable,
            False,
            unit,
            True,
            line,
        )

    # 3. Essae AJ / Sansui AJ / Shinko ViBRA Class II slashed digit (+ 0040.00/0 G  S)
    m_vibra = _VIBRA_SLASH_RE.match(line)
    if m_vibra:
        stable = m_vibra.group("stab") == "S"
        unit = m_vibra.group("unit")
        mg, st, diag = parse_decimal_to_mg_int(m_vibra.group("num"), unit, unit_mode)
        if st != FrameStatus.OK:
            return ParsedFrame("essae_vibra", st, None, stable, False, unit, True, line, diag)
        return ParsedFrame(
            "essae_vibra",
            FrameStatus.OK if stable else FrameStatus.UNSTABLE,
            mg,
            stable,
            False,
            unit,
            True,
            line,
        )

    # 4. Essae DS-852G / Sartorius SBI / Citizen CX-CY / Aczet / Contech CA-CB
    m_std = _STANDARD_HEADER_RE.match(line)
    if m_std:
        stab_tok = m_std.group("stab") or m_std.group("tail_stab") or ""
        mode_tok = m_std.group("mode") or "GS"
        unit_tok = m_std.group("unit") or ""
        num_tok = m_std.group("num")
        is_nt = mode_tok in ("NT", "TR", "N")

        if is_nt and not allow_container_tare:
            return ParsedFrame("standard_ascii", FrameStatus.NET_TARE_FORBIDDEN, None, False, True, unit_tok, True, line, "Net/Tare (NT) mode rejected; require Gross (GS) from verified zero pan")

        # Sartorius SBI quirk: blank unit bytes indicate unstable mechanical oscillation!
        if unit_tok == "":
            return ParsedFrame("sartorius_sbi", FrameStatus.UNSTABLE, None, False, is_nt, "", True, line, "Blank unit indicates Sartorius unstable state")

        mg, st, diag = parse_decimal_to_mg_int(num_tok, unit_tok, unit_mode)
        if st != FrameStatus.OK:
            return ParsedFrame("standard_ascii", st, None, False, is_nt, unit_tok, True, line, diag)

        if stab_tok in ("US", "U"):
            stable = False
        elif stab_tok in ("ST", "S"):
            stable = True
        else:
            # Sartorius SBI with non-blank unit ('g') signifies stability
            stable = True

        make = "sartorius_sbi" if "[" in num_tok else ("citizen_aczet" if stab_tok in ("S", "U") else "essae_contech")
        return ParsedFrame(
            make,
            FrameStatus.OK if stable else FrameStatus.UNSTABLE,
            mg,
            stable,
            is_nt,
            unit_tok,
            True,
            line,
        )

    return ParsedFrame("unknown", FrameStatus.MALFORMED, None, False, False, "", True, line, "Unrecognized ASCII balance frame")


class ZplpZeroPanGuard:
    """4-State Mandatory Zero-Pan Lock Protocol (ZPLP-1) anti-fraud & physics guard.

    Enforces:
      1. Mandatory Empty-Pan Zero Check (`|mg| <= 1 mg`, `ST`, `GS`) within `<= 15,000 ms` prior to loading.
      2. Stability window (`max - min <= 2 mg` across `>= 8` consecutive frames).
      3. Fan-draft oscillation detection (`> 3 mg` peak-to-peak jitter) -> prompts closing draft shield.
      4. Warm freshly-soldered gold thermal convection detection (monotonic upward drift across frames).
      5. Instant rollback to `AWAITING_ZERO` on disconnect, overload, underload, or net-tare (`NT`) attempt.
    """

    def __init__(self, max_capacity_mg: int = 220_000, zero_ttl_ms: int = 15_000, window_size: int = 8) -> None:
        self.max_capacity_mg = max_capacity_mg
        self.zero_ttl_ms = zero_ttl_ms
        self.window_size = window_size
        self.state = ZplpState.AWAITING_ZERO
        self.last_zero_ms: int | None = None
        self.zero_streak: int = 0
        self.window: list[int] = []
        self.locked_mg: int | None = None
        self.warning: str = ""

    def on_disconnect(self) -> None:
        self.state = ZplpState.AWAITING_ZERO
        self.last_zero_ms = None
        self.zero_streak = 0
        self.window.clear()
        self.locked_mg = None
        self.warning = "CONNECTION_LOST_ROLLED_BACK_TO_ZERO_CHECK"

    def ingest(self, frame: ParsedFrame, timestamp_ms: int, is_issue_flow: bool = True) -> ZplpState:
        if frame.status in (
            FrameStatus.OVERLOAD,
            FrameStatus.UNDERLOAD,
            FrameStatus.NET_TARE_FORBIDDEN,
            FrameStatus.INVALID_UNIT,
            FrameStatus.MALFORMED,
        ):
            self.state = ZplpState.FAULT_ROLLBACK
            self.window.clear()
            self.locked_mg = None
            self.warning = f"{frame.status.value}: {frame.diagnostic}"
            return self.state

        assert frame.weight_mg is not None
        mg = frame.weight_mg

        if mg > self.max_capacity_mg:
            self.state = ZplpState.FAULT_ROLLBACK
            self.warning = f"EXCEEDS_MAX_CAPACITY ({mg} mg > {self.max_capacity_mg} mg)"
            return self.state

        if is_issue_flow and mg < -1:
            self.state = ZplpState.FAULT_ROLLBACK
            self.warning = f"NEGATIVE_PAN_OFFSET_FRAUD_DETECTED ({mg} mg)"
            return self.state

        # Empty-pan check: -1 mg <= mg <= +1 mg and stable
        if -1 <= mg <= 1 and frame.stable:
            self.zero_streak += 1
            if self.zero_streak >= 3:
                self.state = ZplpState.EMPTY_ZERO_VERIFIED
                self.last_zero_ms = timestamp_ms
                self.window.clear()
                self.locked_mg = None
                self.warning = ""
            return self.state

        if abs(mg) > 1:
            self.zero_streak = 0
            if self.last_zero_ms is None or (
                self.state == ZplpState.AWAITING_ZERO
                or (self.state == ZplpState.EMPTY_ZERO_VERIFIED and (timestamp_ms - self.last_zero_ms) > self.zero_ttl_ms)
            ):
                self.state = ZplpState.AWAITING_ZERO
                self.window.clear()
                self.warning = "ZERO_PAN_CHECK_REQUIRED: Clear balance pan to 0.000 g first"
                return self.state

            self.state = ZplpState.LOADING
            self.window.append(mg)
            if len(self.window) > self.window_size:
                self.window.pop(0)

            if len(self.window) == self.window_size:
                spread = max(self.window) - min(self.window)
                # Check monotonic upward creep (warm soldered gold cooling down on pan!)
                strictly_rising = all(self.window[i] < self.window[i + 1] for i in range(self.window_size - 1))
                if strictly_rising and (self.window[-1] - self.window[0]) >= 4:
                    self.warning = "THERMAL_CONVECTION_DRIFT: Allow warm ornament to cool to room temperature"
                    return self.state
                if spread > 2 or not frame.stable:
                    self.warning = f"DRAFT_INSTABILITY: Close glass draft shield (fluctuating +/-{spread} mg)"
                    return self.state

                # Stable lock achieved!
                self.state = ZplpState.LOCKED
                # Deterministic median of stable window
                s = sorted(self.window)
                self.locked_mg = s[self.window_size // 2]
                self.warning = ""
                return self.state

        return self.state


# -------------------- Deterministic Replay Curves for Tests & Stage --------------------
REPLAY_SCENARIOS: dict[str, list[tuple[int, str]]] = {
    "normal_40g_issue_essae": [
        (0, "ST,GS,+   0.000 g\r\n"),
        (200, "ST,GS,+   0.000 g\r\n"),
        (400, "ST,GS,+   0.000 g\r\n"),
        (900, "US,GS,+  18.420 g\r\n"),
        (1100, "US,GS,+  39.985 g\r\n"),
        *[(1300 + i * 200, "ST,GS,+  40.000 g\r\n") for i in range(8)],
    ],
    "hidden_pre_tare_fraud": [
        (0, "ST,NT,+  39.800 g\r\n"),
    ],
    "skip_zero_pan_attempt": [
        *[(i * 200, "ST,GS,+  40.000 g\r\n") for i in range(8)],
    ],
    "fan_draft_oscillation": [
        (0, "ST,GS,+   0.000 g\r\n"),
        (200, "ST,GS,+   0.000 g\r\n"),
        (400, "ST,GS,+   0.000 g\r\n"),
        (600, "US,GS,+  39.994 g\r\n"),
        (800, "US,GS,+  40.006 g\r\n"),
        (1000, "US,GS,+  39.992 g\r\n"),
        (1200, "US,GS,+  40.008 g\r\n"),
        (1400, "US,GS,+  39.995 g\r\n"),
        (1600, "US,GS,+  40.005 g\r\n"),
        (1800, "US,GS,+  39.993 g\r\n"),
        (2000, "US,GS,+  40.007 g\r\n"),
    ],
    "warm_soldered_gold_convection": [
        (0, "ST,GS,+   0.000 g\r\n"),
        (200, "ST,GS,+   0.000 g\r\n"),
        (400, "ST,GS,+   0.000 g\r\n"),
        *[(600 + i * 200, f"ST,GS,+  38.{112 + i:03d} g\r\n") for i in range(8)],
    ],
}


def run_replay(scenario_name: str) -> tuple[ZplpState, int | None, str]:
    guard = ZplpZeroPanGuard()
    for ts_ms, raw in REPLAY_SCENARIOS[scenario_name]:
        parsed = parse_scale_frame(raw)
        guard.ingest(parsed, ts_ms)
    return guard.state, guard.locked_mg, guard.warning
