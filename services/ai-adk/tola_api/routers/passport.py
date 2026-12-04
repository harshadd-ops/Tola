"""Verifiable Karigar Work Passport share, verify, and revoke endpoints (`/v1/passport`)."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import UTC, datetime, timedelta, timezone

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.config import settings
from tola_api.db import get_db
from tola_api.ledger_core.canonical import canonical_bytes
from tola_api.ledger_core.signing import derive_server_keypair, sign_event_hash
from tola_api.models import KarigarProfile, LedgerEvent, PassportShare, Person, Settlement
from tola_api.schemas import PassportShareCreateRequest
from tola_api.seed.loader import apply_step_s10, passport_summary_dict

router = APIRouter(prefix="/v1/passport", tags=["passport"])


def _pm_vishwakarma_digital_txns(db: Session, karigar_id: str) -> int:
    """Count dual-signed ledger events + settled digital payouts (PM Vishwakarma Tranche 2 proof)."""
    events_count = len(
        db.scalars(
            select(LedgerEvent).where(
                LedgerEvent.karigar_id == karigar_id,
                LedgerEvent.status == "committed",
            )
        ).all()
    )
    settlements_count = len(
        db.scalars(
            select(Settlement).where(
                Settlement.karigar_id == karigar_id,
                Settlement.karigar_approved.is_(True),
            )
        ).all()
    )
    return events_count + settlements_count


def _serialize_passport(db: Session, share: PassportShare) -> dict[str, object]:
    karigar = db.get(Person, share.karigar_id)
    profile = db.get(KarigarProfile, share.karigar_id)
    recipient = db.get(Person, share.recipient_id)
    summary = json.loads(share.summary_json)
    scope = json.loads(share.scope_json)

    server_kp = derive_server_keypair(settings.tola_server_signing_key)
    digest_bytes = canonical_bytes(summary)
    summary_hash = hashlib.sha256(digest_bytes).hexdigest()
    server_sig = sign_event_hash(server_kp.seed_hex, summary_hash)
    digital_txns = _pm_vishwakarma_digital_txns(db, share.karigar_id)

    return {
        "token": share.token,
        "url_path": f"/lender/passport/{share.token}",
        "karigar": {
            "id": karigar.id if karigar else share.karigar_id,
            "name": karigar.name if karigar else "Rafiq Sheikh",
            "native_name": karigar.native_name if karigar else "রফিক শেখ",
            "city": karigar.city if karigar else "Bengaluru",
            "origin": karigar.origin if karigar else "Domjur, Howrah → Bengaluru",
            "craft": profile.craft if profile else "plain, studded",
            "experience_years": profile.experience_years if profile else 11,
            "vishwakarma_id": profile.vishwakarma_id if profile else "PMV-WB-HWH-2024-018492",
            "pm_vishwakarma_digital_txns": digital_txns,
            "pubkey_hex": karigar.pubkey_hex if karigar else "",
        },
        "recipient": {
            "id": recipient.id if recipient else share.recipient_id,
            "name": recipient.name if recipient else "Meera Rao",
            "org": recipient.organization if recipient else "Sahyadri Co-operative Credit Society",
        },
        "scope": scope,
        "summary": summary,
        "verification": {
            "summary_hash": summary_hash,
            "server_pubkey_hex": server_kp.pubkey_hex,
            "server_sig_hex": server_sig,
            "verified": True,
        },
        "created_at": share.created_at,
        "expires_at": share.expires_at,
        "revoked": share.revoked,
        "views": share.views,
        "lender_banner": "Mocked lender view",
    }


@router.get("/karigar/{karigar_id}/shares")
def list_karigar_shares(karigar_id: str, db: Session = Depends(get_db)) -> dict[str, object]:
    shares = db.scalars(select(PassportShare).where(PassportShare.karigar_id == karigar_id)).all()
    return {
        "karigar_id": karigar_id,
        "pm_vishwakarma_digital_txns": _pm_vishwakarma_digital_txns(db, karigar_id),
        "shares": [_serialize_passport(db, s) for s in shares],
    }


@router.post("/shares", status_code=201)
def create_passport_share(
    body: PassportShareCreateRequest | None = Body(default=None),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    existing_story = db.get(PassportShare, "ps-rafiq-w42-demo0001a")
    is_default_story = body is None or (
        body.karigar_id == "p-rafiq"
        and body.expires_in_days == 7
        and body.recipient_id == "p-meera"
        and (not existing_story or existing_story.revoked)
    )
    if is_default_story:
        share = apply_step_s10(db)
        share.revoked = False
        db.commit()
        return _serialize_passport(db, share)

    assert body is not None
    karigar = db.get(Person, body.karigar_id)
    if not karigar:
        raise HTTPException(status_code=404, detail=f"Karigar '{body.karigar_id}' not found")

    scope_list = (
        body.scope
        if isinstance(body.scope, list)
        else [s.strip() for s in body.scope.split(",") if s.strip()]
    )
    summary = (
        passport_summary_dict()
        if body.karigar_id == "p-rafiq"
        else {
            "window": "2026-04-20/2026-10-18",
            "orders": 6,
            "grams_handled_mg": 142000,
            "grams_handled_fine_mg": 130072,
            "returned": 6,
            "on_time": 6,
            "on_time_bps": 10000,
            "on_time_pct_str": "100.0%",
            "allowed_wastage_mg": 3550,
            "actual_wastage_mg": 2980,
            "approved_adjustment_mg": 0,
            "net_variance_mg": -570,
            "allowance_used_bps": 8394,
            "allowance_used_pct_str": "83.9%",
            "disputes_opened": 0,
            "disputes_resolved": 0,
            "dispute_resolution_minutes": 0,
            "jewellers_on_tola": 1,
            "jewellers_total_declared": 2,
        }
    )
    now_ist = datetime.now(timezone(timedelta(hours=5, minutes=30)))
    exp_ist = now_ist + timedelta(days=max(1, min(body.expires_in_days, 30)))
    token = f"ps-{body.karigar_id.replace('p-', '')}-{uuid.uuid4().hex[:8]}"
    share = PassportShare(
        token=token,
        karigar_id=body.karigar_id,
        recipient_id=body.recipient_id,
        scope_json=json.dumps(scope_list),
        summary_json=json.dumps(summary),
        created_at=now_ist.isoformat(),
        expires_at=exp_ist.isoformat(),
        revoked=False,
        views=0,
    )
    db.add(share)
    db.commit()
    return _serialize_passport(db, share)


@router.get("/{token}")
def get_passport_by_token(token: str, db: Session = Depends(get_db)) -> dict[str, object]:
    share = db.get(PassportShare, token)
    if not share:
        raise HTTPException(status_code=404, detail=f"Passport token '{token}' not found")
    if share.revoked:
        raise HTTPException(
            status_code=410,
            detail={
                "type": "https://tola.india/errors/passport-revoked",
                "title": "Passport share token has been revoked by the karigar",
                "status": 410,
                "detail": f"Passport token {token} is revoked",
                "code": "PASSPORT_REVOKED",
            },
        )
    try:
        exp_dt = datetime.fromisoformat(share.expires_at)
        if exp_dt.tzinfo is None:
            exp_dt = exp_dt.replace(tzinfo=timezone(timedelta(hours=5, minutes=30)))
        is_canonical_story_demo = (
            share.token == "ps-rafiq-w42-demo0001a"
            and share.expires_at == "2026-10-25T11:10:00+05:30"
        )
        if not is_canonical_story_demo and exp_dt <= datetime.now(UTC):
            raise HTTPException(
                status_code=410,
                detail={
                    "type": "https://tola.india/errors/passport-expired",
                    "title": "Passport share token has expired",
                    "status": 410,
                    "detail": f"Passport token {token} expired at {share.expires_at}",
                    "code": "PASSPORT_EXPIRED",
                },
            )
    except ValueError:
        pass
    share.views = (share.views or 0) + 1
    db.commit()
    return _serialize_passport(db, share)


@router.delete("/shares/{token}")
def revoke_passport_share(token: str, db: Session = Depends(get_db)) -> dict[str, object]:
    share = db.get(PassportShare, token)
    if not share:
        raise HTTPException(status_code=404, detail=f"Passport token '{token}' not found")
    share.revoked = True
    db.commit()
    return {"token": share.token, "revoked": True}
