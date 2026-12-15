"""Weekly settlement, dual approval, UPI payment intent, and dynamic GST Rule 55 / Sec 9(4) PDF endpoints."""

from __future__ import annotations

import json
import uuid
from typing import Any
from urllib.parse import quote

from fastapi import APIRouter, Body, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.ai.fallback import with_fallback
from tola_api.ai.lyzr_client import is_lyzr_bridge_enabled, run_lyzr_agent
from tola_api.ai.templates import template_settlement_narrative
from tola_api.ai.workflows import guarded_rewrite
from tola_api.db import get_db
from tola_api.ledger_core.settle import compute_settlement
from tola_api.ledger_core.units import bp_of, fine_mg, purity_label, signed_fine_mg, tds_194c_paise
from tola_api.models import (
    Dispute,
    KarigarProfile,
    KharchiAdvance,
    Order,
    PaymentIntent,
    Person,
    Settlement,
    Shop,
)
from tola_api.pdf.gst_draft import render_gst_draft_pdf
from tola_api.schemas import SettlementApproveRequest, SettlementCreateRequest
from tola_api.seed.loader import (
    append_chained_event,
    apply_step_s09,
    approve_settlement_party,
    create_settlement_draft,
)

router = APIRouter(prefix="/v1/settlements", tags=["settlements"])


def _serialize_settlement(db: Session, stl: Settlement, source: str = "cached") -> dict[str, object]:
    summary = json.loads(stl.summary_json)
    pi = db.scalar(select(PaymentIntent).where(PaymentIntent.settlement_id == stl.id).limit(1))
    return {
        "id": stl.id,
        "shop_id": stl.shop_id,
        "karigar_id": stl.karigar_id,
        "period_start": stl.period_start,
        "period_end": stl.period_end,
        "summary": summary,
        "narrative": stl.narrative,
        "jeweller_approved": stl.jeweller_approved,
        "karigar_approved": stl.karigar_approved,
        "sealed": bool(stl.jeweller_approved and stl.karigar_approved),
        "event_id": stl.event_id,
        "status": stl.status,
        "source": source,
        "payment_intent": (
            {
                "id": pi.id,
                "amount_paise": pi.amount_paise,
                "upi_uri": pi.upi_uri,
                "uri": pi.upi_uri,
                "status": pi.status,
            }
            if pi
            else None
        ),
    }


@router.post("", status_code=201)
def create_settlement(
    body: SettlementCreateRequest | None = Body(default=None),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    karigar_id = (body.karigar_id if body else None) or "p-rafiq"
    shop_id = (body.shop_id if body else None) or "shop-shetty"

    # Story S08 fast-path for Rafiq's Week 42 canonical settlement
    if karigar_id == "p-rafiq" and not db.get(Settlement, "SET-2026-W42-RAFIQ"):
        stl = create_settlement_draft(db)

        def _live() -> dict[str, Any]:
            if is_lyzr_bridge_enabled():
                return run_lyzr_agent(
                    "settle",
                    {"summary": json.loads(stl.summary_json)},
                    session_id="demo-S08",
                )
            # Gemini only re-words the ledger-core note; any new number or blame is rejected.
            text, reason = guarded_rewrite(
                template_settlement_narrative()["narrative_en"], audience="the jeweller"
            )
            if not text:
                raise RuntimeError(reason)
            return {"narrative_en": text}

        ai_res = with_fallback(
            cache_key="s08_settlement_narrative",
            live_fn=_live,
            template_fn=template_settlement_narrative,
            timeout_ms=6000,
        )
        stl.narrative = str(ai_res.value.get("narrative_en") or stl.narrative)
        db.commit()
        return _serialize_settlement(db, stl, source=ai_res.source)

    profile = db.get(KarigarProfile, karigar_id)
    karigar = db.get(Person, karigar_id)
    if not karigar:
        raise HTTPException(status_code=404, detail=f"Karigar '{karigar_id}' not found")

    orders = db.scalars(
        select(Order).where(
            Order.karigar_id == karigar_id,
            Order.shop_id == shop_id,
            Order.is_history.is_(False),
        )
    ).all()
    closed_orders = [o for o in orders if o.status in ("RETURNED", "RECONCILED", "FLAGGED")]
    open_orders = [o for o in orders if o.status in ("ISSUED", "IN_PROGRESS")]

    issued_mg = sum(o.target_gross_mg for o in closed_orders)
    returned_net = sum((o.return_net_gold_mg or 0) for o in closed_orders)
    scrap_mg = sum((o.return_scrap_mg or 0) for o in closed_orders)
    dust_mg = sum((o.return_dust_mg or 0) for o in closed_orders)
    allowed_mg = sum(bp_of(o.target_gross_mg, o.norm_bp) for o in closed_orders)
    disputes = db.scalars(
        select(Dispute).where(Dispute.karigar_id == karigar_id, Dispute.status == "RESOLVED")
    ).all()
    adj_mg = sum((d.Allowance_mg or 0) for d in disputes if d.order_id in {o.id for o in closed_orders})
    labour_paise = sum(o.labour_paise for o in closed_orders)
    opening_mg = sum(o.target_gross_mg for o in open_orders)

    kharchi_rows = db.scalars(
        select(KharchiAdvance).where(
            KharchiAdvance.karigar_id == karigar_id,
            KharchiAdvance.shop_id == shop_id,
            KharchiAdvance.settled_in_id.is_(None),
        )
    ).all()
    kharchi_paise = sum(k.amount_paise for k in kharchi_rows)

    gst_reg = bool(profile.gst_registered) if profile else False
    tds_val = tds_194c_paise(labour_paise, is_individual_huf=True)

    # Mixed purities (e.g. a 916 order and a 750 order) cannot share one pooled fineness:
    # conserve fine gold order by order instead. Single-purity periods keep the pooled maths.
    fineness_set = sorted({o.fineness for o in [*closed_orders, *open_orders]})
    mixed_purity = len(fineness_set) > 1
    carried_fine_override: int | None = None
    closing_fine_override: int | None = None
    if mixed_purity:
        adj_by_order: dict[str, int] = {}
        for d in disputes:
            adj_by_order[d.order_id] = adj_by_order.get(d.order_id, 0) + (d.Allowance_mg or 0)
        carried_fine_override = sum(
            signed_fine_mg(
                o.target_gross_mg
                - (o.return_net_gold_mg or 0)
                - (o.return_scrap_mg or 0)
                - (o.return_dust_mg or 0)
                - bp_of(o.target_gross_mg, o.norm_bp)
                - adj_by_order.get(o.id, 0),
                o.fineness,
            )
            for o in closed_orders
        )
        closing_fine_override = carried_fine_override + sum(
            signed_fine_mg(o.target_gross_mg, o.fineness) for o in open_orders
        )

    summary = compute_settlement(
        karigar_id=karigar_id,
        period_start=(body.period_start if body else "2026-10-12"),
        period_end=(body.period_end if body else "2026-10-18"),
        orders_closed=[o.code for o in closed_orders],
        opening_gold_with_karigar_mg=opening_mg,
        issued_mg=issued_mg,
        returned_net_gold_mg=returned_net,
        scrap_mg=scrap_mg,
        dust_credit_mg=dust_mg,
        allowed_wastage_mg=allowed_mg,
        approved_adjustment_mg=adj_mg,
        labour_paise=labour_paise,
        fineness=closed_orders[0].fineness if closed_orders else 916,
        karigar_gst_registered=gst_reg,
        kharchi_deduction_paise=kharchi_paise,
        tds_paise=tds_val,
        msme_udyam_registered=bool(profile and profile.msme_udyam_id),
        carried_shortfall_fine_override_mg=carried_fine_override,
        closing_fine_override_mg=closing_fine_override,
    )

    sid = f"SET-{karigar_id.upper()}-{uuid.uuid4().hex[:6].upper()}"
    narrative = (
        f"Prepared settlement for {karigar.name}: {len(closed_orders)} closed order(s), "
        f"labour INR {summary.labour_paise / 100:,.2f}"
        + (
            f", 5% GST INR {summary.gst_paise / 100:,.2f}"
            if gst_reg
            else ", unregistered artisan (0% GST, no RCM u/s 9(4))"
        )
        + (f", less kharchi INR {kharchi_paise / 100:,.2f}" if kharchi_paise else "")
        + f" -> net UPI INR {summary.net_upi_payable_paise / 100:,.2f}."
    )
    issued_fine_mg = sum(fine_mg(o.target_gross_mg, o.fineness) for o in closed_orders)
    stl = Settlement(
        id=sid,
        shop_id=shop_id,
        karigar_id=karigar_id,
        period_start=summary.period_start,
        period_end=summary.period_end,
        summary_json=json.dumps(
            {
                **summary.to_expected_dict(),
                "issued_fine_mg": issued_fine_mg,
                **({"fineness_mix": fineness_set} if mixed_purity else {}),
            }
        ),
        narrative=narrative,
        jeweller_approved=False,
        karigar_approved=False,
        status="DRAFT",
    )
    db.add(stl)
    for k in kharchi_rows:
        k.settled_in_id = sid
    db.commit()
    return _serialize_settlement(db, stl, source="ledger-core")


@router.get("/{settlement_id}")
def get_settlement(settlement_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    stl = db.get(Settlement, settlement_id)
    if not stl:
        raise HTTPException(status_code=404, detail=f"Settlement '{settlement_id}' not found")
    return _serialize_settlement(db, stl)


@router.post("/{settlement_id}/approve")
def approve_settlement(
    settlement_id: str,
    body: SettlementApproveRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    stl = db.get(Settlement, settlement_id)
    if not stl:
        raise HTTPException(status_code=404, detail=f"Settlement '{settlement_id}' not found")

    if settlement_id == "SET-2026-W42-RAFIQ":
        party = "karigar" if (body.signer_id == "p-rafiq" or body.role == "karigar") else "jeweller"
        stl = approve_settlement_party(db, party)
        db.commit()
        return _serialize_settlement(db, stl)

    is_karigar = body.role == "karigar" or body.signer_id == stl.karigar_id
    if is_karigar:
        stl.karigar_approved = True
    else:
        stl.jeweller_approved = True

    if stl.jeweller_approved and stl.karigar_approved and not stl.event_id:
        ev_id = f"STL-{uuid.uuid4().hex[:6].upper()}"
        summary = json.loads(stl.summary_json)
        orders_closed = [str(c) for c in (summary.get("orders_closed") or [])]
        append_chained_event(
            db,
            event_id=ev_id,
            karigar_id=stl.karigar_id,
            order_id=None,
            event_type="SETTLEMENT",
            timestamp="2026-10-18T11:00:00+05:30",
            actor_id=body.signer_id,
            jeweller_signer_id="p-suresh",
            payload={
                "settlement_id": stl.id,
                "orders_closed": orders_closed,
                "payable_paise": summary.get("net_upi_payable_paise") or summary.get("payable_paise", 0),
                "carried_shortfall_mg": summary.get("carried_shortfall_mg", 0),
            },
            sign_jeweller=True,
            sign_karigar=True,
        )
        stl.event_id = ev_id
        stl.status = "APPROVED"
        if orders_closed:
            settled_orders = db.scalars(
                select(Order).where(
                    Order.shop_id == stl.shop_id,
                    Order.karigar_id == stl.karigar_id,
                    Order.is_history.is_(False),
                    Order.code.in_(orders_closed),
                )
            ).all()
            for settled_order in settled_orders:
                settled_order.status = "SETTLED"
    db.commit()
    return _serialize_settlement(db, stl)


@router.post("/{settlement_id}/payment-intent", status_code=201)
def create_payment_intent(settlement_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    stl = db.get(Settlement, settlement_id)
    if not stl:
        raise HTTPException(status_code=404, detail=f"Settlement '{settlement_id}' not found")
    if not (stl.jeweller_approved and stl.karigar_approved):
        raise HTTPException(
            status_code=409,
            detail={
                "type": "https://tola.india/errors/approvals-missing",
                "title": "Both jeweller and karigar approvals are required before payment intent",
                "status": 409,
                "detail": f"Settlement {stl.id} is not yet dual-approved",
                "code": "APPROVALS_MISSING",
            },
        )
    if settlement_id == "SET-2026-W42-RAFIQ":
        pi = apply_step_s09(db)
        db.commit()
        rupees_str = f"{pi.amount_paise // 100}.{pi.amount_paise % 100:02d}"
        return {
            "id": pi.id,
            "settlement_id": pi.settlement_id,
            "amount_paise": pi.amount_paise,
            "amount_inr": rupees_str,
            "upi_uri": pi.upi_uri,
            "uri": pi.upi_uri,
            "status": pi.status,
            "upi_limit_ok": pi.amount_paise <= 10_000_000,
            "label": "Simulated, no money moves",
            "created_at": pi.created_at,
        }

    summary = json.loads(stl.summary_json)
    amount_paise = int(summary.get("net_upi_payable_paise") or summary.get("payable_paise", 0))
    if amount_paise > 10_000_000:
        raise HTTPException(
            status_code=422,
            detail=(
                "Exceeds NPCI P2P ₹1,00,000/day UPI limit; split or route via verified B2B/Jewellery MCC PSP"
            ),
        )
    profile = db.get(KarigarProfile, stl.karigar_id)
    karigar = db.get(Person, stl.karigar_id)
    vpa = profile.upi_vpa_demo if profile else f"{stl.karigar_id}@upi"
    payee = karigar.name if karigar else stl.karigar_id
    amount_str = f"{amount_paise // 100}.{amount_paise % 100:02d}"
    upi_uri = (
        f"upi://pay?pa={quote(vpa)}&pn={quote(payee)}&am={amount_str}&cu=INR"
        f"&tn={quote(f'Tola {stl.id} simulated')}"
    )
    pi_id = f"PI-{uuid.uuid4().hex[:8].upper()}"
    pi = PaymentIntent(
        id=pi_id,
        settlement_id=stl.id,
        amount_paise=amount_paise,
        upi_uri=upi_uri,
        status="simulated",
        created_at="2026-10-18T11:05:00+05:30",
    )
    stl.status = "PAID"
    db.add(pi)
    db.commit()
    return {
        "id": pi.id,
        "settlement_id": pi.settlement_id,
        "amount_paise": pi.amount_paise,
        "amount_inr": amount_str,
        "upi_uri": pi.upi_uri,
        "uri": pi.upi_uri,
        "status": pi.status,
        "upi_limit_ok": True,
        "label": "Simulated, no money moves",
        "created_at": pi.created_at,
    }


@router.get("/{settlement_id}/gst-draft")
@router.get("/{settlement_id}/gst-draft.pdf")
def get_gst_draft_pdf(settlement_id: str, db: Session = Depends(get_db)) -> Response:
    stl = db.get(Settlement, settlement_id)
    if not stl:
        raise HTTPException(status_code=404, detail=f"Settlement '{settlement_id}' not found")

    summary = json.loads(stl.summary_json)
    shop = db.get(Shop, stl.shop_id)
    karigar = db.get(Person, stl.karigar_id)
    profile = db.get(KarigarProfile, stl.karigar_id)
    jeweller = db.get(Person, "p-suresh")
    pi = db.scalar(select(PaymentIntent).where(PaymentIntent.settlement_id == stl.id).limit(1))

    orders_closed = summary.get("orders_closed") or ["#14"]
    order_code = ", ".join(str(x) for x in orders_closed)
    issued_mg = int(summary.get("issued_mg", 40000))
    returned_mg = int(summary.get("returned_net_gold_mg", 38120)) + int(summary.get("scrap_mg", 500))
    fineness = int(summary.get("fineness", 916))
    mix = summary.get("fineness_mix") or [fineness]
    purity_text = " + ".join(purity_label(int(f)) for f in mix)
    raw_issued_fine = summary.get("issued_fine_mg")
    if raw_issued_fine is None and len(mix) > 1 and orders_closed:
        closed_rows = db.scalars(
            select(Order).where(
                Order.shop_id == stl.shop_id,
                Order.karigar_id == stl.karigar_id,
                Order.is_history.is_(False),
                Order.code.in_([str(x) for x in orders_closed]),
            )
        ).all()
        if closed_rows:
            raw_issued_fine = sum(fine_mg(o.target_gross_mg, o.fineness) for o in closed_rows)
    issued_fine_val = int(raw_issued_fine) if raw_issued_fine is not None else None
    gst_reg = bool(summary.get("karigar_gst_registered", profile.gst_registered if profile else True))
    labour_paise = int(summary.get("labour_paise", 480000))
    gst_paise_val = int(summary.get("gst_paise", 24000 if gst_reg else 0))
    payable_paise = int(summary.get("payable_paise", labour_paise + gst_paise_val))
    kharchi_paise = int(summary.get("kharchi_deduction_paise", 0))
    tds_val = int(summary.get("tds_paise", 0))
    net_pay = int(summary.get("net_upi_payable_paise", max(0, payable_paise - kharchi_paise - tds_val)))

    pdf_bytes = render_gst_draft_pdf(
        settlement_id=stl.id,
        order_code=order_code,
        shop_name=f"{shop.name}, {shop.address or shop.city}" if shop else "Shetty Jewellers, Bengaluru",
        jeweller_name=jeweller.name if jeweller else "Suresh Shetty",
        karigar_name=karigar.name if karigar else stl.karigar_id,
        issued_gross_mg=issued_mg,
        returned_gross_mg=returned_mg,
        purity_text=purity_text,
        purity_fineness=fineness,
        carry_forward_mg=int(summary.get("carried_shortfall_mg", 250)),
        carry_forward_fine_mg=int(summary.get("carried_shortfall_fine_mg", 229)),
        labour_amount_paise=labour_paise,
        gst_paise=gst_paise_val,
        total_invoice_paise=payable_paise,
        payment_intent_id=pi.id if pi else "PENDING-UPI",
        shop_gstin=shop.gstin if shop else None,
        karigar_gst_registered=gst_reg,
        karigar_gstin=profile.gstin if profile else None,
        period_start=stl.period_start,
        period_end=stl.period_end,
        kharchi_deduction_paise=kharchi_paise,
        tds_paise=tds_val,
        net_upi_payable_paise=net_pay,
        issued_fine_mg=issued_fine_val,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="tola-gst-draft-{stl.id}.pdf"',
        },
    )
