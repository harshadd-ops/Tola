"""Compliance PDF & schema tests: Rule 55 (registered vs unregistered) and BSA 2023 Sec 63."""

from __future__ import annotations

from fastapi.testclient import TestClient

from tola_api.main import app
from tola_api.pdf.gst_draft import render_gst_draft_pdf


def test_gst_draft_registered_and_unregistered_modes() -> None:
    pdf_reg = render_gst_draft_pdf(
        settlement_id="SET-REG",
        order_code="#14",
        shop_name="Shetty Jewellers",
        jeweller_name="Suresh Shetty",
        karigar_name="Rafiq Sheikh",
        issued_gross_mg=40000,
        returned_gross_mg=38620,
        purity_text="22K (916)",
        purity_fineness=916,
        carry_forward_mg=250,
        carry_forward_fine_mg=229,
        labour_amount_paise=480000,
        gst_paise=24000,
        total_invoice_paise=504000,
        payment_intent_id="PI-REG",
        karigar_gst_registered=True,
    )
    assert pdf_reg.startswith(b"%PDF-")
    assert b"Labour invoice for job work" in pdf_reg

    pdf_unreg = render_gst_draft_pdf(
        settlement_id="SET-UNREG",
        order_code="#12",
        shop_name="Shetty Jewellers",
        jeweller_name="Suresh Shetty",
        karigar_name="Manjunath Achar",
        issued_gross_mg=25000,
        returned_gross_mg=24480,
        purity_text="22K (916)",
        purity_fineness=916,
        carry_forward_mg=0,
        carry_forward_fine_mg=0,
        labour_amount_paise=320000,
        gst_paise=0,
        total_invoice_paise=320000,
        payment_intent_id="PI-UNREG",
        karigar_gst_registered=False,
        kharchi_deduction_paise=100000,
        net_upi_payable_paise=220000,
    )
    assert pdf_unreg.startswith(b"%PDF-")
    assert b"Unregistered artisan payment voucher" in pdf_unreg
    assert b"Sec 9\\(4\\) exempt" in pdf_unreg or b"Sec 9(4) exempt" in pdf_unreg


def test_bsa_sec63_certificate_endpoint() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S13"})
        resp = client.get("/v1/ledger/bsa-certificate?karigarId=p-rafiq")
        assert resp.status_code == 200
        assert resp.headers["content-type"].startswith("application/pdf")
        assert resp.content.startswith(b"%PDF-")
        assert b"BHARATIYA SAKSHYA ADHINIYAM" in resp.content
        assert b"VERIFIED INTACT" in resp.content
