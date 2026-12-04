"""Append-only ledger inspection and tamper-sandbox verification (`GET /v1/ledger`)."""

from __future__ import annotations

import base64
import json
from typing import Any

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.db import get_db
from tola_api.ledger_core.chain import verify_chain
from tola_api.models import LedgerEvent, Person, ScaleDevice, Shop
from tola_api.pdf.bsa_certificate import render_bsa_sec63_pdf

router = APIRouter(prefix="/v1/ledger", tags=["ledger"])


@router.get("")
def get_ledger(
    karigar_id: str | None = Query(default="p-rafiq", alias="karigarId"),
    karigar_id_snake: str | None = Query(default=None, alias="karigar_id"),
    shop_id: str | None = Query(default="shop-shetty", alias="shopId"),
    include_history: bool = Query(default=False, alias="includeHistory"),
    sandbox: str | None = Query(default=None),
    tamper_event_id: str | None = Query(default=None),
    tamper_delta_mg: int = Query(default=100),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    target_karigar = karigar_id_snake or karigar_id or "p-rafiq"
    if shop_id and db.get(Shop, shop_id) is None:
        return {
            "shop_id": shop_id,
            "karigar_id": target_karigar,
            "events": [],
            "total_chain_events": 0,
            "chain": {
                "ok": True,
                "valid": True,
                "checked": 0,
                "length": 0,
                "head_hash": "0" * 64,
                "broken_at_id": None,
                "broken_at": None,
                "broken_at_seq": None,
                "reason": None,
                "sandbox": sandbox,
            },
        }
    rows = db.scalars(
        select(LedgerEvent).where(LedgerEvent.karigar_id == target_karigar).order_by(LedgerEvent.seq.asc())
    ).all()
    persons_map = {p.id: p.pubkey_hex for p in db.scalars(select(Person)).all()}

    tamper_id = tamper_event_id
    if sandbox and sandbox.startswith("tamper:"):
        tamper_id = sandbox.split(":", 1)[1].strip()

    chain_dicts: list[dict[str, Any]] = []
    display_events: list[dict[str, Any]] = []

    for r in rows:
        payload_obj: dict[str, Any] = json.loads(r.payload_json)
        tampered_this = False
        if tamper_id and r.id == tamper_id:
            tampered_this = True
            payload_obj = dict(payload_obj)
            if "gross_mg" in payload_obj:
                payload_obj["gross_mg"] = int(payload_obj["gross_mg"]) + tamper_delta_mg
            if "net_gold_mg" in payload_obj:
                payload_obj["net_gold_mg"] = int(payload_obj["net_gold_mg"]) + tamper_delta_mg
            elif "gold_mg" in payload_obj:
                payload_obj["gold_mg"] = int(payload_obj["gold_mg"]) + tamper_delta_mg

        chain_dicts.append(
            {
                "id": r.id,
                "seq": r.seq,
                "event_type": r.event_type,
                "timestamp": r.timestamp,
                "actor_id": r.actor_id,
                "karigar_id": r.karigar_id,
                "order_id": r.order_id,
                "payload": payload_obj,
                "prev_hash": r.prev_hash,
                "event_hash": r.event_hash,
                "jeweller_signer_id": r.jeweller_signer_id,
                "jeweller_sig": r.jeweller_sig,
                "karigar_sig": r.karigar_sig,
            }
        )

        is_hist_ev = r.id.startswith("H-")
        if include_history or not is_hist_ev:
            display_events.append(
                {
                    "id": r.id,
                    "ref": r.id,
                    "seq": r.seq,
                    "karigar_id": r.karigar_id,
                    "order_id": r.order_id,
                    "order": payload_obj.get("order"),
                    "event_type": r.event_type,
                    "type": r.event_type,
                    "timestamp": r.timestamp,
                    "actor_id": r.actor_id,
                    "jeweller_signer_id": r.jeweller_signer_id,
                    "payload": payload_obj,
                    "canonical_b64": base64.b64encode(r.payload_json.encode("utf-8")).decode("ascii"),
                    "prev_hash": r.prev_hash,
                    "event_hash": r.event_hash,
                    "hash": r.event_hash,
                    "jeweller_sig": r.jeweller_sig,
                    "karigar_sig": r.karigar_sig,
                    "server_sig": r.server_sig,
                    "status": r.status,
                    "sealed": bool(r.jeweller_sig and r.karigar_sig),
                    "tampered_in_sandbox": tampered_this,
                }
            )

    check = verify_chain(chain_dicts, pubkeys_by_person=persons_map)
    head_hash = chain_dicts[-1]["event_hash"] if chain_dicts else "0" * 64

    return {
        "shop_id": shop_id,
        "karigar_id": target_karigar,
        "events": display_events,
        "total_chain_events": len(rows),
        "chain": {
            "ok": check.valid,
            "valid": check.valid,
            "checked": check.checked,
            "length": check.checked,
            "head_hash": head_hash,
            "broken_at_id": check.broken_at,
            "broken_at": check.broken_at,
            "broken_at_seq": check.broken_seq,
            "reason": check.reason,
            "sandbox": sandbox,
        },
    }


@router.get("/bsa-certificate")
def get_bsa_certificate_pdf(
    karigar_id: str | None = Query(default="p-rafiq", alias="karigarId"),
    shop_id: str = Query(default="shop-shetty", alias="shopId"),
    db: Session = Depends(get_db),
) -> Response:
    """Download a Bharatiya Sakshya Adhiniyam 2023 s.63 Schedule Integrity Certificate PDF."""
    target_karigar = karigar_id or "p-rafiq"
    shop = db.get(Shop, shop_id)
    karigar = db.get(Person, target_karigar)
    jeweller = db.get(Person, "p-suresh")
    rows = db.scalars(
        select(LedgerEvent).where(LedgerEvent.karigar_id == target_karigar).order_by(LedgerEvent.seq.asc())
    ).all()
    persons_map = {p.id: p.pubkey_hex for p in db.scalars(select(Person)).all()}
    chain_dicts = [
        {
            "id": r.id,
            "seq": r.seq,
            "event_type": r.event_type,
            "timestamp": r.timestamp,
            "actor_id": r.actor_id,
            "karigar_id": r.karigar_id,
            "order_id": r.order_id,
            "payload": json.loads(r.payload_json),
            "prev_hash": r.prev_hash,
            "event_hash": r.event_hash,
            "jeweller_signer_id": r.jeweller_signer_id,
            "jeweller_sig": r.jeweller_sig,
            "karigar_sig": r.karigar_sig,
        }
        for r in rows
    ]
    check = verify_chain(chain_dicts, pubkeys_by_person=persons_map)
    head_hash = chain_dicts[-1]["event_hash"] if chain_dicts else "0" * 64
    devices = [
        {
            "id": d.id,
            "make_model": d.make_model,
            "accuracy_class": d.accuracy_class,
            "verification_cert_ref": d.verification_cert_ref,
            "verified_until": d.verified_until,
        }
        for d in db.scalars(select(ScaleDevice).where(ScaleDevice.shop_id == shop_id)).all()
    ]
    pdf_bytes = render_bsa_sec63_pdf(
        shop_name=shop.name if shop else "Shetty Jewellers",
        custodian_name=jeweller.name if jeweller else "Suresh Shetty",
        karigar_name=karigar.name if karigar else target_karigar,
        karigar_id=target_karigar,
        karigar_pubkey_hex=karigar.pubkey_hex if karigar else "",
        jeweller_pubkey_hex=jeweller.pubkey_hex if jeweller else "",
        events_checked=check.checked,
        chain_valid=check.valid,
        head_hash=head_hash,
        scale_devices=devices,
        recent_events=chain_dicts,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="tola-bsa-sec63-{target_karigar}.pdf"',
        },
    )
