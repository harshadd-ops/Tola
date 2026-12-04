"""End-to-end API tests for live workflows (tunch, stone, kharchi, reject, DPDP, unregistered GST)."""

from __future__ import annotations

from fastapi.testclient import TestClient

from tola_api.main import app


def test_full_unregistered_karigar_live_workflow() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={})

        # 1. Legal Metrology ScaleDevice & DPDP Consent endpoints
        devs = client.get("/v1/shops/shop-shetty/devices").json()["devices"]
        assert any(d["for_trade"] and "Class II" in d["accuracy_class"] for d in devs)

        cons = client.post(
            "/v1/shops/karigar/p-manju/consents",
            json={"purpose_code": "C4_WHATSAPP_IVR", "granted": True, "lang": "kn"},
        )
        assert cons.status_code == 200 and cons.json()["granted"] is True

        # 2. Record a mid-week kharchi advance for Manjunath (unregistered karigar)
        kh = client.post(
            "/v1/shops/shop-shetty/kharchi",
            json={"karigar_id": "p-manju", "amount_paise": 100000, "note": "Wednesday kharchi"},
        )
        assert kh.status_code == 201

        # 3. Create order #20 for Manjunath -> Issue -> Return with stone & tunch -> Reconcile -> Settle
        ord_res = client.post(
            "/v1/orders",
            json={
                "code": "#20",
                "karigar_id": "p-manju",
                "title": "Studded temple necklace",
                "order_type": "studded",
                "fineness": 916,
                "target_gross_mg": 30000,
                "stone_mg": 2000,
                "labour_paise": 450000,
            },
        )
        assert ord_res.status_code == 201
        oid = ord_res.json()["id"]

        issue_ev = client.post(
            "/v1/events",
            json={
                "event_type": "ISSUE",
                "order_id": oid,
                "karigar_id": "p-manju",
                "gold_mg": 30000,
                "fineness": 916,
                "auto_sign_karigar": False,
            },
        )
        assert issue_ev.status_code == 201
        ev_id = issue_ev.json()["id"]

        # Test karigar rejection path (Na)
        rej = client.post(
            f"/v1/events/{ev_id}/signatures",
            json={"signer_id": "p-manju", "decision": "reject", "reason": "Scale showed 29.950 g"},
        )
        assert rej.status_code == 200
        assert rej.json()["status"] == "rejected"
        assert "29.950" in rej.json()["rejection_reason"]

        # Approve & seal, return with stone deduction (30.5 g gross - 2.0 g stone = 28.5 g net) + 902 tunch
        ok_sig = client.post(
            f"/v1/events/{ev_id}/signatures",
            json={"signer_id": "p-manju", "decision": "approve", "auto_demo_sign": True},
        )
        assert ok_sig.status_code == 200 and ok_sig.json()["sealed"] is True

        ret_ev = client.post(
            "/v1/events",
            json={
                "event_type": "RETURN",
                "order_id": oid,
                "karigar_id": "p-manju",
                "gold_mg": 30500,
                "stone_mg": 2000,
                "scrap_mg": 200,
                "returned_fineness": 902,
                "huid_lot_ref": "HUID-BLR-409",
                "auto_sign_karigar": True,
            },
        )
        assert ret_ev.status_code == 201
        assert ret_ev.json()["payload"]["net_gold_mg"] == 28500
        assert ret_ev.json()["payload"]["fineness"] == 902

        # Run live multi-order reconciliation -> #20 must flag tunch_mismatch_flag
        rec = client.post("/v1/reconciliation/runs", json={"week": "2026-W43"})
        assert rec.status_code == 201
        row20 = next(r for r in rec.json()["rows"] if r["order_code"] == "#20")
        assert row20["tunch_mismatch_flag"] is True
        assert row20["flagged"] is True

        # Open & resolve dynamic dispute
        disp = client.post(
            "/v1/disputes",
            json={
                "order_id": oid,
                "karigar_id": "p-manju",
                "disputed_variance_mg": 650,
                "text": "KDM solder test variance",
            },
        )
        assert disp.status_code == 201
        did = disp.json()["id"]
        res_disp = client.post(f"/v1/disputes/{did}/resolve", json={"allowance_mg": 200})
        assert res_disp.status_code == 200 and res_disp.json()["status"] == "RESOLVED"

        # Unregistered Manjunath (#12 Rs 2600 + #20 Rs 4500 = Rs 7100) -> 0% GST - Rs 1000 kharchi
        stl = client.post("/v1/settlements", json={"karigar_id": "p-manju"})
        assert stl.status_code == 201
        sid = stl.json()["id"]
        summary = stl.json()["summary"]
        assert summary["karigar_gst_registered"] is False
        assert summary["gst_paise"] == 0
        assert summary["kharchi_deduction_paise"] == 100000
        assert summary["net_upi_payable_paise"] == 610000
        assert "#12" in summary["orders_closed"] and "#20" in summary["orders_closed"]

        # Dual approve & dynamic UPI intent + unregistered Rule 55 voucher PDF
        client.post(f"/v1/settlements/{sid}/approve", json={"signer_id": "p-suresh", "role": "jeweller"})
        client.post(f"/v1/settlements/{sid}/approve", json={"signer_id": "p-manju", "role": "karigar"})
        pi = client.post(f"/v1/settlements/{sid}/payment-intent")
        assert pi.status_code == 201
        assert pi.json()["amount_inr"] == "6100.00"
        assert "am=6100.00" in pi.json()["upi_uri"]

        pdf = client.get(f"/v1/settlements/{sid}/gst-draft")
        assert pdf.status_code == 200 and b"Unregistered artisan payment voucher" in pdf.content

        # Multi-shop karigar workspace check
        ws = client.get("/v1/shops/karigar/p-rafiq/workspace")
        assert ws.status_code == 200
        assert len(ws.json()["shop_balances"]) == 3
