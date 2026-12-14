"""Multi-purity (1..1000 ppt) labels, floor rounding, mixed-purity settlements and non-GST memos."""

from __future__ import annotations

import pytest

from tola_api.ledger_core.settle import compute_settlement
from tola_api.ledger_core.units import (
    BIS_HALLMARK_GRADES,
    fine_mg,
    is_bis_hallmark_grade,
    purity_label,
    signed_fine_mg,
)
from tola_api.pdf.transit_pass import build_transit_pass_payload


def test_bis_grades_are_the_seven_is1417_grades() -> None:
    assert sorted(BIS_HALLMARK_GRADES) == [375, 585, 750, 833, 916, 958, 995]
    assert is_bis_hallmark_grade(916)
    assert is_bis_hallmark_grade(375)  # 9K, added July 2025
    assert not is_bis_hallmark_grade(999)  # bullion, not a hallmark grade
    assert not is_bis_hallmark_grade(780)  # old-gold touch


@pytest.mark.parametrize(
    ("ppt", "label"),
    [
        (999, "24K (999)"),
        (1000, "24K (1000)"),
        (995, "24KS (995)"),
        (916, "22K (916)"),
        (833, "20K (833)"),
        (750, "18K (750)"),
        (375, "9K (375)"),
        (780, "78% touch (780)"),
        (805, "80.5% touch (805)"),
        (700, "70% touch (700)"),
    ],
)
def test_purity_label(ppt: int, label: str) -> None:
    assert purity_label(ppt) == label


def test_purity_label_rejects_out_of_range() -> None:
    for bad in (0, 1001, -1):
        with pytest.raises(ValueError):
            purity_label(bad)


def test_fine_mg_floors_like_ledger_core() -> None:
    # tests/vectors/chain_v2.json and math.rs both use floor.
    assert fine_mg(38_120, 916) == 34_917
    assert fine_mg(1_000, 780) == 780
    assert fine_mg(999, 750) == 749


def test_mixed_purity_settlement_uses_per_order_fine_gold() -> None:
    # Order A: 10 g @ 916 with 0.200 g short; Order B: 10 g @ 750 with 0.200 g short.
    fine_a = signed_fine_mg(200, 916)  # 183
    fine_b = signed_fine_mg(200, 750)  # 150
    summary = compute_settlement(
        karigar_id="p-test",
        period_start="2026-12-01",
        period_end="2026-12-07",
        orders_closed=["#A", "#B"],
        opening_gold_with_karigar_mg=0,
        issued_mg=20_000,
        returned_net_gold_mg=19_600,
        scrap_mg=0,
        dust_credit_mg=0,
        allowed_wastage_mg=0,
        approved_adjustment_mg=0,
        labour_paise=100_000,
        fineness=916,
        carried_shortfall_fine_override_mg=fine_a + fine_b,
        closing_fine_override_mg=fine_a + fine_b,
    )
    assert summary.carried_shortfall_mg == 400
    assert summary.carried_shortfall_fine_mg == 333
    # Pooling 400 mg at 916 would have said 366 mg: 33 mg of pure gold overstated.
    assert signed_fine_mg(400, 916) == 366
    assert summary.closing_fine_mg == 333


def test_single_purity_settlement_unchanged_for_order_14() -> None:
    summary = compute_settlement(
        karigar_id="p-rafiq",
        period_start="2026-10-12",
        period_end="2026-10-18",
        orders_closed=["#14"],
        opening_gold_with_karigar_mg=0,
        issued_mg=40_000,
        returned_net_gold_mg=38_120,
        scrap_mg=500,
        dust_credit_mg=0,
        allowed_wastage_mg=1_000,
        approved_adjustment_mg=130,
        labour_paise=480_000,
    )
    assert summary.carried_shortfall_mg == 250
    assert summary.carried_shortfall_fine_mg == 229
    assert summary.net_upi_payable_paise == 504_000


def _pass(gstin: str | None) -> dict[str, object]:
    return build_transit_pass_payload(
        event_id="EV-T",
        challan_serial="R55-0001-TEST",
        shop_id="shop-micro",
        shop_name="Micro Jewellers",
        shop_gstin=gstin,
        shop_state_code="KA",
        karigar_id="p-rafiq",
        karigar_name="Rafiq Sheikh",
        order_code="#1",
        gross_mg=10_000,
        net_metal_mg=10_000,
        fineness_ppt=780,
    )


def test_non_gst_shop_gets_job_work_delivery_memo() -> None:
    memo = _pass(None)
    assert memo["shop_gstin"] == "UNREGISTERED"
    assert memo["document_type"] == "JOB_WORK_DELIVERY_MEMO"
    assert memo["fine_mg"] == 7_800


def test_gst_shop_pass_has_no_memo_marker() -> None:
    challan = _pass("29AABCS1429B1Z5")
    assert "document_type" not in challan
    assert challan["shop_gstin"] == "29AABCS1429B1Z5"
