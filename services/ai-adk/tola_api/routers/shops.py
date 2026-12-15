"""Shop overview, karigar roster, Legal Metrology devices, kharchi advances, DPDP consents."""

from __future__ import annotations

import hashlib
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.db import get_db
from tola_api.ledger_core.signing import derive_demo_keypair
from tola_api.ledger_core.units import fine_mg, require_non_neg_int
from tola_api.models import (
    ConsentRecord,
    KarigarProfile,
    KharchiAdvance,
    LedgerEvent,
    Order,
    Person,
    ScaleDevice,
    Settlement,
    Shop,
    WastageNorm,
)
from tola_api.schemas import (
    AddKarigarCreateRequest,
    ConsentToggleRequest,
    KharchiCreateRequest,
    ScaleDeviceCreateRequest,
)

router = APIRouter(prefix="/v1/shops", tags=["shops"])


def _karigar_open_gold(db: Session, karigar_id: str) -> tuple[int, int, int]:
    orders = db.scalars(
        select(Order).where(
            Order.karigar_id == karigar_id,
            Order.is_history.is_(False),
        )
    ).all()
    open_gross = 0
    open_fine = 0
    active_count = 0
    for o in orders:
        if o.status in ("ISSUED", "IN_PROGRESS"):
            open_gross += o.target_gross_mg
            open_fine += fine_mg(o.target_gross_mg, o.fineness)
            active_count += 1
    return open_gross, open_fine, active_count


@router.get("/{shop_id}/karigars")
def list_karigars(shop_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    shop = db.get(Shop, shop_id) or db.scalar(select(Shop).limit(1))
    if not shop:
        raise HTTPException(status_code=404, detail=f"Shop '{shop_id}' not found")

    persons = db.scalars(select(Person).where(Person.role == "karigar")).all()
    profiles = {kp.person_id: kp for kp in db.scalars(select(KarigarProfile)).all()}
    norms_all = db.scalars(select(WastageNorm)).all()

    items = []
    for p in persons:
        kp = profiles.get(p.id)
        open_gross, open_fine, active_orders = _karigar_open_gold(db, p.id)
        p_norms = {n.order_type: n.norm_bp for n in norms_all if n.karigar_id == p.id}
        items.append(
            {
                "id": p.id,
                "code": p.code,
                "name": p.name,
                "native_name": p.native_name,
                "lang": p.lang,
                "script": p.script,
                "origin": p.origin,
                "pubkey_hex": p.pubkey_hex,
                "craft": kp.craft if kp else "plain",
                "experience_years": kp.experience_years if kp else 5,
                "rate_paise_per_gram": kp.rate_paise_per_gram if kp else 12000,
                "vishwakarma_id": kp.vishwakarma_id if kp else None,
                "upi_vpa_demo": kp.upi_vpa_demo if kp else "karigar.demo@upi",
                "gstin": kp.gstin if kp else None,
                "gst_registered": bool(kp.gst_registered) if kp else False,
                "open_gold_mg": open_gross,
                "open_fine_mg": open_fine,
                "active_orders_count": active_orders,
                "norms_bp": p_norms,
            }
        )
    return {"shop_id": shop.id, "karigars": items}


@router.post("/{shop_id}/karigars", status_code=201)
def add_karigar(
    shop_id: str,
    body: AddKarigarCreateRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    shop = db.get(Shop, shop_id) or db.scalar(select(Shop).limit(1))
    if not shop:
        raise HTTPException(status_code=404, detail=f"Shop '{shop_id}' not found")

    display_name = body.name or body.display_name or "New Karigar"
    pid = body.id or f"p-{uuid.uuid4().hex[:6]}"
    kp_crypto = derive_demo_keypair(pid)
    pubkey = body.public_key or kp_crypto.pubkey_hex

    person = Person(
        id=pid,
        code="P-NEW",
        name=display_name,
        native_name=body.native_name or display_name,
        role="karigar",
        title=f"Karigar ({body.craft})",
        chip_label=f"{display_name} · Karigar ({body.lang.upper()})",
        avatar=display_name[:2].upper(),
        shop_id=shop.id,
        lang=body.lang,
        ui_lang=body.lang,
        script="Beng" if body.lang == "bn" else "Latn",
        city="Bengaluru",
        origin="Bengaluru",
        device="Android",
        literacy="voice-first",
        organization=None,
        pubkey_hex=pubkey,
    )
    profile = KarigarProfile(
        person_id=pid,
        shop_id=shop.id,
        craft=body.craft,
        experience_years=5,
        rate_paise_per_gram=body.rate_paise_per_gram,
        vishwakarma_id=body.vishwakarma_id,
        voice_lang=body.lang,
        languages_json=json.dumps(body.languages),
        other_jewellers_offline=1,
        upi_vpa_demo=f"{pid}@upi",
        phone_display="+91 98xxx xxxxx",
        gstin=None,
        gst_registered=False,
    )
    db.add(person)
    db.add(profile)
    for otype, nbp in (("plain", 250), ("studded", 350), ("antique", 400)):
        db.add(
            WastageNorm(
                id=f"norm-{pid}-{otype}",
                shop_id=shop.id,
                karigar_id=pid,
                order_type=otype,
                norm_bp=nbp,
                flag_tolerance_mg=50,
                agreed_on="2026-10-18",
            )
        )
    db.commit()
    return {
        "id": person.id,
        "name": person.name,
        "native_name": person.native_name,
        "lang": person.lang,
        "craft": profile.craft,
        "pubkey_hex": person.pubkey_hex,
    }


@router.get("/{shop_id}/overview")
def get_shop_overview(shop_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    shop = db.get(Shop, shop_id) or db.scalar(select(Shop).limit(1))
    if not shop:
        raise HTTPException(status_code=404, detail=f"Shop '{shop_id}' not found")

    orders = db.scalars(
        select(Order).where(Order.shop_id == shop.id, Order.is_history.is_(False))
    ).all()
    issued_orders = [o for o in orders if o.status != "DRAFT"]
    total_issued_mg = sum(o.target_gross_mg for o in issued_orders)
    total_issued_fine_mg = sum(fine_mg(o.target_gross_mg, o.fineness) for o in issued_orders)
    flagged_count = sum(1 for o in orders if o.status in ("FLAGGED", "DISPUTED"))
    open_count = sum(1 for o in orders if o.status in ("DRAFT", "ISSUED", "IN_PROGRESS"))

    return {
        "shop": {
            "id": shop.id,
            "name": shop.name,
            "city": shop.city,
            "address": shop.address,
            "gstin": shop.gstin,
        },
        "metrics": {
            "active_orders_count": open_count,
            "flagged_orders_count": flagged_count,
            "total_issued_mg": total_issued_mg,
            "total_issued_fine_mg": total_issued_fine_mg,
        },
    }


@router.get("/{shop_id}/devices")
def list_scale_devices(shop_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    """List registered Legal Metrology balances for the shop (E-18)."""
    devices = db.scalars(select(ScaleDevice).where(ScaleDevice.shop_id == shop_id)).all()
    return {
        "shop_id": shop_id,
        "devices": [
            {
                "id": d.id,
                "make_model": d.make_model,
                "serial_no": d.serial_no,
                "accuracy_class": d.accuracy_class,
                "resolution_mg": d.resolution_mg,
                "max_capacity_mg": d.max_capacity_mg,
                "interface": d.interface,
                "verification_cert_ref": d.verification_cert_ref,
                "verified_until": d.verified_until,
                "for_trade": d.for_trade,
            }
            for d in devices
        ],
    }


@router.post("/{shop_id}/devices", status_code=201)
def register_scale_device(
    shop_id: str,
    body: ScaleDeviceCreateRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    did = f"scale-{uuid.uuid4().hex[:6]}"
    dev = ScaleDevice(
        id=did,
        shop_id=shop_id,
        make_model=body.make_model,
        serial_no=body.serial_no,
        accuracy_class=body.accuracy_class,
        resolution_mg=body.resolution_mg,
        max_capacity_mg=body.max_capacity_mg,
        interface=body.interface,
        verification_cert_ref=body.verification_cert_ref,
        verified_until=body.verified_until,
        for_trade=body.for_trade,
    )
    db.add(dev)
    db.commit()
    return {
        "id": dev.id,
        "make_model": dev.make_model,
        "serial_no": dev.serial_no,
        "accuracy_class": dev.accuracy_class,
        "verification_cert_ref": dev.verification_cert_ref,
        "verified_until": dev.verified_until,
        "for_trade": dev.for_trade,
    }


@router.get("/{shop_id}/kharchi")
def list_kharchi(
    shop_id: str,
    karigar_id: str | None = None,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    stmt = select(KharchiAdvance).where(KharchiAdvance.shop_id == shop_id)
    if karigar_id:
        stmt = stmt.where(KharchiAdvance.karigar_id == karigar_id)
    rows = db.scalars(stmt).all()
    return {
        "advances": [
            {
                "id": k.id,
                "karigar_id": k.karigar_id,
                "amount_paise": k.amount_paise,
                "note": k.note,
                "given_on": k.given_on,
                "settled_in_id": k.settled_in_id,
            }
            for k in rows
        ],
        "unsettled_total_paise": sum(k.amount_paise for k in rows if k.settled_in_id is None),
    }


@router.post("/{shop_id}/kharchi", status_code=201)
def add_kharchi(
    shop_id: str,
    body: KharchiCreateRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    require_non_neg_int(body.amount_paise, "amount_paise")
    kid = f"KH-{uuid.uuid4().hex[:6].upper()}"
    row = KharchiAdvance(
        id=kid,
        shop_id=shop_id,
        karigar_id=body.karigar_id,
        amount_paise=body.amount_paise,
        note=body.note,
        given_on=body.given_on,
    )
    db.add(row)
    db.commit()
    return {
        "id": row.id,
        "karigar_id": row.karigar_id,
        "amount_paise": row.amount_paise,
        "note": row.note,
        "given_on": row.given_on,
    }


@router.get("/karigar/{karigar_id}/consents")
def list_consents(karigar_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    """List DPDP Act 2023 granular consent records (E-15)."""
    rows = db.scalars(select(ConsentRecord).where(ConsentRecord.person_id == karigar_id)).all()
    return {
        "person_id": karigar_id,
        "consents": [
            {
                "id": c.id,
                "purpose_code": c.purpose_code,
                "notice_version": c.notice_version,
                "lang": c.lang,
                "granted": c.granted,
                "notice_sha256": c.notice_sha256,
                "updated_at": c.updated_at,
            }
            for c in rows
        ],
    }


@router.post("/karigar/{karigar_id}/consents")
def toggle_consent(
    karigar_id: str,
    body: ConsentToggleRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    cid = f"con-{karigar_id}-{body.purpose_code.lower()}"
    rec = db.get(ConsentRecord, cid)
    notice_sha = hashlib.sha256(
        f"dpdp-v1.0:{karigar_id}:{body.purpose_code}:{body.lang}".encode()
    ).hexdigest()
    if rec:
        rec.granted = body.granted
        rec.lang = body.lang
        rec.updated_at = "2026-10-18T12:00:00+05:30"
    else:
        rec = ConsentRecord(
            id=cid,
            person_id=karigar_id,
            purpose_code=body.purpose_code,
            notice_version="dpdp-v1.0",
            lang=body.lang,
            granted=body.granted,
            notice_sha256=notice_sha,
            updated_at="2026-10-18T12:00:00+05:30",
        )
        db.add(rec)
    db.commit()
    return {
        "id": rec.id,
        "purpose_code": rec.purpose_code,
        "granted": rec.granted,
        "notice_sha256": rec.notice_sha256,
        "updated_at": rec.updated_at,
    }


@router.get("/karigar/{karigar_id}/workspace")
def get_karigar_workspace(karigar_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    """Full karigar multi-shop workspace: open balances, pending approvals, kharchi & PMV proof."""
    person = db.get(Person, karigar_id)
    if not person:
        raise HTTPException(status_code=404, detail=f"Karigar '{karigar_id}' not found")
    profile = db.get(KarigarProfile, karigar_id)
    orders = db.scalars(
        select(Order).where(Order.karigar_id == karigar_id, Order.is_history.is_(False))
    ).all()
    events = db.scalars(
        select(LedgerEvent).where(LedgerEvent.karigar_id == karigar_id).order_by(LedgerEvent.seq.desc())
    ).all()
    pending_events = [
        {
            "id": e.id,
            "event_type": e.event_type,
            "order_id": e.order_id,
            "timestamp": e.timestamp,
            "status": e.status,
            "payload": json.loads(e.payload_json),
        }
        for e in events
        if e.karigar_sig is None and e.status != "rejected"
    ]
    kharchi = db.scalars(
        select(KharchiAdvance).where(
            KharchiAdvance.karigar_id == karigar_id,
            KharchiAdvance.settled_in_id.is_(None),
        )
    ).all()
    settlements = db.scalars(select(Settlement).where(Settlement.karigar_id == karigar_id)).all()
    committed_count = sum(1 for e in events if e.status == "committed")

    shop_balances = [
        {
            "shop_id": "shop-shetty",
            "shop_name": "Shetty Jewellers (On Tola)",
            "city": "Avenue Road, Bengaluru",
            "open_gross_mg": sum(o.target_gross_mg for o in orders if o.status in ("ISSUED", "IN_PROGRESS")),
            "active_orders": [o.code for o in orders if o.status in ("ISSUED", "IN_PROGRESS")],
            "on_tola": True,
        },
        {
            "shop_id": "offline-shop-2",
            "shop_name": "Mahalaxmi Bullion & Ornaments (Self-declared)",
            "city": "Chickpet, Bengaluru",
            "open_gross_mg": 68000 if karigar_id == "p-rafiq" else 0,
            "active_orders": ["Paper slip #77"] if karigar_id == "p-rafiq" else [],
            "on_tola": False,
        },
        {
            "shop_id": "offline-shop-3",
            "shop_name": "Babu Gold Works (Self-declared)",
            "city": "Raja Market, Bengaluru",
            "open_gross_mg": 72000 if karigar_id == "p-rafiq" else 0,
            "active_orders": ["Paper slip #19"] if karigar_id == "p-rafiq" else [],
            "on_tola": False,
        },
    ]

    return {
        "karigar": {
            "id": person.id,
            "name": person.name,
            "native_name": person.native_name,
            "lang": person.lang,
            "vishwakarma_id": profile.vishwakarma_id if profile else None,
            "gst_registered": bool(profile.gst_registered) if profile else False,
            "pm_vishwakarma_digital_txns": committed_count
            + sum(1 for s in settlements if s.karigar_approved),
        },
        "shop_balances": shop_balances,
        "pending_events": pending_events,
        "unsettled_kharchi_paise": sum(k.amount_paise for k in kharchi),
        "settlements_count": len(settlements),
    }
