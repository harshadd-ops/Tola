"""Weekly settlement calculation for a shop-karigar pair.

Gold is always settled in grams (carried forward on the karigar's balance) and
never netted against rupee labour charges (EC-12).
"""

from __future__ import annotations

from dataclasses import dataclass

from tola_api.ledger_core.units import (
    fine_mg,
    gst_paise,
    require_int,
    require_non_neg_int,
    signed_fine_mg,
)


@dataclass(frozen=True)
class SettlementSummary:
    karigar_id: str
    period_start: str
    period_end: str
    orders_closed: list[str]
    fineness: int
    opening_gold_with_karigar_mg: int
    issued_mg: int
    returned_net_gold_mg: int
    scrap_mg: int
    dust_credit_mg: int
    allowed_wastage_mg: int
    approved_adjustment_mg: int
    carried_shortfall_mg: int
    carried_shortfall_fine_mg: int
    open_orders_mg: int
    closing_gold_with_karigar_mg: int
    closing_fine_mg: int
    labour_inr: int
    labour_paise: int
    gst_rate_bp: int
    gst_paise: int
    karigar_gst_registered: bool
    payable_paise: int
    kharchi_deduction_paise: int = 0
    tds_paise: int = 0
    net_upi_payable_paise: int = 0
    gst_regime: str = "CGST_SAC_9988_5PCT"
    msme_udyam_registered: bool = False

    def to_expected_dict(self) -> dict[str, object]:
        return {
            "karigar_id": self.karigar_id,
            "orders_closed": list(self.orders_closed),
            "opening_gold_with_karigar_mg": self.opening_gold_with_karigar_mg,
            "issued_mg": self.issued_mg,
            "returned_net_gold_mg": self.returned_net_gold_mg,
            "scrap_mg": self.scrap_mg,
            "dust_credit_mg": self.dust_credit_mg,
            "allowed_wastage_mg": self.allowed_wastage_mg,
            "approved_adjustment_mg": self.approved_adjustment_mg,
            "carried_shortfall_mg": self.carried_shortfall_mg,
            "carried_shortfall_fine_mg": self.carried_shortfall_fine_mg,
            "open_orders_mg": self.open_orders_mg,
            "closing_gold_with_karigar_mg": self.closing_gold_with_karigar_mg,
            "closing_fine_mg": self.closing_fine_mg,
            "labour_inr": self.labour_inr,
            "labour_paise": self.labour_paise,
            "gst_rate_bp": self.gst_rate_bp,
            "gst_paise": self.gst_paise,
            "karigar_gst_registered": self.karigar_gst_registered,
            "gst_regime": self.gst_regime,
            "kharchi_deduction_paise": self.kharchi_deduction_paise,
            "tds_paise": self.tds_paise,
            "payable_paise": self.payable_paise,
            "net_upi_payable_paise": self.net_upi_payable_paise,
            "msme_udyam_registered": self.msme_udyam_registered,
            "gold_settled_in": "grams (carried forward), never netted against rupees (EC-12)",
        }


def compute_settlement(
    karigar_id: str,
    period_start: str,
    period_end: str,
    orders_closed: list[str],
    opening_gold_with_karigar_mg: int,
    issued_mg: int,
    returned_net_gold_mg: int,
    scrap_mg: int,
    dust_credit_mg: int,
    allowed_wastage_mg: int,
    approved_adjustment_mg: int,
    labour_paise: int,
    fineness: int = 916,
    gst_rate_bp: int = 500,
    karigar_gst_registered: bool = True,
    *,
    kharchi_deduction_paise: int = 0,
    tds_paise: int = 0,
    msme_udyam_registered: bool = False,
    carried_shortfall_fine_override_mg: int | None = None,
    closing_fine_override_mg: int | None = None,
) -> SettlementSummary:
    """Compute period gold balance and rupee labour + GST/kharchi/TDS payable.

    When orders in the period have different purities, the caller sums fine gold per order and
    passes it through the `*_override_mg` arguments, because one pooled `fineness` would be wrong.
    """
    require_non_neg_int(opening_gold_with_karigar_mg, "opening_gold_with_karigar_mg")
    require_non_neg_int(issued_mg, "issued_mg")
    require_non_neg_int(returned_net_gold_mg, "returned_net_gold_mg")
    require_non_neg_int(scrap_mg, "scrap_mg")
    require_non_neg_int(dust_credit_mg, "dust_credit_mg")
    require_non_neg_int(allowed_wastage_mg, "allowed_wastage_mg")
    require_non_neg_int(approved_adjustment_mg, "approved_adjustment_mg")
    require_non_neg_int(labour_paise, "labour_paise")
    require_int(fineness, "fineness")
    require_non_neg_int(gst_rate_bp, "gst_rate_bp")
    require_non_neg_int(kharchi_deduction_paise, "kharchi_deduction_paise")
    require_non_neg_int(tds_paise, "tds_paise")

    carried_shortfall_mg = (
        issued_mg
        - returned_net_gold_mg
        - scrap_mg
        - dust_credit_mg
        - allowed_wastage_mg
        - approved_adjustment_mg
    )
    carried_shortfall_fine_mg = (
        carried_shortfall_fine_override_mg
        if carried_shortfall_fine_override_mg is not None
        else signed_fine_mg(carried_shortfall_mg, fineness)
    )
    open_orders_mg = opening_gold_with_karigar_mg
    closing_gold_with_karigar_mg = open_orders_mg + carried_shortfall_mg
    closing_fine_mg = signed_fine_mg(closing_gold_with_karigar_mg, fineness)

    computed_gst = gst_paise(labour_paise, gst_rate_bp) if karigar_gst_registered else 0
    payable_paise = labour_paise + computed_gst
    net_upi_payable_paise = max(0, payable_paise - kharchi_deduction_paise - tds_paise)
    labour_inr = labour_paise // 100
    gst_regime = "CGST_SAC_9988_5PCT" if karigar_gst_registered else "UNREGISTERED_EXEMPT_SEC9_4_NO_RCM"

    return SettlementSummary(
        karigar_id=karigar_id,
        period_start=period_start,
        period_end=period_end,
        orders_closed=list(orders_closed),
        fineness=fineness,
        opening_gold_with_karigar_mg=opening_gold_with_karigar_mg,
        issued_mg=issued_mg,
        returned_net_gold_mg=returned_net_gold_mg,
        scrap_mg=scrap_mg,
        dust_credit_mg=dust_credit_mg,
        allowed_wastage_mg=allowed_wastage_mg,
        approved_adjustment_mg=approved_adjustment_mg,
        carried_shortfall_mg=carried_shortfall_mg,
        carried_shortfall_fine_mg=carried_shortfall_fine_mg,
        open_orders_mg=open_orders_mg,
        closing_gold_with_karigar_mg=closing_gold_with_karigar_mg,
        closing_fine_mg=closing_fine_override_mg
        if closing_fine_override_mg is not None
        else (
            fine_mg(closing_gold_with_karigar_mg, fineness)
            if closing_gold_with_karigar_mg >= 0
            else closing_fine_mg
        ),
        labour_inr=labour_inr,
        labour_paise=labour_paise,
        gst_rate_bp=gst_rate_bp if karigar_gst_registered else 0,
        gst_paise=computed_gst,
        karigar_gst_registered=karigar_gst_registered,
        payable_paise=payable_paise,
        kharchi_deduction_paise=kharchi_deduction_paise,
        tds_paise=tds_paise,
        net_upi_payable_paise=net_upi_payable_paise,
        gst_regime=gst_regime,
        msme_udyam_registered=msme_udyam_registered,
    )
