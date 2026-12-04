#![deny(clippy::float_arithmetic)]
//! `tola-ledger-core` — Sovereign Integer-Milligram & Cryptographic Core for Tola.
//!
//! Iron Law: Zero floating-point arithmetic (`#![deny(clippy::float_arithmetic)]`).
//! Expanded in full in Prompt 06 with WASM, Android JNI, PyO3, 4 WastageModes,
//! Unicode NFC + RFC 8785 JCS, SHA-256 hash chain, C2SP Merkle Checkpoints,
//! TOLA-ED25519-STRICT / ES256 verification, and ZPLP-1 balance frame parsing.

use unicode_normalization::UnicodeNormalization;

/// Canonical 1 Tola in milligrams (11.664 g = 11,664 mg).
pub const ONE_TOLA_MG: i64 = 11_664;

/// Normalize any UTF-8 text to Unicode NFC prior to RFC 8785 JCS canonicalization.
pub fn normalize_nfc(input: &str) -> String {
    input.nfc().collect()
}

/// Deterministic fine-gold conversion: `floor(net_mg * fineness_ppt / 1000)`.
pub fn compute_fine_mg(net_mg: i64, fineness_ppt: u16) -> Result<i64, &'static str> {
    if fineness_ppt == 0 || fineness_ppt > 1_000 {
        return Err("INVALID_FINENESS_PPT");
    }
    let prod = i128::from(net_mg) * i128::from(fineness_ppt);
    Ok(prod.div_euclid(1_000) as i64)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn canonical_story_order_14_fine_mg() {
        assert_eq!(compute_fine_mg(40_000, 916).unwrap(), 36_640);
        assert_eq!(compute_fine_mg(250, 916).unwrap(), 229);
    }
}
