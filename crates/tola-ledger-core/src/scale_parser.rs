//! Multi-Make Indian Jewellery Balance ASCII Parser & `ZPLP-1` Zero-Pan Anti-Fraud Guard.
//! Zero floats, zero panics across arbitrary/hostile byte streams (`CP-06-3`).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ScaleFrameStatus {
    Ok,
    Unstable,
    Overload,
    Underload,
    NetTareForbidden,
    InvalidUnit,
    Malformed,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ScaleUnitMode {
    GoldGrams,
    CaratStones,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ParsedScaleFrame {
    pub make: String,
    pub status: ScaleFrameStatus,
    pub weight_mg: Option<i64>,
    pub stable: bool,
    pub is_net_tare: bool,
    pub unit: String,
    pub for_trade: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ZplpState {
    AwaitingZero,
    EmptyZeroVerified,
    Loading,
    Locked,
    FaultRollback,
}

fn parse_decimal_digits_to_mg(
    num_text: &str,
    unit: &str,
    unit_mode: ScaleUnitMode,
) -> Result<i64, ScaleFrameStatus> {
    let unit_lc = unit.trim().to_ascii_lowercase();
    if matches!(
        unit_lc.as_str(),
        "oz" | "ozt" | "dwt" | "tola" | "tl" | "lb" | "pcs"
    ) {
        return Err(ScaleFrameStatus::InvalidUnit);
    }

    let trimmed = num_text.trim();
    if trimmed.is_empty() {
        return Err(ScaleFrameStatus::Malformed);
    }

    let (sign, rest) = if let Some(r) = trimmed.strip_prefix('-') {
        (-1i64, r.trim_start())
    } else if let Some(r) = trimmed.strip_prefix('+') {
        (1i64, r.trim_start())
    } else {
        (1i64, trimmed)
    };

    // Strip OIML Class II auxiliary digit markers `[` `]` `/` (e.g., `123.5[6]` or `0040.00/0`)
    let cleaned: String = rest
        .chars()
        .filter(|c| !matches!(c, '[' | ']' | '/'))
        .collect();

    let (whole_s, frac_s) = match cleaned.split_once('.') {
        Some((w, f)) => {
            if cleaned.matches('.').count() > 1 {
                return Err(ScaleFrameStatus::Malformed);
            }
            (w, f)
        }
        None => (cleaned.as_str(), ""),
    };

    if whole_s.is_empty()
        || whole_s.len() > 9
        || !whole_s.chars().all(|c| c.is_ascii_digit())
        || frac_s.len() > 4
        || !frac_s.chars().all(|c| c.is_ascii_digit())
    {
        return Err(ScaleFrameStatus::Malformed);
    }

    let whole: i64 = whole_s.parse().map_err(|_| ScaleFrameStatus::Malformed)?;

    if unit_lc == "ct" || unit_lc == "carat" {
        if unit_mode != ScaleUnitMode::CaratStones {
            return Err(ScaleFrameStatus::InvalidUnit);
        }
        let mut padded = frac_s.to_string();
        while padded.len() < 3 {
            padded.push('0');
        }
        let frac3: i64 = padded[..3].parse().map_err(|_| ScaleFrameStatus::Malformed)?;
        let milli_ct = whole
            .checked_mul(1_000)
            .and_then(|v| v.checked_add(frac3))
            .ok_or(ScaleFrameStatus::Malformed)?;
        // 1 ct = 200 mg => round_half_up(milli_ct * 200 / 1000)
        let mg = (milli_ct * 200 + 500) / 1_000;
        return Ok(sign * mg);
    }

    if unit_lc != "g" {
        return Err(ScaleFrameStatus::InvalidUnit);
    }

    let mg_frac: i64 = if frac_s.len() == 4 {
        let tenth_mg: i64 = frac_s.parse().map_err(|_| ScaleFrameStatus::Malformed)?;
        (tenth_mg + 5) / 10
    } else {
        let mut padded = frac_s.to_string();
        while padded.len() < 3 {
            padded.push('0');
        }
        padded[..3].parse().map_err(|_| ScaleFrameStatus::Malformed)?
    };

    let total_mg = whole
        .checked_mul(1_000)
        .and_then(|v| v.checked_add(mg_frac))
        .ok_or(ScaleFrameStatus::Malformed)?;
    Ok(sign * total_mg)
}

/// Parse raw serial/BLE ASCII bytes from Essae, Mettler MT-SICS, Sartorius SBI,
/// Citizen/Aczet (reversed `LF CR`), Contech, and Tola Rig v2 without panicking.
pub fn parse_scale_frame(
    raw_bytes: &[u8],
    unit_mode: ScaleUnitMode,
    allow_container_tare: bool,
) -> ParsedScaleFrame {
    let text = String::from_utf8_lossy(raw_bytes);
    let line = text.replace(['\r', '\n'], "").trim().to_string();
    if line.is_empty() {
        return ParsedScaleFrame {
            make: "unknown".into(),
            status: ScaleFrameStatus::Malformed,
            weight_mg: None,
            stable: false,
            is_net_tare: false,
            unit: String::new(),
            for_trade: true,
        };
    }

    let upper = line.to_ascii_uppercase();
    if matches!(upper.as_str(), "OL" | "OVERLOAD" | "H" | "^^^^^^" | "ERR 1")
        || line.contains("st=OL")
    {
        return ParsedScaleFrame {
            make: "generic".into(),
            status: ScaleFrameStatus::Overload,
            weight_mg: None,
            stable: false,
            is_net_tare: false,
            unit: "g".into(),
            for_trade: true,
        };
    }
    if matches!(upper.as_str(), "UL" | "UNDERLOAD" | "L" | "VVVVVV") || line.contains("st=UL") {
        return ParsedScaleFrame {
            make: "generic".into(),
            status: ScaleFrameStatus::Underload,
            weight_mg: None,
            stable: false,
            is_net_tare: false,
            unit: "g".into(),
            for_trade: true,
        };
    }

    // 1. Tola Bench Rig v2 (`TOLA2,ST,GS,+  40.000 g,mg=40000,d=1,st=LK,ft=0,seq=42`)
    if let Some(rest) = line.strip_prefix("TOLA2,") {
        let parts: Vec<&str> = rest.split(',').collect();
        if parts.len() >= 7 {
            let stable = parts[0] == "ST";
            let is_nt = parts[1] == "NT";
            let for_trade = parts.contains(&"ft=1");
            if is_nt && !allow_container_tare {
                return ParsedScaleFrame {
                    make: "tola_rig".into(),
                    status: ScaleFrameStatus::NetTareForbidden,
                    weight_mg: None,
                    stable,
                    is_net_tare: true,
                    unit: "g".into(),
                    for_trade,
                };
            }
            let val_unit = parts[2].trim();
            let (num_part, unit_part) = val_unit
                .rsplit_once(' ')
                .unwrap_or((val_unit, ""));
            let claimed_mg = parts
                .iter()
                .find_map(|p| p.strip_prefix("mg="))
                .and_then(|s| s.parse::<i64>().ok());
            return match (
                parse_decimal_digits_to_mg(num_part, unit_part, unit_mode),
                claimed_mg,
            ) {
                (Ok(mg), Some(cmg)) if mg == cmg => ParsedScaleFrame {
                    make: "tola_rig".into(),
                    status: if stable {
                        ScaleFrameStatus::Ok
                    } else {
                        ScaleFrameStatus::Unstable
                    },
                    weight_mg: Some(mg),
                    stable,
                    is_net_tare: is_nt,
                    unit: unit_part.into(),
                    for_trade,
                },
                (Err(err_status), _) => ParsedScaleFrame {
                    make: "tola_rig".into(),
                    status: err_status,
                    weight_mg: None,
                    stable: false,
                    is_net_tare: is_nt,
                    unit: unit_part.into(),
                    for_trade,
                },
                _ => ParsedScaleFrame {
                    make: "tola_rig".into(),
                    status: ScaleFrameStatus::Malformed,
                    weight_mg: None,
                    stable: false,
                    is_net_tare: is_nt,
                    unit: unit_part.into(),
                    for_trade,
                },
            };
        }
    }

    // 2. Mettler Toledo MT-SICS (`S +` / `S -` have NO trailing tokens, distinguishing from Citizen `S + 40.000 g`)
    let ws_tokens: Vec<&str> = line.split_whitespace().collect();
    if ws_tokens.len() == 2 && ws_tokens[0] == "S" && (ws_tokens[1] == "+" || ws_tokens[1] == "-")
    {
        return ParsedScaleFrame {
            make: "mettler_sics".into(),
            status: if ws_tokens[1] == "+" {
                ScaleFrameStatus::Overload
            } else {
                ScaleFrameStatus::Underload
            },
            weight_mg: None,
            stable: false,
            is_net_tare: false,
            unit: "g".into(),
            for_trade: true,
        };
    }
    if ws_tokens.len() >= 4 && ws_tokens[0] == "S" && (ws_tokens[1] == "S" || ws_tokens[1] == "D")
    {
        let stable = ws_tokens[1] == "S";
        let unit = ws_tokens[ws_tokens.len() - 1];
        let num_joined = ws_tokens[2..ws_tokens.len() - 1].join("");
        return match parse_decimal_digits_to_mg(&num_joined, unit, unit_mode) {
            Ok(mg) => ParsedScaleFrame {
                make: "mettler_sics".into(),
                status: if stable {
                    ScaleFrameStatus::Ok
                } else {
                    ScaleFrameStatus::Unstable
                },
                weight_mg: Some(mg),
                stable,
                is_net_tare: false,
                unit: unit.into(),
                for_trade: true,
            },
            Err(st) => ParsedScaleFrame {
                make: "mettler_sics".into(),
                status: st,
                weight_mg: None,
                stable,
                is_net_tare: false,
                unit: unit.into(),
                for_trade: true,
            },
        };
    }

    // 3. Essae AJ / Shinko ViBRA slashed Class II (`+ 0040.00/0 G  S`)
    if line.contains('/') && ws_tokens.len() >= 3 {
        let last = *ws_tokens.last().unwrap_or(&"");
        if last == "S" || last == "U" {
            let stable = last == "S";
            let unit = ws_tokens[ws_tokens.len() - 2];
            let num_joined = ws_tokens[..ws_tokens.len() - 2].join("");
            return match parse_decimal_digits_to_mg(&num_joined, unit, unit_mode) {
                Ok(mg) => ParsedScaleFrame {
                    make: "essae_vibra".into(),
                    status: if stable {
                        ScaleFrameStatus::Ok
                    } else {
                        ScaleFrameStatus::Unstable
                    },
                    weight_mg: Some(mg),
                    stable,
                    is_net_tare: false,
                    unit: unit.into(),
                    for_trade: true,
                },
                Err(st) => ParsedScaleFrame {
                    make: "essae_vibra".into(),
                    status: st,
                    weight_mg: None,
                    stable,
                    is_net_tare: false,
                    unit: unit.into(),
                    for_trade: true,
                },
            };
        }
    }

    // 4. Standard ASCII (`ST,GS,+ 40.000 g`, Sartorius `+ 123.5[6] g` / blank unit, Citizen `S + 40.000 g`, Contech `+ 040.000 g ST`)
    let norm_commas = line.replace(',', " ");
    let mut parts: Vec<&str> = norm_commas.split_whitespace().collect();
    if parts.is_empty() {
        return ParsedScaleFrame {
            make: "unknown".into(),
            status: ScaleFrameStatus::Malformed,
            weight_mg: None,
            stable: false,
            is_net_tare: false,
            unit: String::new(),
            for_trade: true,
        };
    }

    let mut head_stab = "";
    if matches!(parts[0], "ST" | "US" | "S" | "U") {
        head_stab = parts.remove(0);
    }
    let mut mode_tok = "GS";
    if !parts.is_empty() && matches!(parts[0], "GS" | "NT" | "TR" | "N") {
        mode_tok = parts.remove(0);
    }
    let is_nt = matches!(mode_tok, "NT" | "TR" | "N");
    if is_nt && !allow_container_tare {
        return ParsedScaleFrame {
            make: "standard_ascii".into(),
            status: ScaleFrameStatus::NetTareForbidden,
            weight_mg: None,
            stable: false,
            is_net_tare: true,
            unit: String::new(),
            for_trade: true,
        };
    }

    let mut tail_stab = "";
    if parts.len() >= 2 && matches!(*parts.last().unwrap_or(&""), "ST" | "US") {
        tail_stab = parts.pop().unwrap_or("");
    }

    // Check if final token is an alphabetic unit (`g`, `ct`, `oz`, `tola`, etc.)
    let unit_tok = if let Some(&last_tok) = parts.last() {
        if last_tok.chars().all(|c| c.is_ascii_alphabetic()) {
            parts.pop().unwrap_or("")
        } else {
            ""
        }
    } else {
        ""
    };

    let num_joined = parts.join("");
    if num_joined.is_empty() {
        return ParsedScaleFrame {
            make: "unknown".into(),
            status: ScaleFrameStatus::Malformed,
            weight_mg: None,
            stable: false,
            is_net_tare: is_nt,
            unit: unit_tok.into(),
            for_trade: true,
        };
    }

    // Sartorius SBI blank unit means unstable oscillation (only if numeric part itself is valid)!
    if unit_tok.is_empty() {
        if parse_decimal_digits_to_mg(&num_joined, "g", ScaleUnitMode::GoldGrams).is_ok() {
            return ParsedScaleFrame {
                make: "sartorius_sbi".into(),
                status: ScaleFrameStatus::Unstable,
                weight_mg: None,
                stable: false,
                is_net_tare: is_nt,
                unit: String::new(),
                for_trade: true,
            };
        }
        return ParsedScaleFrame {
            make: "unknown".into(),
            status: ScaleFrameStatus::Malformed,
            weight_mg: None,
            stable: false,
            is_net_tare: is_nt,
            unit: String::new(),
            for_trade: true,
        };
    }

    match parse_decimal_digits_to_mg(&num_joined, unit_tok, unit_mode) {
        Ok(mg) => {
            let eff_stab = if !head_stab.is_empty() {
                head_stab
            } else {
                tail_stab
            };
            let stable = !matches!(eff_stab, "US" | "U");
            let make = if num_joined.contains('[') {
                "sartorius_sbi"
            } else if matches!(head_stab, "S" | "U") {
                "citizen_aczet"
            } else {
                "essae_contech"
            };
            ParsedScaleFrame {
                make: make.into(),
                status: if stable {
                    ScaleFrameStatus::Ok
                } else {
                    ScaleFrameStatus::Unstable
                },
                weight_mg: Some(mg),
                stable,
                is_net_tare: is_nt,
                unit: unit_tok.into(),
                for_trade: true,
            }
        }
        Err(st) => ParsedScaleFrame {
            make: "standard_ascii".into(),
            status: st,
            weight_mg: None,
            stable: false,
            is_net_tare: is_nt,
            unit: unit_tok.into(),
            for_trade: true,
        },
    }
}

/// Deterministic 4-State `ZPLP-1` Zero-Pan Lock Guard shared by WASM & Android JNI.
#[derive(Debug, Clone)]
pub struct ZplpZeroPanGuard {
    pub max_capacity_mg: i64,
    pub zero_ttl_ms: u64,
    pub window_size: usize,
    pub state: ZplpState,
    pub last_zero_ms: Option<u64>,
    pub zero_streak: usize,
    pub window: Vec<i64>,
    pub locked_mg: Option<i64>,
}

impl Default for ZplpZeroPanGuard {
    fn default() -> Self {
        Self::new(220_000, 15_000, 8)
    }
}

impl ZplpZeroPanGuard {
    pub fn new(max_capacity_mg: i64, zero_ttl_ms: u64, window_size: usize) -> Self {
        Self {
            max_capacity_mg,
            zero_ttl_ms,
            window_size: window_size.max(3),
            state: ZplpState::AwaitingZero,
            last_zero_ms: None,
            zero_streak: 0,
            window: Vec::with_capacity(window_size.max(3)),
            locked_mg: None,
        }
    }

    pub fn ingest(&mut self, frame: &ParsedScaleFrame, timestamp_ms: u64) -> ZplpState {
        if matches!(
            frame.status,
            ScaleFrameStatus::Overload
                | ScaleFrameStatus::Underload
                | ScaleFrameStatus::NetTareForbidden
                | ScaleFrameStatus::InvalidUnit
                | ScaleFrameStatus::Malformed
        ) {
            self.state = ZplpState::FaultRollback;
            self.window.clear();
            self.locked_mg = None;
            return self.state;
        }

        let Some(mg) = frame.weight_mg else {
            return self.state;
        };

        if mg > self.max_capacity_mg || mg < -1 {
            self.state = ZplpState::FaultRollback;
            self.window.clear();
            self.locked_mg = None;
            return self.state;
        }

        if (-1..=1).contains(&mg) && frame.stable {
            self.zero_streak += 1;
            if self.zero_streak >= 3 {
                self.state = ZplpState::EmptyZeroVerified;
                self.last_zero_ms = Some(timestamp_ms);
                self.window.clear();
                self.locked_mg = None;
            }
            return self.state;
        }

        if mg.abs() > 1 {
            self.zero_streak = 0;
            let zero_fresh = match self.last_zero_ms {
                Some(z_ms) => {
                    self.state != ZplpState::AwaitingZero
                        && (self.state != ZplpState::EmptyZeroVerified
                            || timestamp_ms.saturating_sub(z_ms) <= self.zero_ttl_ms)
                }
                None => false,
            };
            if !zero_fresh {
                self.state = ZplpState::AwaitingZero;
                self.window.clear();
                return self.state;
            }

            self.state = ZplpState::Loading;
            self.window.push(mg);
            if self.window.len() > self.window_size {
                self.window.remove(0);
            }

            if self.window.len() == self.window_size {
                let min_v = *self.window.iter().min().unwrap_or(&mg);
                let max_v = *self.window.iter().max().unwrap_or(&mg);
                let rising = self.window.windows(2).all(|w| w[0] < w[1]);
                if rising && (max_v - min_v) >= 4 {
                    return self.state; // Thermal convection drift guard
                }
                if (max_v - min_v) <= 2 && frame.stable {
                    let mut sorted = self.window.clone();
                    sorted.sort_unstable();
                    self.locked_mg = Some(sorted[self.window_size / 2]);
                    self.state = ZplpState::Locked;
                }
            }
        }
        self.state
    }
}
