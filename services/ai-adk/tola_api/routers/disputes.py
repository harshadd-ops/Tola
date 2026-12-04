"""Structured dispute workflow endpoints (`/v1/disputes`)."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.db import get_db
from tola_api.ledger_core.units import fine_mg
from tola_api.models import Dispute, LedgerEvent, Order
from tola_api.schemas import DisputeMessageCreate, DisputeOpenCreate, DisputeResolveCreate
from tola_api.seed.loader import append_chained_event, apply_step_s06, apply_step_s07
from tola_api.seed.story import order_id_from_code

router = APIRouter(prefix="/v1/disputes", tags=["disputes"])


def _serialize_dispute(db: Session, d: Dispute) -> dict[str, object]:
    msgs = json.loads(d.messages_json)
    order = db.get(Order, d.order_id)
    fineness = order.fineness if order else 916
    order_code = order.code if order else ("#14" if d.order_id == "order-14" else d.order_id)
    allowance_mg = d.Allowance_mg
    resolved_var_mg = d.resolved_variance_mg
    return {
        "id": d.id,
        "order_id": d.order_id,
        "order": order_code,
        "karigar_id": d.karigar_id,
        "status": d.status,
        "disputed_variance_mg": d.disputed_variance_mg,
        "disputed_variance_fine_mg": fine_mg(abs(d.disputed_variance_mg), fineness),
        "reason_code": d.reason_code,
        "allowance_mg": allowance_mg,
        "allowance_fine_mg": fine_mg(allowance_mg, fineness) if allowance_mg is not None else None,
        "resolved_variance_mg": resolved_var_mg,
        "resolved_variance_fine_mg": (
            fine_mg(abs(resolved_var_mg), fineness) if resolved_var_mg is not None else None
        ),
        "open_event_id": d.open_event_id,
        "adjustment_event_id": d.adjustment_event_id,
        "resolve_event_id": d.resolve_event_id,
        "opened_at": d.opened_at,
        "resolved_at": d.resolved_at,
        "messages": msgs,
    }


@router.get("")
def list_disputes(db: Session = Depends(get_db)) -> dict[str, object]:
    rows = db.scalars(select(Dispute)).all()
    return {"disputes": [_serialize_dispute(db, d) for d in rows]}


@router.get("/{dispute_id}")
def get_dispute(dispute_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    d = db.get(Dispute, dispute_id)
    if not d:
        raise HTTPException(status_code=404, detail=f"Dispute '{dispute_id}' not found")
    return _serialize_dispute(db, d)


@router.post("", status_code=201)
def open_dispute(
    body: DisputeOpenCreate | None = Body(default=None),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    target_order_ref = (body.order_id if body else None) or "order-14"
    oid = order_id_from_code(target_order_ref)
    if (
        oid == "order-14"
        and not db.get(Dispute, "D-14")
        and (body is None or body.disputed_variance_mg == 380)
    ):
        dispute = apply_step_s06(db)
        db.commit()
        return _serialize_dispute(db, dispute)

    order = db.get(Order, oid) or db.scalar(select(Order).where(Order.code == target_order_ref))
    if not order:
        raise HTTPException(status_code=404, detail=f"Order '{target_order_ref}' not found")

    karigar_id = (body.karigar_id if body else None) or order.karigar_id
    variance_mg = body.disputed_variance_mg if body else 380
    reason_code = body.reason_code if body else "REWORK"
    did = f"D-{uuid.uuid4().hex[:6].upper()}"
    open_ev_id = f"EV-{uuid.uuid4().hex[:6].upper()}"
    ts = "2026-10-17T18:20:00+05:30"

    append_chained_event(
        db,
        event_id=open_ev_id,
        karigar_id=karigar_id,
        order_id=order.id,
        event_type="DISPUTE_OPEN",
        timestamp=ts,
        actor_id=karigar_id,
        jeweller_signer_id="p-suresh",
        payload={
            "order": order.code,
            "dispute_id": did,
            "disputed_variance_mg": variance_mg,
            "reason_code": reason_code,
        },
        sign_jeweller=True,
        sign_karigar=True,
    )
    msgs = []
    if body and (body.text or body.transcript):
        msgs.append(
            {
                "id": f"msg-{uuid.uuid4().hex[:6]}",
                "dispute_id": did,
                "author_id": karigar_id,
                "kind": "voice" if body.transcript else "text",
                "text": body.text or body.transcript,
                "transcript": body.transcript,
                "created_at": ts,
            }
        )
    dispute = Dispute(
        id=did,
        order_id=order.id,
        karigar_id=karigar_id,
        status="OPEN",
        disputed_variance_mg=variance_mg,
        reason_code=reason_code,
        open_event_id=open_ev_id,
        opened_at=ts,
        messages_json=json.dumps(msgs, ensure_ascii=False),
    )
    order.status = "DISPUTED"
    db.add(dispute)
    db.commit()
    return _serialize_dispute(db, dispute)


@router.post("/{dispute_id}/messages", status_code=201)
def add_dispute_message(
    dispute_id: str,
    body: DisputeMessageCreate,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    d = db.get(Dispute, dispute_id)
    if not d and dispute_id == "D-14":
        d = apply_step_s06(db)
    if not d:
        raise HTTPException(status_code=404, detail=f"Dispute '{dispute_id}' not found")

    msgs = json.loads(d.messages_json)
    msgs.append(
        {
            "id": f"msg-{uuid.uuid4().hex[:6]}",
            "dispute_id": d.id,
            "author_id": body.author_id,
            "kind": body.kind,
            "text": body.text,
            "transcript": body.transcript,
            "voice_note_id": body.voice_note_id,
            "created_at": "2026-10-17T18:45:00+05:30",
        }
    )
    d.messages_json = json.dumps(msgs, ensure_ascii=False)
    db.commit()
    return _serialize_dispute(db, d)


@router.post("/{dispute_id}/resolve")
def resolve_dispute(
    dispute_id: str,
    body: DisputeResolveCreate | None = Body(default=None),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    d = db.get(Dispute, dispute_id)
    if not d and dispute_id == "D-14":
        d = apply_step_s06(db)
    if not d:
        raise HTTPException(status_code=404, detail=f"Dispute '{dispute_id}' not found")

    allowance = (
        body.rework_allowance_mg
        if (body and body.rework_allowance_mg is not None)
        else (body.allowance_mg if body else 130)
    )
    if d.id == "D-14" and allowance == 130 and not db.get(LedgerEvent, "R9"):
        d = apply_step_s07(db)
        db.commit()
        return _serialize_dispute(db, d)

    order = db.get(Order, d.order_id)
    order_code = order.code if order else d.order_id
    fineness = order.fineness if order else 916
    allowance = max(0, min(allowance, max(0, d.disputed_variance_mg)))
    resolved_var = (
        body.resolved_variance_mg
        if (body and body.resolved_variance_mg is not None)
        else max(0, d.disputed_variance_mg - allowance)
    )
    ts = "2026-10-17T19:05:00+05:30"
    adj_id = f"ADJ-{uuid.uuid4().hex[:6].upper()}"
    res_id = f"RES-{uuid.uuid4().hex[:6].upper()}"

    append_chained_event(
        db,
        event_id=adj_id,
        karigar_id=d.karigar_id,
        order_id=d.order_id,
        event_type="ADJUSTMENT",
        timestamp=ts,
        actor_id=body.actor_id if body else "p-suresh",
        jeweller_signer_id=body.actor_id if body else "p-suresh",
        payload={
            "order": order_code,
            "dispute_id": d.id,
            "allowance_mg": allowance,
            "allowance_fine_mg": fine_mg(allowance, fineness),
            "reason_code": body.reason_code if body else "REWORK_ALLOWANCE",
        },
        sign_jeweller=True,
        sign_karigar=bool(body.auto_sign_both if body else True),
    )
    append_chained_event(
        db,
        event_id=res_id,
        karigar_id=d.karigar_id,
        order_id=d.order_id,
        event_type="DISPUTE_RESOLVE",
        timestamp=ts,
        actor_id=body.actor_id if body else "p-suresh",
        jeweller_signer_id=body.actor_id if body else "p-suresh",
        payload={
            "order": order_code,
            "dispute_id": d.id,
            "resolved_variance_mg": resolved_var,
            "note": (body.note if body else None) or f"Agreed {allowance} mg allowance",
        },
        sign_jeweller=True,
        sign_karigar=bool(body.auto_sign_both if body else True),
    )

    d.Allowance_mg = allowance
    d.resolved_variance_mg = resolved_var
    d.adjustment_event_id = adj_id
    d.resolve_event_id = res_id
    d.resolved_at = ts
    d.status = "RESOLVED"
    if order:
        order.status = "RECONCILED"
    db.commit()
    return _serialize_dispute(db, d)
