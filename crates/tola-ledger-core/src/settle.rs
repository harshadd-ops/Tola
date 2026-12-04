//! Statutory Settlement, GST SAC `9988`, Sec 194C TDS, MSMED Sec 43B(h) & NPCI `OC-185B` Router.

use serde::{Deserialize, Serialize};

use crate::math::{bps_round_half_up_paise, value_mg_in_paise, MathError};

/// NPCI OC-185B (15.09.2025) primary UPI ceilings in paise:
pub const NPCI_UPI_P2P_DAILY_CAP_PAISE: i64 = 10_000_000; // ₹1,00,000
pub const NPCI_UPI_MCC_5944_TXN_CAP_PAISE: i64 = 20_000_000; // ₹2,00,000

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PanEntityType {
    IndividualOrHuf,
    FirmOrCompany,
    NoPan206Aa,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PaymentRailRoute {
    ZeroPayable,
    UpiSingleP2p,
    UpiSingleMerchantMcc5944,
    SplitTrancheOrImpsNeft,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SettlementInput {
    pub gross_labour_paise: i64,
    pub dust_credit_paise: i64,
    pub kharchi_advance_paise: i64,
    pub retained_in_kind_fine_mg: i64,
    pub ibja_fine_rate_paise_per_g: i64,
    pub karigar_gst_registered: bool,
    pub pan_entity_type: PanEntityType,
    pub ytd_prior_payments_paise: i64,
    pub karigar_has_merchant_mcc_vpa: bool,
    pub days_since_acceptance: u32,
    pub has_written_agreement_45d: bool,
    pub active_dispute_within_14d: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SettlementOutput {
    pub taxable_labour_base_paise: i64,
    pub in_kind_gold_value_paise: i64,
    pub gst_rate_bps: i32,
    pub gst_paise: i64,
    pub tds_194c_bps: i32,
    pub tds_194c_paise: i64,
    pub net_cash_payable_paise: i64,
    pub payment_rail: PaymentRailRoute,
    pub msmed_43bh_due_days: u32,
    pub msmed_43bh_clock_paused: bool,
    pub msmed_43bh_overdue_flag: bool,
}

/// Compute statutory settlement matching Canonical Story Order #14 (`₹4,800` + `5%` `₹240` = `₹5,040`)
/// as well as unregistered `0%` GST, `Sec 194C` TDS, `MSMED Sec 43B(h)`, and `NPCI OC-185B`.
pub fn compute_settlement(inp: &SettlementInput) -> Result<SettlementOutput, MathError> {
    if inp.gross_labour_paise < 0
        || inp.dust_credit_paise < 0
        || inp.kharchi_advance_paise < 0
        || inp.retained_in_kind_fine_mg < 0
        || inp.ytd_prior_payments_paise < 0
    {
        return Err(MathError::NegativeWeight);
    }

    let in_kind_paise = value_mg_in_paise(inp.retained_in_kind_fine_mg, inp.ibja_fine_rate_paise_per_g)?;
    // Per 23/WBAAR/2022-23, taxable SAC 9988 job-work base includes cash labour + excess retained gold value
    let taxable_base = inp
        .gross_labour_paise
        .checked_add(in_kind_paise)
        .ok_or(MathError::Overflow)?;

    // SAC 9988: 5% (500 bps) ONLY if karigar is GST-registered; 0% if unregistered (no Sec 9(4) RCM)
    let gst_rate_bps = if inp.karigar_gst_registered { 500 } else { 0 };
    let gst_paise = bps_round_half_up_paise(taxable_base, gst_rate_bps)?;

    // Income Tax Sec 194C (Sec 393 IT Act 2025): > ₹30,000 single (3,000,000 paise) or > ₹1,00,000 FY (10,000,000 paise)
    let fy_total = inp
        .ytd_prior_payments_paise
        .checked_add(taxable_base)
        .ok_or(MathError::Overflow)?;
    let tds_triggered = taxable_base > 3_000_000 || fy_total > 10_000_000;
    let tds_194c_bps = if !tds_triggered {
        0
    } else {
        match inp.pan_entity_type {
            PanEntityType::IndividualOrHuf => 100, // 1%
            PanEntityType::FirmOrCompany => 200,   // 2%
            PanEntityType::NoPan206Aa => 2_000,    // 20%
        }
    };
    let tds_paise = bps_round_half_up_paise(taxable_base, tds_194c_bps)?;

    let net_cash = inp
        .gross_labour_paise
        .checked_add(inp.dust_credit_paise)
        .and_then(|v| v.checked_add(gst_paise))
        .and_then(|v| v.checked_sub(inp.kharchi_advance_paise))
        .and_then(|v| v.checked_sub(tds_paise))
        .ok_or(MathError::Overflow)?;

    let rail = if net_cash <= 0 {
        PaymentRailRoute::ZeroPayable
    } else if net_cash <= NPCI_UPI_P2P_DAILY_CAP_PAISE {
        PaymentRailRoute::UpiSingleP2p
    } else if inp.karigar_has_merchant_mcc_vpa && net_cash <= NPCI_UPI_MCC_5944_TXN_CAP_PAISE {
        PaymentRailRoute::UpiSingleMerchantMcc5944
    } else {
        PaymentRailRoute::SplitTrancheOrImpsNeft
    };

    let msmed_limit_days = if inp.has_written_agreement_45d { 45 } else { 15 };
    let msmed_overdue = !inp.active_dispute_within_14d && inp.days_since_acceptance > msmed_limit_days && net_cash > 0;

    Ok(SettlementOutput {
        taxable_labour_base_paise: taxable_base,
        in_kind_gold_value_paise: in_kind_paise,
        gst_rate_bps,
        gst_paise,
        tds_194c_bps,
        tds_194c_paise: tds_paise,
        net_cash_payable_paise: net_cash,
        payment_rail: rail,
        msmed_43bh_due_days: msmed_limit_days,
        msmed_43bh_clock_paused: inp.active_dispute_within_14d,
        msmed_43bh_overdue_flag: msmed_overdue,
    })
}
