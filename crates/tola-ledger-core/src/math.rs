//! Core integer-milligram, fineness (`ppt`), wastage (`bps`), and currency (`paise`) math.
//! Zero floating-point arithmetic anywhere.

use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Canonical 1 Tola = 11.664 g = 11,664 mg.
pub const ONE_TOLA_MG: i64 = 11_664;
/// Exact metric carat: 1.00 ct = 200 mg (100 cent = 200 mg => 1 cent = 2 mg).
pub const MG_PER_CARAT: i64 = 200;

/// The 7 BIS IS 1417 hallmark grades in ppt (24KS, 23K, 22K, 20K, 18K, 14K, 9K).
/// 9K (375) was added in July 2025. Anything else (999 bullion, 780 old-gold touch) is not a hallmark target.
pub const BIS_HALLMARK_GRADES_PPT: [i32; 7] = [995, 958, 916, 833, 750, 585, 375];

/// True when `fineness_ppt` is one of the BIS IS 1417 hallmark grades.
pub fn is_bis_hallmark_grade(fineness_ppt: i32) -> bool {
    BIS_HALLMARK_GRADES_PPT.contains(&fineness_ppt)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WastageMode {
    /// Allowed loss = `floor(issued_net_mg * norm_bps / 10_000)` (Canonical Order #14).
    PercentOfGross,
    /// Allowed fine loss = `floor(issued_fine_mg * norm_bps / 10_000)`.
    PercentOfFine,
    /// Zaveri Bazaar / Rajkot Fine Hisab: returned piece credited at `assayed_ppt + extra_touch_ppt`.
    ExtraTouchPpt,
    /// Coimbatore / Thrissur zero-cash seikooli: retained gold allowance is sole compensation.
    SetharamInKind,
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum MathError {
    #[error("fineness_ppt {0} out of valid range 1..=1000")]
    InvalidFineness(i32),
    #[error("basis points {0} out of valid range 0..=10000")]
    InvalidBps(i32),
    #[error("negative physical weight input is invalid")]
    NegativeWeight,
    #[error("non-metal deductions exceed gross weighed mass")]
    DeductionsExceedGross,
    #[error("cadmium (KDM) solder is prohibited on BIS IS 1417 hallmark targets")]
    CadmiumSolderProhibited,
    #[error("integer arithmetic overflow")]
    Overflow,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SolderType {
    /// BIS IS 3095:2025 on-caratage cadmium-free plumb solder (e.g. 918 ppt for 22K).
    Is3095Plumb,
    /// Lower-karat cadmium-free Au-Ag-Cu-Zn tanka (650..750 ppt).
    NonKdmAgCuZn,
    /// Legacy cadmium (KDM) solder — banned by BIS due to toxic 767C fumes.
    BannedCadmiumKdm,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct SolderAudit {
    pub base_mg: i64,
    pub base_ppt: i32,
    pub solder_mg: i64,
    pub solder_ppt: i32,
    pub predicted_melt_ppt: i32,
    pub dilution_delta_ppt: i32,
    pub kdm_blocked: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct WipValuation {
    pub open_fine_mg: i64,
    pub rbi_benchmark_paise_per_g: i64,
    pub shock_bps: i32,
    pub intrinsic_value_paise: i64,
    pub stressed_value_paise: i64,
    pub stress_delta_paise: i64,
}

/// Floor fine-gold conversion matching `PROJECT_BRIEF.md`: `floor(weight_mg * fineness_ppt / 1000)`.
///
/// Rejects negative physical weights with `MathError::NegativeWeight`.
pub fn fine_mg(weight_mg: i64, fineness_ppt: i32) -> Result<i64, MathError> {
    if !(1..=1_000).contains(&fineness_ppt) {
        return Err(MathError::InvalidFineness(fineness_ppt));
    }
    if weight_mg < 0 {
        return Err(MathError::NegativeWeight);
    }
    let prod = i128::from(weight_mg)
        .checked_mul(i128::from(fineness_ppt))
        .ok_or(MathError::Overflow)?;
    let q = prod.div_euclid(1_000);
    i64::try_from(q).map_err(|_| MathError::Overflow)
}

/// Symmetric signed fine-gold conversion for variances/deltas that may be negative (under-norm).
///
/// Truncates symmetrically toward zero so `signed_fine_mg(-w, ppt) == -signed_fine_mg(w, ppt)`.
pub fn signed_fine_mg(weight_mg: i64, fineness_ppt: i32) -> Result<i64, MathError> {
    if !(1..=1_000).contains(&fineness_ppt) {
        return Err(MathError::InvalidFineness(fineness_ppt));
    }
    let sign: i128 = if weight_mg < 0 { -1 } else { 1 };
    let abs_mg = i128::from(weight_mg).abs();
    let prod = abs_mg
        .checked_mul(i128::from(fineness_ppt))
        .ok_or(MathError::Overflow)?;
    let q = prod
        .div_euclid(1_000)
        .checked_mul(sign)
        .ok_or(MathError::Overflow)?;
    i64::try_from(q).map_err(|_| MathError::Overflow)
}

/// Basis-point floor allowance: `floor(amount_mg * bps / 10_000)`.
pub fn bps_floor_mg(amount_mg: i64, bps: i32) -> Result<i64, MathError> {
    if !(0..=10_000).contains(&bps) {
        return Err(MathError::InvalidBps(bps));
    }
    if amount_mg < 0 {
        return Err(MathError::NegativeWeight);
    }
    let prod = i128::from(amount_mg)
        .checked_mul(i128::from(bps))
        .ok_or(MathError::Overflow)?;
    let q = prod.div_euclid(10_000);
    i64::try_from(q).map_err(|_| MathError::Overflow)
}

/// Half-up basis-point calculation for currency (`paise`): `round_half_up(paise * bps / 10_000)`.
pub fn bps_round_half_up_paise(amount_paise: i64, bps: i32) -> Result<i64, MathError> {
    if !(0..=10_000).contains(&bps) {
        return Err(MathError::InvalidBps(bps));
    }
    if amount_paise < 0 {
        return Err(MathError::NegativeWeight);
    }
    let prod = i128::from(amount_paise)
        .checked_mul(i128::from(bps))
        .ok_or(MathError::Overflow)?;
    let rounded = prod
        .checked_add(5_000)
        .ok_or(MathError::Overflow)?
        .div_euclid(10_000);
    i64::try_from(rounded).map_err(|_| MathError::Overflow)
}

/// Value of `weight_mg` in `paise` given `rate_paise_per_gram`, rounded half-up.
pub fn value_mg_in_paise(weight_mg: i64, rate_paise_per_gram: i64) -> Result<i64, MathError> {
    if rate_paise_per_gram < 0 {
        return Err(MathError::NegativeWeight);
    }
    let sign: i128 = if weight_mg < 0 { -1 } else { 1 };
    let abs_mg = i128::from(weight_mg).abs();
    let prod = abs_mg
        .checked_mul(i128::from(rate_paise_per_gram))
        .ok_or(MathError::Overflow)?;
    let rounded = prod
        .checked_add(500)
        .ok_or(MathError::Overflow)?
        .div_euclid(1_000)
        .checked_mul(sign)
        .ok_or(MathError::Overflow)?;
    i64::try_from(rounded).map_err(|_| MathError::Overflow)
}

/// Deduct stones, lac/wax, dori/thread, and stone carats (`ct_x100` where `100 = 1.00 ct = 200 mg`)
/// to obtain exact precious metal mass (`net_metal_mg`).
pub fn net_gold_from_gross_mg(
    gross_mg: i64,
    stone_mg: i64,
    lac_mg: i64,
    dori_mg: i64,
    carat_stones_ct_x100: i64,
) -> Result<i64, MathError> {
    if gross_mg < 0 || stone_mg < 0 || lac_mg < 0 || dori_mg < 0 || carat_stones_ct_x100 < 0 {
        return Err(MathError::NegativeWeight);
    }
    // 1.00 ct (ct_x100 == 100) = 200 mg => 1 unit of ct_x100 = 2 mg exact!
    let carat_mg = carat_stones_ct_x100
        .checked_mul(2)
        .ok_or(MathError::Overflow)?;
    let deductions = stone_mg
        .checked_add(lac_mg)
        .and_then(|v| v.checked_add(dori_mg))
        .and_then(|v| v.checked_add(carat_mg))
        .ok_or(MathError::Overflow)?;
    if deductions > gross_mg {
        return Err(MathError::DeductionsExceedGross);
    }
    Ok(gross_mg - deductions)
}

/// Split recovered workshop *nyara/bhuka* sweepings (`total_fine_mg`) by `karigar_share_bps`.
pub fn nyara_dust_split_mg(
    total_recovered_fine_mg: i64,
    karigar_share_bps: i32,
) -> Result<(i64, i64), MathError> {
    let karigar_mg = bps_floor_mg(total_recovered_fine_mg, karigar_share_bps)?;
    let shop_mg = total_recovered_fine_mg
        .checked_sub(karigar_mg)
        .ok_or(MathError::Overflow)?;
    Ok((karigar_mg, shop_mg))
}

/// Verify multi-stage handoff mass conservation (`Stage[k].closing_mg == Stage[k+1].opening_mg`).
pub fn verify_stage_handoff_conservation(stages: &[(i64, i64)]) -> bool {
    stages.windows(2).all(|pair| pair[0].1 == pair[1].0)
}

/// Predict composite post-melt fineness (`ppt`) under IS 3095:2025 solder mass conservation.
///
/// Rejects `SolderType::BannedCadmiumKdm` on BIS IS 1417 hallmark targets.
pub fn predict_solder_melt_ppt(
    base_mg: i64,
    base_ppt: i32,
    solder_mg: i64,
    solder_ppt: i32,
    solder_type: SolderType,
    is_bis_target: bool,
) -> Result<SolderAudit, MathError> {
    if base_mg < 0 || solder_mg < 0 {
        return Err(MathError::NegativeWeight);
    }
    if !(1..=1_000).contains(&base_ppt) {
        return Err(MathError::InvalidFineness(base_ppt));
    }
    if solder_mg > 0 && !(1..=1_000).contains(&solder_ppt) {
        return Err(MathError::InvalidFineness(solder_ppt));
    }
    if solder_type == SolderType::BannedCadmiumKdm && is_bis_target {
        return Err(MathError::CadmiumSolderProhibited);
    }
    let total_mg = i128::from(base_mg)
        .checked_add(i128::from(solder_mg))
        .ok_or(MathError::Overflow)?;
    let predicted_ppt = if total_mg == 0 || solder_mg == 0 {
        base_ppt
    } else {
        let num = i128::from(base_mg)
            .checked_mul(i128::from(base_ppt))
            .and_then(|v| {
                i128::from(solder_mg)
                    .checked_mul(i128::from(solder_ppt))
                    .and_then(|s| v.checked_add(s))
            })
            .ok_or(MathError::Overflow)?;
        let q = num.div_euclid(total_mg);
        i32::try_from(q).map_err(|_| MathError::Overflow)?
    };
    Ok(SolderAudit {
        base_mg,
        base_ppt,
        solder_mg,
        solder_ppt,
        predicted_melt_ppt: predicted_ppt,
        dilution_delta_ppt: predicted_ppt - base_ppt,
        kdm_blocked: false,
    })
}

/// Value open pure-gold WIP (`open_fine_mg`) under RBI/2025-26/47 Para 17 (`min(prev, 30d_avg)`)
/// and stress-test under a `shock_bps` price drop (e.g. 500 = -5%, 1000 = -10%).
pub fn compute_rbi_wip_valuation(
    open_fine_mg: i64,
    ibja_prev_paise_per_g: i64,
    ibja_30d_paise_per_g: i64,
    shock_bps: i32,
) -> Result<WipValuation, MathError> {
    if open_fine_mg < 0 || ibja_prev_paise_per_g < 0 || ibja_30d_paise_per_g < 0 {
        return Err(MathError::NegativeWeight);
    }
    if !(0..=10_000).contains(&shock_bps) {
        return Err(MathError::InvalidBps(shock_bps));
    }
    let benchmark = ibja_prev_paise_per_g.min(ibja_30d_paise_per_g);
    let intrinsic = value_mg_in_paise(open_fine_mg, benchmark)?;
    let drop = bps_round_half_up_paise(intrinsic, shock_bps)?;
    let stressed = intrinsic.checked_sub(drop).ok_or(MathError::Overflow)?;
    Ok(WipValuation {
        open_fine_mg,
        rbi_benchmark_paise_per_g: benchmark,
        shock_bps,
        intrinsic_value_paise: intrinsic,
        stressed_value_paise: stressed,
        stress_delta_paise: stressed - intrinsic,
    })
}
