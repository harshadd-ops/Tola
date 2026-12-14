"""Zero-homework onboarding: parchi photo and Excel khata -> unverified draft (never the ledger).

Both endpoints return the same draft shape as `/v1/agents/onboarding-parse`: rows the jeweller
checks (amber flags), then Verify & Submit, then the karigar confirms by voice. Nothing here
writes a LedgerEvent or an Order.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import time

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.ai import live
from tola_api.ai.adk_agents import run_onboarding_parse
from tola_api.ai.workflows import ExcelImportError, parse_excel_opening
from tola_api.db import get_db
from tola_api.intake.parchi_photo import ParchiPhotoError, store_parchi_photo
from tola_api.models import Person

router = APIRouter(prefix="/v1/intake", tags=["intake"])


class ParchiDraftRequest(BaseModel):
    image_b64: str
    image_mime: str = "image/jpeg"
    filename: str = ""


class ExcelOpeningRequest(BaseModel):
    file_b64: str
    filename: str = "opening.xlsx"


@router.post("/parchi-draft")
def parchi_draft(body: ParchiDraftRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    """Store the photo as proof first, then let Gemini suggest rows (or hand back an empty form)."""
    try:
        photo = store_parchi_photo(body.image_b64).to_dict()
    except ParchiPhotoError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    result = run_onboarding_parse(
        db,
        image_b64=body.image_b64,
        image_mime=body.image_mime,
        filename=body.filename,
    )
    result["parchi_photo"] = photo
    result["ocr_unavailable"] = any(
        isinstance(r, dict) and r.get("ocr_unavailable") for r in result.get("rows", [])
    )
    for row in result.get("rows", []):
        if isinstance(row, dict):
            row["photo_sha256"] = photo["photo_sha256"]
    result["ai"] = live.status()
    return result


def _excel_draft(data: bytes, filename: str, db: Session) -> dict[str, object]:
    if filename and not filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=415, detail="Upload an .xlsx file (Excel 2007 or later)")
    started = time.perf_counter()
    karigars = list(db.scalars(select(Person).where(Person.role == "karigar")).all())
    try:
        rows, meta = parse_excel_opening(data, karigars)
    except ExcelImportError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    flagged = sum(1 for r in rows if r["needs_review"])
    return {
        "agent": "ExcelOpeningImporter",
        "mode": "deterministic-openpyxl",
        "status": "UNVERIFIED_DRAFT",
        "writes_to_ledger": False,
        "requires_dual_confirm": True,
        "file_sha256": hashlib.sha256(data).hexdigest(),
        "filename": filename,
        "sheet": meta,
        "summary": {"total_rows": len(rows), "ready_rows": len(rows) - flagged, "needs_review_rows": flagged},
        "rows": rows,
        "latency_ms": int((time.perf_counter() - started) * 1000),
    }


@router.post("/excel-opening")
async def excel_opening(file: UploadFile = File(...), db: Session = Depends(get_db)) -> dict[str, object]:
    data = await file.read()
    return _excel_draft(data, file.filename or "opening.xlsx", db)


@router.post("/excel-opening-b64")
def excel_opening_b64(body: ExcelOpeningRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    payload = body.file_b64.split(",", 1)[1] if body.file_b64.startswith("data:") else body.file_b64
    try:
        data = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status_code=422, detail="file_b64 is not valid base64") from exc
    return _excel_draft(data, body.filename, db)
