//! `tola-verify-cli` — Cross-Language Golden Vector Generator & Verifier Bridge
//! Consumed by Python (`services/ai-adk`), Go (`services/gateway-go`), and CI conformance checks.

use std::env;

use serde_json::json;
use tola_ledger_core::chain::{
    build_merkle_proof, build_signing_preimage, compute_body_hash, compute_chain_hash,
    compute_merkle_root, verify_merkle_inclusion, verify_pair_chain, SignedChainEvent,
    GENESIS_HASH,
};
use tola_ledger_core::crypto::sign_ed25519_from_seed;
use tola_ledger_core::math::WastageMode;
use tola_ledger_core::reconcile::{reconcile_order, ReconcileInput};
use tola_ledger_core::settle::{compute_settlement, PanEntityType, SettlementInput};

fn emit_chain_v2_vectors() -> String {
    let j_seed = [0x11u8; 32];
    let k_seed = [0x22u8; 32];
    let rb_hash = [0x33u8; 32];

    let ev1_body = json!({
        "v": 2,
        "event_id": "0192f6a8-0000-7000-8000-000000000101",
        "pair_id": "PAIR-SHETTY-RAFIQ",
        "order_code": "#14",
        "type": "ISSUE",
        "gross_mg": 40000,
        "net_metal_mg": 40000,
        "fineness_ppt": 916,
        "fine_mg": 36640,
        "note": "হালকা সোল্ডার ফ্লাক্স দাগ আছে, তবে ওজন ঠিক আছে।"
    });
    let bh1 = compute_body_hash(&ev1_body).expect("bh1");
    let eh1 = compute_chain_hash(&GENESIS_HASH, 1, &bh1);
    let pre1 = build_signing_preimage("PAIR-SHETTY-RAFIQ", &bh1, &rb_hash);
    let (j_pk, j_sig1) = sign_ed25519_from_seed(&j_seed, &pre1);
    let (k_pk, k_sig1) = sign_ed25519_from_seed(&k_seed, &pre1);

    let ev2_body = json!({
        "v": 2,
        "event_id": "0192f6a8-0000-7000-8000-000000000102",
        "pair_id": "PAIR-SHETTY-RAFIQ",
        "order_code": "#14",
        "type": "RETURN",
        "gross_mg": 38120,
        "net_metal_mg": 38120,
        "scrap_mg": 500,
        "fineness_ppt": 916,
        "fine_mg": 34917
    });
    let bh2 = compute_body_hash(&ev2_body).expect("bh2");
    let eh2 = compute_chain_hash(&eh1, 2, &bh2);
    let pre2 = build_signing_preimage("PAIR-SHETTY-RAFIQ", &bh2, &rb_hash);
    let (_, j_sig2) = sign_ed25519_from_seed(&j_seed, &pre2);
    let (_, k_sig2) = sign_ed25519_from_seed(&k_seed, &pre2);

    let events = vec![
        SignedChainEvent {
            seq: 1,
            pair_id: "PAIR-SHETTY-RAFIQ".into(),
            body: ev1_body,
            body_hash_hex: hex::encode(bh1),
            prev_hash_hex: hex::encode(GENESIS_HASH),
            event_hash_hex: hex::encode(eh1),
            readback_sha256_hex: hex::encode(rb_hash),
            jeweller_pubkey_hex: hex::encode(j_pk),
            jeweller_sig_hex: hex::encode(j_sig1),
            karigar_pubkey_hex: hex::encode(k_pk),
            karigar_sig_hex: hex::encode(k_sig1),
        },
        SignedChainEvent {
            seq: 2,
            pair_id: "PAIR-SHETTY-RAFIQ".into(),
            body: ev2_body,
            body_hash_hex: hex::encode(bh2),
            prev_hash_hex: hex::encode(eh1),
            event_hash_hex: hex::encode(eh2),
            readback_sha256_hex: hex::encode(rb_hash),
            jeweller_pubkey_hex: hex::encode(j_pk),
            jeweller_sig_hex: hex::encode(j_sig2),
            karigar_pubkey_hex: hex::encode(k_pk),
            karigar_sig_hex: hex::encode(k_sig2),
        },
    ];

    let report = verify_pair_chain(&events);
    assert!(report.ok);

    let leaves = [eh1, eh2];
    let merkle_root = compute_merkle_root(&leaves);
    let proof_ev2 = build_merkle_proof(&leaves, 1).expect("proof");
    assert!(verify_merkle_inclusion(&eh2, &proof_ev2, &merkle_root));

    let rec = reconcile_order(&ReconcileInput {
        order_code: "#14".into(),
        wastage_mode: WastageMode::PercentOfGross,
        issued_net_mg: 40_000,
        declared_ppt: 916,
        returned_piece_net_mg: 38_120,
        returned_fineness_ppt: None,
        scrap_mg: 500,
        assay_cornet_mg: 0,
        dust_credit_mg: 0,
        adjustments_mg: 130,
        norm_bps: 250,
        extra_touch_ppt: 0,
    })
    .expect("reconcile");

    let stl = compute_settlement(&SettlementInput {
        gross_labour_paise: 480_000,
        dust_credit_paise: 0,
        kharchi_advance_paise: 0,
        retained_in_kind_fine_mg: 0,
        ibja_fine_rate_paise_per_g: 1_276_950,
        karigar_gst_registered: true,
        pan_entity_type: PanEntityType::IndividualOrHuf,
        ytd_prior_payments_paise: 0,
        karigar_has_merchant_mcc_vpa: false,
        days_since_acceptance: 4,
        has_written_agreement_45d: false,
        active_dispute_within_14d: false,
    })
    .expect("settle");

    let out = json!({
        "schema": "tola.chain_vectors.v2",
        "genesis_hash_hex": hex::encode(GENESIS_HASH),
        "events": events,
        "chain_verify_report": report,
        "merkle_checkpoint": {
            "root_hex": hex::encode(merkle_root),
            "leaf_index_1_proof": proof_ev2
        },
        "canonical_order_14": {
            "reconcile": rec,
            "settlement_registered": stl
        }
    });
    serde_json::to_string_pretty(&out).expect("json")
}

fn print_help() {
    println!(
        "tola-verify-cli — Tola Zero-Float Cryptographic Vector Generator & Verifier\n\n\
         USAGE:\n  \
           tola-verify-cli [OPTIONS]\n\n\
         OPTIONS:\n  \
           -h, --help                     Print this help message and exit\n  \
           --emit-vectors                 Print canonical chain_v2.json vectors to stdout (default)\n  \
           --emit-vectors-file <PATH>     Write UTF-8 (no BOM) chain_v2.json vectors to <PATH>\n"
    );
}

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    if args.iter().any(|a| a == "-h" || a == "--help") {
        print_help();
        return;
    }
    let payload = emit_chain_v2_vectors();
    if args.is_empty() || (args.len() == 1 && args[0] == "--emit-vectors") {
        println!("{payload}");
        return;
    }
    if args.len() == 2 && args[0] == "--emit-vectors-file" {
        if let Err(err) = std::fs::write(&args[1], format!("{payload}\n")) {
            eprintln!("ERROR [E_WRITE_VECTORS]: Failed to write '{}': {err}", args[1]);
            std::process::exit(1);
        }
        return;
    }
    eprintln!(
        "ERROR [E_INVALID_ARGS]: Unrecognized arguments: {:?}\nFIX: Run `tola-verify-cli --help` to see valid options.",
        args
    );
    std::process::exit(2);
}
