"""Google ADK autonomous agent endpoints (`/v1/agents/*`) with E-19 AiTrace logging."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.ai.adk_agents import run_dispute_mediation, run_karigar_munim
from tola_api.db import get_db
from tola_api.models import AiTrace

router = APIRouter(prefix="/v1/agents", tags=["agents"])


class DisputeMediateRequest(BaseModel):
    order_id: str = "order-14"
    karigar_id: str = "p-rafiq"
    claim_text: str = "Solder joint cracked during sizing, required rework"


class TraceConfirmRequest(BaseModel):
    decision: str = "approved"  # approved | rejected


class KarigarMunimRequest(BaseModel):
    karigar_id: str = "p-rafiq"
    question: str = "How much gold do I hold across shops and what advances are pending?"


@router.post("/dispute-mediate")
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


@router.post("/dispute-mediate/{trace_id}/confirm")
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


@router.post("/karigar-munim")
def ask_karigar_munim(body: KarigarMunimRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    return run_karigar_munim(db, karigar_id=body.karigar_id, question=body.question)


@router.get("/traces")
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
