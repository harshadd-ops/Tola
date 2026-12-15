"""Google ADK 5-agent orchestration, cost telemetry & QR Rule 55 Safe-Transit Pass endpoints."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.ai import live
from tola_api.ai.adk_agents import (
    compute_monthly_ai_cost_telemetry,
    issue_event_transit_pass,
    run_compliance_scan,
    run_dispute_mediation,
    run_intake_extraction,
    run_karigar_munim,
    run_onboarding_parse,
    run_shop_watchdog,
)
from tola_api.ai.workflows import run_guardrail_proof, run_weekly_reconcile
from tola_api.config import settings
from tola_api.db import get_db
from tola_api.intake.parchi_photo import ParchiPhotoError, load_parchi_photo, store_parchi_photo
from tola_api.ledger_core.signing import derive_server_keypair
from tola_api.models import AiTrace, LedgerEvent, Order, Person, Shop
from tola_api.pdf.transit_pass import build_transit_pass_payload, render_transit_pass_pdf
from tola_api.schemas import ArrivalCheckRequest, TransitPassCreateRequest

router = APIRouter(tags=["agents"])

# In-memory index of issued transit passes keyed by qr_verify_token for instant verification
_TRANSIT_PASS_CACHE: dict[str, dict[str, object]] = {}


class IntakeExtractRequest(BaseModel):
    transcript: str = Field(..., min_length=1)
    reading_ids: list[str] = Field(default_factory=list)
    lang: str = "bn"


class DisputeMediateRequest(BaseModel):
    order_id: str = "order-14"
    karigar_id: str = "p-rafiq"
    claim_text: str = "Solder joint cracked during sizing, required rework"


class TraceConfirmRequest(BaseModel):
    decision: str = "approved"


class KarigarMunimRequest(BaseModel):
    karigar_id: str = "p-rafiq"
    question: str = "How much gold do I hold across shops and what advances are pending?"
    lang: str = "bn"


class ShopWatchdogRequest(BaseModel):
    shop_id: str = "shop-shetty"
    question: str = "Where is my gold stuck right now?"
    lang: str = "en"


class OnboardingParseRequest(BaseModel):
    raw_text: str = ""
    image_b64: str | None = None
    image_mime: str = "image/jpeg"
    filename: str = ""


@router.post("/v1/agents/intake-extract")
@router.post("/v1/agents/intake")
def intake_extract(body: IntakeExtractRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    return run_intake_extraction(
        db,
        transcript=body.transcript,
        reading_ids=body.reading_ids,
        lang=body.lang,
    )


@router.post("/v1/agents/dispute-mediate")
@router.post("/v1/agents/reconcile-forensic")
def mediate_dispute(body: DisputeMediateRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    res = run_dispute_mediation(
        db,
        order_id=body.order_id,
        karigar_id=body.karigar_id,
        claim_text=body.claim_text,
    )
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@router.post("/v1/agents/dispute-mediate/{trace_id}/confirm")
def confirm_mediation(
    trace_id: str,
    body: TraceConfirmRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    tr = db.get(AiTrace, trace_id)
    if not tr:
        raise HTTPException(status_code=404, detail=f"AiTrace '{trace_id}' not found")
    tr.human_decision = body.decision
    db.commit()
    return {"trace_id": tr.id, "human_decision": tr.human_decision}


@router.post("/v1/agents/karigar-munim")
def ask_karigar_munim(body: KarigarMunimRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    return run_karigar_munim(db, karigar_id=body.karigar_id, question=body.question, lang=body.lang)


@router.post("/v1/agents/shop-watchdog")
def shop_watchdog(body: ShopWatchdogRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    return run_shop_watchdog(db, shop_id=body.shop_id, question=body.question, lang=body.lang)


@router.post("/v1/agents/onboarding-parse")
def onboarding_parse(body: OnboardingParseRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    if not body.raw_text.strip() and not body.image_b64:
        raise HTTPException(status_code=400, detail="Provide raw_text (CSV/parchi lines) or image_b64")
    photo: dict[str, object] | None = None
    if body.image_b64:
        # Keep the original parchi as proof before any OCR runs; the hash travels with the draft.
        try:
            photo = store_parchi_photo(body.image_b64).to_dict()
        except ParchiPhotoError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
    result = run_onboarding_parse(
        db,
        raw_text=body.raw_text,
        image_b64=body.image_b64,
        image_mime=body.image_mime,
        filename=body.filename,
    )
    if photo is not None:
        result["parchi_photo"] = photo
        for row in result.get("rows", []):
            if isinstance(row, dict):
                row["photo_sha256"] = photo["photo_sha256"]
    return result


@router.get("/v1/agents/parchi-photo/{sha256}")
def get_parchi_photo(sha256: str) -> Response:
    data = load_parchi_photo(sha256)
    if data is None:
        raise HTTPException(status_code=404, detail="Parchi photo not found")
    return Response(
        content=data,
        media_type="image/webp",
        headers={"Cache-Control": "private, max-age=31536000, immutable", "X-Photo-SHA256": sha256},
    )


class WeeklyReconcileRequest(BaseModel):
    shop_id: str = "shop-shetty"


class GuardrailProofRequest(BaseModel):
    candidate_text: str | None = None


@router.get("/v1/agents/status")
def agents_status() -> dict[str, object]:
    """Which engine is answering right now: google-adk + Gemini, or the deterministic standby."""
    return live.status()


@router.post("/v1/agents/weekly-reconcile")
def weekly_reconcile(body: WeeklyReconcileRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    return run_weekly_reconcile(db, shop_id=body.shop_id)


@router.post("/v1/agents/guardrail-proof")
def guardrail_proof(body: GuardrailProofRequest | None = None) -> dict[str, object]:
    return run_guardrail_proof(body.candidate_text if body else None)


@router.get("/v1/agents/compliance-scan")
def compliance_scan(shop_id: str = "shop-shetty", db: Session = Depends(get_db)) -> dict[str, object]:
    return run_compliance_scan(db, shop_id=shop_id)


@router.get("/v1/agents/cost-telemetry")
@router.get("/v1/ai/cost-telemetry")
def ai_cost_telemetry(db: Session = Depends(get_db)) -> dict[str, object]:
    return compute_monthly_ai_cost_telemetry(db)


@router.get("/v1/agents/traces")
def list_traces(db: Session = Depends(get_db)) -> dict[str, object]:
    rows = db.scalars(select(AiTrace).order_by(AiTrace.created_at.desc())).all()
    return {
        "traces": [
            {
                "id": t.id,
                "agent_name": t.agent_name,
                "model": t.model,
                "prompt_version": t.prompt_version,
                "latency_ms": t.latency_ms,
                "human_decision": t.human_decision,
                "tool_calls": json.loads(t.tool_calls_json),
                "output": json.loads(t.output_json),
            }
            for t in rows
        ]
    }


@router.post("/v1/events/{event_id}/transit-pass", status_code=201)
def create_transit_pass(
    event_id: str,
    body: TransitPassCreateRequest | None = None,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    # Support passing "latest" or an exact event_id
    if event_id == "latest":
        latest_issue = db.scalar(
            select(LedgerEvent).where(LedgerEvent.event_type == "ISSUE").order_by(LedgerEvent.seq.desc())
        )
        if not latest_issue:
            raise HTTPException(status_code=404, detail="No ISSUE event found")
        event_id = latest_issue.id
    res = issue_event_transit_pass(
        db,
        event_id,
        state_code=body.state_code if body else None,
        movement_direction=body.movement_direction if body else None,
        seal_serial=body.seal_serial if body else None,
        carrier_name=body.carrier_name if body else None,
    )
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    _TRANSIT_PASS_CACHE[str(res["qr_verify_token"])] = res
    return res


@router.post("/v1/transit-passes/{token}/arrival-check")
def check_transit_arrival(
    token: str,
    body: ArrivalCheckRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Verify sealed-pouch arrival re-weigh against dispatch gross weight (<= 20 mg tolerance)."""
    pass_data = dict(get_transit_pass(token, db))
    arrival_mg = body.arrival_gross_mg
    seal_intact = body.seal_intact
    provided_seal = (body.seal_serial or pass_data.get("seal_serial") or "").strip().upper()
    expected_seal = str(pass_data.get("seal_serial") or "").strip().upper()
    seal_matched = (not expected_seal) or (not provided_seal) or (provided_seal == expected_seal)

    dispatch_mg = int(pass_data["gross_mg"])
    delta_mg = arrival_mg - dispatch_mg
    tampered = (not seal_intact) or (not seal_matched) or (abs(delta_mg) > 20)

    msg = (
        f"Transit variance detected ({delta_mg:+d} mg, seal intact={seal_intact}). "
        "Custody frozen for dual inspection."
        if tampered
        else f"Pouch cleared on arrival ({delta_mg:+d} mg within ±20 mg tolerance). Runner cleared."
    )
    result = {
        "status": "TAMPER_ALERT" if tampered else "CLEARED",
        "dispatch_gross_mg": dispatch_mg,
        "arrival_gross_mg": arrival_mg,
        "delta_mg": delta_mg,
        "tolerance_mg": 20,
        "seal_intact": seal_intact,
        "seal_matched": seal_matched,
        "expected_seal_serial": expected_seal,
        "message": msg,
    }
    pass_data["arrival_check"] = result
    _TRANSIT_PASS_CACHE[token] = pass_data
    return result


@router.get("/v1/transit-passes/{token}")
def get_transit_pass(token: str, db: Session = Depends(get_db)) -> dict[str, object]:
    if token == "TP-SHETTY-ORD14-DEMO":
        latest_ord14_issue = db.scalar(
            select(LedgerEvent)
            .where(LedgerEvent.order_id == "order-14", LedgerEvent.event_type == "ISSUE")
            .order_by(LedgerEvent.seq.desc())
            .limit(1)
        )
        if latest_ord14_issue:
            return issue_event_transit_pass(db, latest_ord14_issue.id)
        order14 = db.get(Order, "order-14")
        shop = db.scalar(select(Shop))
        karigar_id = order14.karigar_id if order14 else "p-rafiq"
        karigar = db.get(Person, karigar_id)
        gross_mg = order14.target_gross_mg if order14 else 40_000
        fineness_ppt = order14.fineness if order14 else 916
        return build_transit_pass_payload(
            event_id="R5",
            challan_serial="R55-0016-R5",
            shop_id=shop.id if shop else "shop-shetty",
            shop_name=shop.name if shop else "Shetty Jewellers",
            shop_gstin=shop.gstin if shop else "29AABCS1429B1Z5",
            shop_state_code="KA",
            karigar_id=karigar_id,
            karigar_name=karigar.name if karigar else karigar_id,
            order_code=order14.code if order14 else "#14",
            gross_mg=gross_mg,
            net_metal_mg=gross_mg,
            fineness_ppt=fineness_ppt,
            issued_date=(order14.issued_on if order14 else "2026-10-12")[:10],
        )

    expected_pubkey = derive_server_keypair(settings.tola_server_signing_key).pubkey_hex
    cached_tp = _TRANSIT_PASS_CACHE.get(token)
    if cached_tp and cached_tp.get("server_pubkey_hex") == expected_pubkey:
        return cached_tp
    # Deterministically reconstruct over current ISSUE events if server restarted
    issues = db.scalars(select(LedgerEvent).where(LedgerEvent.event_type == "ISSUE")).all()
    for ev in issues:
        candidate = issue_event_transit_pass(db, ev.id)
        if candidate.get("qr_verify_token") == token:
            _TRANSIT_PASS_CACHE[token] = candidate
            return candidate
    raise HTTPException(status_code=404, detail=f"Transit pass '{token}' not found")


@router.get("/v1/transit-passes/{token}/pdf")
def download_transit_pass_pdf(token: str, db: Session = Depends(get_db)) -> Response:
    pass_data = get_transit_pass(token, db)
    pdf_bytes = render_transit_pass_pdf(pass_data)
    filename = f"{pass_data['challan_serial']}-safe-transit-pass.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )
