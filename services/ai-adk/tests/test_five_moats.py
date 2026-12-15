"""Targeted end-to-end API & math tests for Tola's five post-guidance upgrades."""

from __future__ import annotations

from fastapi.testclient import TestClient

from tola_api.ledger_core.units import compute_rbi_wip_valuation, predict_solder_melt_ppt
from tola_api.main import app
from tola_api.pdf.transit_pass import build_transit_pass_payload, render_transit_pass_pdf


def test_solder_dilution_kdm_ban_and_rbi_wip_math_parity() -> None:
    audit = predict_solder_melt_ppt(
        base_mg=40_000,
        base_ppt=916,
        solder_mg=1_200,
        solder_ppt=750,
        solder_type="NON_KDM_AG_CU_ZN",
    )
    assert audit["predicted_melt_ppt"] == 911
    assert audit["dilution_delta_ppt"] == -5

    val = compute_rbi_wip_valuation(36_640, 1_257_800, 1_298_400, 1_000)
    assert val["rbi_benchmark_paise_per_g"] == 1_257_800
    assert val["intrinsic_value_paise"] == 46_085_792
    assert val["stressed_value_paise"] == 41_477_213


def test_kl_and_ap_rule138f_directional_transit_pass_and_pdf() -> None:
    # 95,000 mg @ 916 = 87,020 mg fine * 1,257,800 / 1000 = 109,453,756 paise (> ₹10,00,000)
    ap_pass = build_transit_pass_payload(
        event_id="EV-AP-1",
        challan_serial="R55-0099-AP01",
        shop_id="shop-ap",
        shop_name="Vijayawada Saraf",
        shop_gstin="37AABCV1234F1Z2",
        shop_state_code="AP",
        karigar_id="p-rafiq",
        karigar_name="Rafiq Sheikh",
        order_code="#99",
        gross_mg=95_000,
        net_metal_mg=95_000,
        fineness_ppt=916,
        movement_direction="RETURN_AFTER_JOB_WORK",
        seal_serial="SEAL-AP9901",
    )
    assert ap_pass["ap_rule138f_part_a_required"] is True
    assert ap_pass["rule138f_part_a_required"] is True
    assert "ANDHRA PRADESH RULE 138F" in str(ap_pass["rule138f_state_notice"])
    assert ap_pass["movement_direction"] == "RETURN_AFTER_JOB_WORK"
    assert ap_pass["seal_serial"] == "SEAL-AP9901"
    pdf = render_transit_pass_pdf(ap_pass)
    assert pdf.startswith(b"%PDF-")


def test_wip_shield_gold_rate_override_anatomy_guards_and_arrival_check() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S02"})

        # 1. Gold rate override + WIP LTV shield + Bank Audit PDF
        gr = client.get("/v1/shops/shop-shetty/gold-rate")
        assert gr.status_code == 200
        assert gr.json()["ibja_999_prev_paise_g"] == 1_257_800

        ov = client.post("/v1/shops/shop-shetty/gold-rate/override", json={"rate_paise_per_g": 1_300_000})
        assert ov.status_code == 200
        assert ov.json()["source"] == "local_bhav_override"

        shield_0 = client.get("/v1/shops/shop-shetty/inventory-ltv-shield?shock_bps=0")
        shield_10 = client.get("/v1/shops/shop-shetty/inventory-ltv-shield?shock_bps=1000")
        assert shield_0.status_code == 200 and shield_10.status_code == 200
        assert shield_0.json()["open_fine_mg"] > 0
        assert shield_10.json()["stressed_value_paise"] < shield_0.json()["intrinsic_value_paise"]

        pdf_res = client.get("/v1/shops/shop-shetty/bank-wip-audit.pdf?shock_bps=1000")
        assert pdf_res.status_code == 200
        assert pdf_res.content.startswith(b"%PDF-")

        # Reset override back to IBJA
        rst = client.post("/v1/shops/shop-shetty/gold-rate/override", json={"rate_paise_per_g": None})
        assert rst.status_code == 200
        assert rst.json()["local_bhav_override_paise_g"] is None

        # 2. Anatomy/Solder guards: Cadmium KDM blocked on BIS 916; valid Non-KDM computes 911 ppt
        kdm_bad = client.post(
            "/v1/orders",
            json={
                "karigar_id": "p-rafiq",
                "title": "Blocked KDM chain",
                "order_type": "plain",
                "fineness": 916,
                "target_gross_mg": 40_000,
                "solder_mg": 1_200,
                "solder_ppt": 920,
                "solder_type": "BANNED_CADMIUM_KDM",
                "labour_paise": 300_000,
            },
        )
        assert kdm_bad.status_code == 422
        assert kdm_bad.json()["detail"]["code"] == "BANNED_KDM_SOLDER"

        ded_bad = client.post(
            "/v1/orders",
            json={
                "karigar_id": "p-rafiq",
                "title": "Excess lac bangle",
                "order_type": "antique",
                "fineness": 700,
                "target_gross_mg": 20_000,
                "stone_mg": 10_000,
                "lac_wax_mg": 10_000,
                "labour_paise": 200_000,
            },
        )
        assert ded_bad.status_code == 422
        assert ded_bad.json()["detail"]["code"] == "DEDUCTIONS_EXCEED_GROSS"

        good_ord = client.post(
            "/v1/orders",
            json={
                "karigar_id": "p-rafiq",
                "title": "Kolhapuri Saaj 70 Touch",
                "order_type": "antique",
                "fineness": 916,
                "target_gross_mg": 42_000,
                "lac_wax_mg": 2_000,
                "solder_mg": 1_200,
                "solder_ppt": 750,
                "solder_type": "NON_KDM_AG_CU_ZN",
                "rate_contract_mode": "RUPEE_RATE_LOCK",
                "labour_paise": 400_000,
            },
        )
        assert good_ord.status_code == 201
        body = good_ord.json()
        assert body["net_metal_mg"] == 40_000
        assert body["predicted_melt_ppt"] == 911
        assert body["rate_contract_mode"] == "RUPEE_RATE_LOCK"

        # 3. Arrival re-weigh verification (clean vs tampered)
        tp = client.post(
            "/v1/events/latest/transit-pass",
            json={"state_code": "AP", "movement_direction": "OUTWARD_FOR_JOB_WORK"},
        )
        assert tp.status_code == 201
        tp_data = tp.json()
        tok = tp_data["qr_verify_token"]
        gross_mg = tp_data["gross_mg"]

        clean = client.post(
            f"/v1/transit-passes/{tok}/arrival-check",
            json={"arrival_gross_mg": gross_mg, "seal_intact": True},
        )
        assert clean.status_code == 200
        assert clean.json()["status"] == "CLEARED"

        tampered = client.post(
            f"/v1/transit-passes/{tok}/arrival-check",
            json={"arrival_gross_mg": gross_mg - 140, "seal_intact": True},
        )
        assert tampered.status_code == 200
        assert tampered.json()["status"] == "TAMPER_ALERT"
        assert tampered.json()["delta_mg"] == -140
