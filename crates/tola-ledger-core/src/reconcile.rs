//! Order reconciliation, 4 WastageModes, *tunch* dilution flags & integer MAD z-scores.

use serde::{Deserialize, Serialize};

use crate::math::{bps_floor_mg, fine_mg, is_bis_hallmark_grade, signed_fine_mg, MathError, WastageMode};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReconcileInput {
    pub order_code: String,
    pub wastage_mode: WastageMode,
    pub issued_net_mg: i64,
    pub declared_ppt: i32,
    pub returned_piece_net_mg: i64,
    pub returned_fineness_ppt: Option<i32>,
    pub scrap_mg: i64,
    pub assay_cornet_mg: i64,
    pub dust_credit_mg: i64,
    pub adjustments_mg: i64,
    pub norm_bps: i32,
    pub extra_touch_ppt: i32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReconcileResult {
    pub order_code: String,
    pub issued_fine_mg: i64,
    pub returned_accounted_gross_mg: i64,
    pub returned_accounted_fine_mg: i64,
    pub actual_gross_loss_mg: i64,
    pub allowed_gross_mg: i64,
    pub allowed_fine_mg: i64,
    pub net_variance_gross_mg: i64,
    pub net_variance_fine_mg: i64,
    pub over_norm_flag: bool,
    pub tunch_mismatch_flag: bool,
    pub bis_xrf_reject_risk: bool,
}

/// Reconcile a single order across any of the 4 signed `WastageMode` regimes while
/// guaranteeing strict fine-gold mass conservation.
pub fn reconcile_order(inp: &ReconcileInput) -> Result<ReconcileResult, MathError> {
    if inp.issued_net_mg < 0
        || inp.returned_piece_net_mg < 0
        || inp.scrap_mg < 0
        || inp.assay_cornet_mg < 0
        || inp.dust_credit_mg < 0
        || inp.adjustments_mg < 0
    {
        return Err(MathError::NegativeWeight);
    }

    let assayed_ppt = inp.returned_fineness_ppt.unwrap_or(inp.declared_ppt);
    let issued_fine = fine_mg(inp.issued_net_mg, inp.declared_ppt)?;

    let piece_fine = fine_mg(inp.returned_piece_net_mg, assayed_ppt)?;
    let scrap_fine = fine_mg(inp.scrap_mg, inp.declared_ppt)?;
    let cornet_fine = fine_mg(inp.assay_cornet_mg, assayed_ppt)?;
    let dust_fine = fine_mg(inp.dust_credit_mg, inp.declared_ppt)?;
    let adj_fine = fine_mg(inp.adjustments_mg, inp.declared_ppt)?;

    let accounted_gross = inp
        .returned_piece_net_mg
        .checked_add(inp.scrap_mg)
        .and_then(|v| v.checked_add(inp.assay_cornet_mg))
        .and_then(|v| v.checked_add(inp.dust_credit_mg))
        .and_then(|v| v.checked_add(inp.adjustments_mg))
        .ok_or(MathError::Overflow)?;

    let accounted_fine = piece_fine
        .checked_add(scrap_fine)
        .and_then(|v| v.checked_add(cornet_fine))
        .and_then(|v| v.checked_add(dust_fine))
        .and_then(|v| v.checked_add(adj_fine))
        .ok_or(MathError::Overflow)?;

    let actual_gross_loss = inp
        .issued_net_mg
        .checked_sub(
            inp.returned_piece_net_mg
                .checked_add(inp.scrap_mg)
                .and_then(|v| v.checked_add(inp.assay_cornet_mg))
                .and_then(|v| v.checked_add(inp.dust_credit_mg))
                .ok_or(MathError::Overflow)?,
        )
        .ok_or(MathError::Overflow)?;

    let (allowed_gross, allowed_fine) = match inp.wastage_mode {
        WastageMode::PercentOfGross | WastageMode::SetharamInKind => {
            let ag = bps_floor_mg(inp.issued_net_mg, inp.norm_bps)?;
            let af = fine_mg(ag, inp.declared_ppt)?;
            (ag, af)
        }
        WastageMode::PercentOfFine => {
            let af = bps_floor_mg(issued_fine, inp.norm_bps)?;
            let ag = bps_floor_mg(inp.issued_net_mg, inp.norm_bps)?;
            (ag, af)
        }
        WastageMode::ExtraTouchPpt => {
            if !(0..=200).contains(&inp.extra_touch_ppt) {
                return Err(MathError::InvalidFineness(inp.extra_touch_ppt));
            }
            // ExtraTouchPpt credits `returned_piece_net_mg * extra_touch_ppt / 1000` fine gold
            let prod = i128::from(inp.returned_piece_net_mg)
                .checked_mul(i128::from(inp.extra_touch_ppt))
                .ok_or(MathError::Overflow)?;
            let af = i64::try_from(prod.div_euclid(1_000)).map_err(|_| MathError::Overflow)?;
            (af, af)
        }
    };

    let net_variance_gross = inp
        .issued_net_mg
        .checked_sub(accounted_gross)
        .and_then(|v| v.checked_sub(allowed_gross))
        .ok_or(MathError::Overflow)?;

    let tunch_mismatch = assayed_ppt != inp.declared_ppt;
    // The hallmarking centre's XRF tolerance only matters for pieces declared at a BIS grade;
    // a 780-touch old-gold remake or 999 bullion is never sent for hallmarking at that grade.
    let bis_xrf_reject_risk = is_bis_hallmark_grade(inp.declared_ppt) && assayed_ppt < (inp.declared_ppt - 5);

    // When purity matches and mode is PercentOfGross/Setharam, fine variance = signed_fine_mg(net_variance_gross)
    // preserving Canonical Story Order #14 (`250 mg` gross @ `916` -> `229 mg` fine!) with symmetric negative rounding.
    let net_variance_fine = if !tunch_mismatch
        && matches!(
            inp.wastage_mode,
            WastageMode::PercentOfGross | WastageMode::SetharamInKind
        ) {
        signed_fine_mg(net_variance_gross, inp.declared_ppt)?
    } else {
        issued_fine
            .checked_sub(accounted_fine)
            .and_then(|v| v.checked_sub(allowed_fine))
            .ok_or(MathError::Overflow)?
    };

    Ok(ReconcileResult {
        order_code: inp.order_code.clone(),
        issued_fine_mg: issued_fine,
        returned_accounted_gross_mg: accounted_gross,
        returned_accounted_fine_mg: accounted_fine,
        actual_gross_loss_mg: actual_gross_loss,
        allowed_gross_mg: allowed_gross,
        allowed_fine_mg: allowed_fine,
        net_variance_gross_mg: net_variance_gross,
        net_variance_fine_mg: net_variance_fine,
        over_norm_flag: net_variance_gross > 0 || net_variance_fine > 0,
        tunch_mismatch_flag: tunch_mismatch,
        bis_xrf_reject_risk,
    })
}

/// Integer Modified Z-Score (`x100`, so `240` = `2.40`) using integer median & MAD (`0.6745 * 10000 = 6745`).
pub fn modified_z_score_x100(sample: i64, history: &[i64]) -> i64 {
    if history.len() < 3 {
        return 0;
    }
    let mut sorted = history.to_vec();
    sorted.sort_unstable();
    let mid = sorted.len() / 2;
    let median = if sorted.len() % 2 == 1 {
        sorted[mid]
    } else {
        (sorted[mid - 1] + sorted[mid]) / 2
    };

    let mut abs_devs: Vec<i64> = sorted.iter().map(|v| (*v - median).abs()).collect();
    abs_devs.sort_unstable();
    let mad = if abs_devs.len() % 2 == 1 {
        abs_devs[mid]
    } else {
        (abs_devs[mid - 1] + abs_devs[mid]) / 2
    }
    .max(1);

    let num = i128::from(sample - median) * 6745 * 100;
    let den = i128::from(mad) * 10_000;
    i64::try_from(num / den).unwrap_or(0)
}
