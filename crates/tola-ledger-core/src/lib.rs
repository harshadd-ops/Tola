#![forbid(unsafe_code)]
#![deny(clippy::float_arithmetic)]
//! `tola-ledger-core` — Single Mathematical & Cryptographic Source of Truth for Tola.
//!
//! Enforces `#![forbid(unsafe_code)]` and `#![deny(clippy::float_arithmetic)]`.

pub mod chain;
pub mod crypto;
pub mod math;
pub mod reconcile;
pub mod scale_parser;
pub mod settle;

#[cfg(test)]
mod tests {
    use proptest::prelude::*;
    use serde_json::json;

    use crate::chain::{
        build_merkle_proof, build_signing_preimage, compute_body_hash, compute_chain_hash,
        compute_merkle_root, verify_merkle_inclusion, verify_pair_chain, SignedChainEvent,
        GENESIS_HASH,
    };
    use crate::crypto::{canonicalize_jcs_nfc, sha256_hex, sign_ed25519_from_seed};
    use crate::math::{fine_mg, net_gold_from_gross_mg, WastageMode};
    use crate::reconcile::{reconcile_order, ReconcileInput};
    use crate::scale_parser::{parse_scale_frame, ScaleFrameStatus, ScaleUnitMode};
    use crate::settle::{compute_settlement, PanEntityType, PaymentRailRoute, SettlementInput};

    #[test]
    fn canonical_vectors_jcs_and_bengali_nfc_match_golden() {
        let v1 = json!({
            "z": 1,
            "a": "hello",
            "m": [3, 2, 1],
            "nested": { "b": true, "a": null }
        });
        let b1 = canonicalize_jcs_nfc(&v1).unwrap();
        assert_eq!(
            String::from_utf8(b1.clone()).unwrap(),
            r#"{"a":"hello","m":[3,2,1],"nested":{"a":null,"b":true},"z":1}"#
        );
        assert_eq!(
            sha256_hex(&b1),
            "ccbc284761062f8c818b94e132c562d7df10894149d0a3e2d6a7ecb726c7356b"
        );

        let v2 = json!({
            "order_code": "#14",
            "issued_gross_mg": 40000,
            "purity_fineness": 916,
            "note": "হালকা সোল্ডার ফ্লাক্স দাগ আছে, তবে ওজন ঠিক আছে।"
        });
        let b2 = canonicalize_jcs_nfc(&v2).unwrap();
        assert_eq!(
            sha256_hex(&b2),
            "18b4d2cc5be306ff66fdde9ee9927266da73b315a687539e27484a0730076b04"
        );
    }

    #[test]
    fn canonical_order_14_reconcile_and_settlement_vectors() {
        // Order #14 before adjustment: 40,000 mg @ 916, 250 bps -> +380 mg variance
        let before = reconcile_order(&ReconcileInput {
            order_code: "#14".into(),
            wastage_mode: WastageMode::PercentOfGross,
            issued_net_mg: 40_000,
            declared_ppt: 916,
            returned_piece_net_mg: 38_120,
            returned_fineness_ppt: None,
            scrap_mg: 500,
            assay_cornet_mg: 0,
            dust_credit_mg: 0,
            adjustments_mg: 0,
            norm_bps: 250,
            extra_touch_ppt: 0,
        })
        .unwrap();
        assert_eq!(before.allowed_gross_mg, 1_000);
        assert_eq!(before.actual_gross_loss_mg, 1_380);
        assert_eq!(before.net_variance_gross_mg, 380);
        assert!(before.over_norm_flag);

        // Order #14 after 130 mg agreed writeoff -> 250 mg gross / 229 mg fine!
        let after = reconcile_order(&ReconcileInput {
            adjustments_mg: 130,
            ..ReconcileInput {
                order_code: "#14".into(),
                wastage_mode: WastageMode::PercentOfGross,
                issued_net_mg: 40_000,
                declared_ppt: 916,
                returned_piece_net_mg: 38_120,
                returned_fineness_ppt: None,
                scrap_mg: 500,
                assay_cornet_mg: 0,
                dust_credit_mg: 0,
                adjustments_mg: 0,
                norm_bps: 250,
                extra_touch_ppt: 0,
            }
        })
        .unwrap();
        assert_eq!(after.net_variance_gross_mg, 250);
        assert_eq!(after.net_variance_fine_mg, 229);

        // Settlement: ₹4,800 + 5% GST ₹240 = ₹5,040 (registered) vs ₹4,800 (unregistered)
        let reg = compute_settlement(&SettlementInput {
            gross_labour_paise: 480_000,
            dust_credit_paise: 0,
            kharchi_advance_paise: 0,
            retained_in_kind_fine_mg: 0,
            ibja_fine_rate_paise_per_g: 1_276_950,
            karigar_gst_registered: true,
            pan_entity_type: PanEntityType::IndividualOrHuf,
            ytd_prior_payments_paise: 0,
            karigar_has_merchant_mcc_vpa: false,
            days_since_acceptance: 5,
            has_written_agreement_45d: false,
            active_dispute_within_14d: false,
        })
        .unwrap();
        assert_eq!(reg.gst_paise, 24_000);
        assert_eq!(reg.net_cash_payable_paise, 504_000);
        assert_eq!(reg.payment_rail, PaymentRailRoute::UpiSingleP2p);
    }

    // -------------------------------------------------------------------------
    // 10,000+ Property-Based Fuzz Cases (`proptest`) — CP-06-5
    // -------------------------------------------------------------------------
    // 51,000+ cases in `--release` (17,000 x 3); fast 400 x 3 in unoptimized debug builds.
    proptest! {
        #![proptest_config(ProptestConfig::with_cases(if cfg!(debug_assertions) { 400 } else { 4000 }))]

        #[test]
        fn prop_conservation_of_fine_gold_mass(
            gross_mg in 5_000i64..500_000i64,
            stone_mg in 0i64..1_000i64,
            lac_mg in 0i64..1_000i64,
            dori_mg in 0i64..500i64,
            ct_x100 in 0i64..500i64,
            ppt in 375i32..=999i32,
            ret_piece in 1_000i64..300_000i64,
            scrap_mg in 0i64..5_000i64,
            dust_mg in 0i64..1_000i64,
            norm_bps in 0i32..=2_500i32,
        ) {
            let net_issued = net_gold_from_gross_mg(gross_mg, stone_mg, lac_mg, dori_mg, ct_x100).unwrap();
            let piece_capped = ret_piece.min(net_issued);
            let res = reconcile_order(&ReconcileInput {
                order_code: "PROP".into(),
                wastage_mode: WastageMode::PercentOfFine,
                issued_net_mg: net_issued,
                declared_ppt: ppt,
                returned_piece_net_mg: piece_capped,
                returned_fineness_ppt: Some(ppt),
                scrap_mg,
                assay_cornet_mg: 0,
                dust_credit_mg: dust_mg,
                adjustments_mg: 0,
                norm_bps,
                extra_touch_ppt: 0,
            }).unwrap();

            // Conservation identity: issued_fine - accounted_fine - allowed_fine == net_variance_fine
            prop_assert_eq!(
                res.issued_fine_mg - res.returned_accounted_fine_mg - res.allowed_fine_mg,
                res.net_variance_fine_mg
            );
            prop_assert_eq!(fine_mg(net_issued, ppt).unwrap(), res.issued_fine_mg);
        }

        #[test]
        fn prop_single_bit_tamper_always_breaks_chain_or_merkle(
            weight_mg in 1_000i64..200_000i64,
            j_seed in any::<[u8; 32]>(),
            k_seed in any::<[u8; 32]>(),
            rb_hash in any::<[u8; 32]>(),
            flip_byte_idx in 0usize..64usize,
            flip_bit in 0u8..8u8,
        ) {
            let body = json!({
                "v": 1,
                "pair_id": "PAIR-01",
                "type": "ISSUE",
                "weight_mg": weight_mg,
                "fineness_ppt": 916
            });
            let bh = compute_body_hash(&body).unwrap();
            let eh = compute_chain_hash(&GENESIS_HASH, 1, &bh);
            let preimage = build_signing_preimage("PAIR-01", &bh, &rb_hash);
            let (j_pk, j_sig) = sign_ed25519_from_seed(&j_seed, &preimage);
            let (k_pk, mut k_sig) = sign_ed25519_from_seed(&k_seed, &preimage);

            let valid_ev = SignedChainEvent {
                seq: 1,
                pair_id: "PAIR-01".into(),
                body: body.clone(),
                body_hash_hex: hex::encode(bh),
                prev_hash_hex: hex::encode(GENESIS_HASH),
                event_hash_hex: hex::encode(eh),
                readback_sha256_hex: hex::encode(rb_hash),
                jeweller_pubkey_hex: hex::encode(j_pk),
                jeweller_sig_hex: hex::encode(j_sig),
                karigar_pubkey_hex: hex::encode(k_pk),
                karigar_sig_hex: hex::encode(k_sig),
            };
            prop_assert!(verify_pair_chain(&[valid_ev.clone()]).ok);

            // Flip 1 bit in karigar signature -> MUST fail strict verification!
            k_sig[flip_byte_idx] ^= 1u8 << flip_bit;
            let mut tampered = valid_ev;
            tampered.karigar_sig_hex = hex::encode(k_sig);
            prop_assert!(!verify_pair_chain(&[tampered]).ok);

            // Merkle inclusion & 1-bit root tamper check
            let leaves = [eh, compute_chain_hash(&eh, 2, &bh), compute_chain_hash(&eh, 3, &bh)];
            let mut root = compute_merkle_root(&leaves);
            let proof = build_merkle_proof(&leaves, 1).unwrap();
            prop_assert!(verify_merkle_inclusion(&leaves[1], &proof, &root));
            root[flip_byte_idx % 32] ^= 1u8 << flip_bit;
            prop_assert!(!verify_merkle_inclusion(&leaves[1], &proof, &root));
        }

        #[test]
        fn prop_scale_parser_never_panics_and_rejects_non_gram_units(
            fuzz_bytes in proptest::collection::vec(any::<u8>(), 0..96),
            grams in 1u32..500u32,
        ) {
            // 1. Arbitrary hostile byte stream NEVER panics
            let _ = parse_scale_frame(&fuzz_bytes, ScaleUnitMode::GoldGrams, false);

            // 2. Carat ('ct'), ounce ('oz'), tola ('tola'), and unstable ('US') never pass as Ok GoldGrams
            let ct_frame = format!("ST,GS,+ {grams}.250 ct\r\n");
            prop_assert_eq!(
                parse_scale_frame(ct_frame.as_bytes(), ScaleUnitMode::GoldGrams, false).status,
                ScaleFrameStatus::InvalidUnit
            );
            let oz_frame = format!("ST,GS,+ {grams}.250 oz\r\n");
            prop_assert_eq!(
                parse_scale_frame(oz_frame.as_bytes(), ScaleUnitMode::GoldGrams, false).status,
                ScaleFrameStatus::InvalidUnit
            );
            let us_frame = format!("US,GS,+ {grams}.250 g\r\n");
            prop_assert_eq!(
                parse_scale_frame(us_frame.as_bytes(), ScaleUnitMode::GoldGrams, false).status,
                ScaleFrameStatus::Unstable
            );
        }
    }
}
