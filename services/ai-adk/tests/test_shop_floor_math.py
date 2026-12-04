"""Tests for shop-floor jewellery arithmetic: tunch, stone/lac, nyara dust, kharchi, GST & TDS."""

from __future__ import annotations

import pytest

from tola_api.ledger_core.reconcile import reconcile_order
from tola_api.ledger_core.settle import compute_settlement
from tola_api.ledger_core.units import (
    net_gold_from_gross_mg,
    nyara_dust_split_mg,
    tds_194c_paise,
)


def test_stone_lac_deduction() -> None:
    assert net_gold_from_gross_mg(42500, 2500) == 40000
    assert net_gold_from_gross_mg(40000, 0) == 40000
    with pytest.raises(ValueError):
        net_gold_from_gross_mg(1000, 1500)


def test_tunch_dilution_flags_shortfall_even_when_gross_matches() -> None:
    # Issued 40.000 g @ 916 (36,640 mg fine); norm 2.50% = 1,000 mg gross (916 mg fine)
    # Returned 39.000 g @ 895 tunch (34,905 mg fine): fine loss 1,735 mg vs 916 allowed -> +819 mg!
    row = reconcile_order(
        order_id="order-tunch",
        order_code="#99",
        karigar_id="p-rafiq",
        issued_mg=40000,
        piece_mg=39000,
        scrap_mg=0,
        dust_mg=0,
        norm_bp=250,
        fineness=916,
        returned_fineness=895,
    )
    assert row.tunch_mismatch_flag is True
    assert row.flagged is True
    assert row.issued_fine_mg == 36640
    assert row.returned_fine_mg == 34905
    assert row.variance_fine_mg == 819


def test_studded_stone_deduction_in_reconcile() -> None:
    # Gross studded piece 42.120 g with 4.000 g stones -> net 38.120 g + 0.500 g scrap -> Order #14 math
    row = reconcile_order(
        order_id="order-studded",
        order_code="#100",
        karigar_id="p-rafiq",
        issued_mg=40000,
        piece_mg=42120,
        scrap_mg=500,
        dust_mg=0,
        norm_bp=250,
        fineness=916,
        stone_mg=4000,
    )
    assert row.piece_mg == 38120
    assert row.returned_mg == 38620
    assert row.variance_mg == 380


def test_nyara_dust_split_and_tds_194c() -> None:
    k_mg, s_mg = nyara_dust_split_mg(501, 5000)
    assert k_mg == 250
    assert s_mg == 251
    assert k_mg + s_mg == 501

    # Below Rs 30,000 single & Rs 1,00,000 annual -> 0 TDS
    assert tds_194c_paise(480000) == 0
    # Rs 35,000 single payment -> 1% TDS = Rs 350 (35000 paise)
    assert tds_194c_paise(3500000, is_individual_huf=True) == 35000
    # In-kind retention gross-up pushing above threshold -> 1% on total
    assert tds_194c_paise(2500000, in_kind_gold_mg=1000, fineness=916, gold_24k_paise_per_g=1490400) > 0


def test_settlement_unregistered_karigar_and_kharchi_netting() -> None:
    stl = compute_settlement(
        karigar_id="p-manju",
        period_start="2026-10-12",
        period_end="2026-10-18",
        orders_closed=["#12"],
        opening_gold_with_karigar_mg=0,
        issued_mg=25000,
        returned_net_gold_mg=24480,
        scrap_mg=0,
        dust_credit_mg=0,
        allowed_wastage_mg=625,
        approved_adjustment_mg=0,
        labour_paise=320000,
        fineness=916,
        karigar_gst_registered=False,
        kharchi_deduction_paise=100000,
        tds_paise=0,
    )
    assert stl.gst_paise == 0
    assert stl.gst_regime == "UNREGISTERED_EXEMPT_SEC9_4_NO_RCM"
    assert stl.payable_paise == 320000
    assert stl.net_upi_payable_paise == 220000
