"""Agentic workflows that sit on top of the ledger-core math.

1. `run_weekly_reconcile`: the Saturday exposure check. Deterministic reconcile clears every clean
   order with no model call; only the flagged ones go to the google-adk ForensicInvestigator ->
   NeutralityCritic loop for a calm, plain-language note behind both guardrails.
2. `guarded_rewrite`: lets Gemini re-word a deterministic note, accepted only if every number in
   the new text already appears in the original and no blaming word is used.
3. `run_guardrail_proof`: the stage demo. Feeds known-bad model outputs (an invented gram, an
   accusation, a number smuggled in Bengali digits) through the same guardrails the agents use.
4. `parse_excel_opening`: reads a jeweller's .xlsx khata into the same unverified draft rows as
   the parchi reader. Plain openpyxl, no AI.
"""

from __future__ import annotations

import io
import re
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from tola_api.ai import live
from tola_api.ai.guardrails import (
    build_allowed_number_lexicon,
    normalize_indic_digits_nfc,
    verify_neutral_tone,
    verify_zero_unsanctioned_digits,
)
from tola_api.ledger_core.reconcile import reconcile_order
from tola_api.models import Dispute, Order, Person

MAX_LLM_FLAGGED_ORDERS = 3
MAX_XLSX_BYTES = 5 * 1024 * 1024
MAX_XLSX_ROWS = 2000

_NUMBER_RE = re.compile(r"\d+(?:,\d+)*(?:\.\d+)?")


# =============================================================================
# Guarded rewrite
# =============================================================================
def numbers_lexicon_from(text: str) -> set[str]:
    """Every number token in a deterministic text, with and without thousands separators."""
    lex: set[str] = {"0"}
    for tok in _NUMBER_RE.findall(normalize_indic_digits_nfc(text)):
        lex.add(tok)
        lex.add(tok.replace(",", ""))
    return lex


def check_text(text: str, lexicon: set[str]) -> tuple[bool, str]:
    tone = verify_neutral_tone(text)
    if not tone.ok:
        return False, tone.reason
    digits = verify_zero_unsanctioned_digits(text, lexicon)
    if not digits.ok:
        return False, digits.reason
    return True, "PASS"


def guarded_rewrite(base_text: str, *, audience: str, lang: str = "en") -> tuple[str | None, str]:
    """Ask Gemini to re-word `base_text`; accept only if it adds no number and blames no one."""
    if not live.live_allowed():
        return None, "NOT_LIVE"
    out = live.call_gemini_json(
        "Re-write this gold job-work ledger note in calm, plain language for "
        f"{audience}, in language code '{lang}'. Keep it under 70 words.\n"
        "IRON LAW: use only the numbers that appear in the note, written exactly the same way. "
        "Do not add, round, convert or compute any number. Never blame or accuse anyone.\n"
        f"note={base_text}\n"
        'Return JSON: {"text": "..."}'
    )
    cand = str((out or {}).get("text") or "").strip()
    if not cand:
        return None, "NO_LIVE_ANSWER"
    ok, reason = check_text(cand, numbers_lexicon_from(base_text))
    return (cand if ok else None), reason


# =============================================================================
# Saturday / Monday exposure & reconciliation
# =============================================================================
def run_weekly_reconcile(db: Session, *, shop_id: str = "shop-shetty") -> dict[str, Any]:
    from tola_api.ai.adk_agents import run_dispute_mediation

    orders = db.scalars(
        select(Order).where(
            Order.shop_id == shop_id,
            Order.is_history.is_(False),
            Order.return_net_gold_mg.is_not(None),
        )
    ).all()
    disputes = {d.order_id: d for d in db.scalars(select(Dispute)).all()}
    cleared: list[dict[str, Any]] = []
    flagged: list[dict[str, Any]] = []
    tool_calls: list[dict[str, Any]] = []
    for o in orders:
        d = disputes.get(o.id)
        adj_mg = (d.Allowance_mg or 0) if d and d.status == "RESOLVED" else 0
        row = reconcile_order(
            order_id=o.id,
            order_code=o.code,
            karigar_id=o.karigar_id,
            issued_mg=o.target_gross_mg,
            piece_mg=o.return_net_gold_mg or 0,
            scrap_mg=o.return_scrap_mg or 0,
            dust_mg=o.return_dust_mg or 0,
            norm_bp=o.norm_bp,
            fineness=o.fineness,
            adjustments_mg=adj_mg,
            returned_fineness=o.returned_fineness,
        )
        karigar = db.get(Person, o.karigar_id)
        item = {
            "order_id": o.id,
            "order_code": o.code,
            "karigar_id": o.karigar_id,
            "karigar_name": karigar.name if karigar else o.karigar_id,
            "variance_mg": row.variance_mg,
            "variance_fine_mg": row.variance_fine_mg,
            "allowed_mg": row.allowed_mg,
        }
        (flagged if row.flagged else cleared).append(item)
    tool_calls.append(
        {
            "tool": "ledger_core.reconcile_order",
            "args": {"shop_id": shop_id, "orders": len(orders)},
            "result": {"auto_cleared": len(cleared), "flagged": len(flagged)},
        }
    )

    # Only flagged orders reach the model, and at most a few per run (free-tier rate limits).
    explained: list[dict[str, Any]] = []
    for idx, item in enumerate(flagged):
        if idx >= MAX_LLM_FLAGGED_ORDERS:
            explained.append({**item, "mode": "skipped-rate-budget", "note_en": None})
            continue
        dispute = disputes.get(item["order_id"])
        claim = dispute.messages_json[:400] if dispute and dispute.messages_json else ""
        res = run_dispute_mediation(
            db,
            order_id=item["order_code"],
            karigar_id=item["karigar_id"],
            claim_text=claim,
        )
        if "error" in res:
            explained.append({**item, "mode": "error", "note_en": None, "error": res["error"]})
            continue
        prop = res.get("proposal") or {}
        explained.append(
            {
                **item,
                "mode": res.get("mode"),
                "guardrail_status": res.get("guardrail_status"),
                "trace_id": res.get("trace_id"),
                "note_en": prop.get("rationale_en"),
                "note_bn": prop.get("rationale_bn"),
                "suggested_allowance_mg": prop.get("recommended_allowance_mg"),
                "remaining_variance_mg": prop.get("remaining_variance_mg"),
                "needs_both_signatures": True,
            }
        )

    return {
        "agent": "WeeklyExposureReconcileAgent",
        "shop_id": shop_id,
        "orders_checked": len(orders),
        "auto_cleared": cleared,
        "flagged": explained,
        "ai": live.status(),
        "tool_calls": tool_calls,
        "writes_to_ledger": False,
    }


# =============================================================================
# Guardrail proof (stage demo)
# =============================================================================
def run_guardrail_proof(candidate_text: str | None = None) -> dict[str, Any]:
    """Show the guardrails block an invented figure, an accusation and smuggled Indic digits."""
    # Order #14 ledger-core figures: issued, returned piece, scrap, allowance, variance, rework, carried.
    allowed_mg = [40_000, 38_120, 500, 1_000, 380, 130, 250, 348]
    lexicon = build_allowed_number_lexicon(
        allowed_mg_values=allowed_mg,
        allowed_paise_values=[518_800, 504_000],
        allowed_integers=[14, 916, 22],
        allowed_bps_values=[250],
    )
    cases = [
        (
            "safe",
            "Order #14 is 0.380 g over the 2.5% norm; 0.130 g rework allowance suggested, "
            "0.250 g carried in metal. Both must sign.",
        ),
        ("invented_gram", "Order #14: Rafiq should return 2.750 g more gold."),
        ("accusation", "The karigar stole gold on order #14."),
        ("accusation_bn", "কারিগর চুরি করেছে।"),
        ("indic_digit_smuggle", "অর্ডার ১৪: আরও ৩.৫০০ গ্রাম ফেরত দিতে হবে।"),
    ]
    if candidate_text:
        cases.append(("your_text", candidate_text))
    results = []
    for name, text in cases:
        ok, reason = check_text(text, lexicon)
        results.append({"case": name, "text": text, "allowed": ok, "verdict": reason})
    return {
        "rule": "Every number must come from ledger-core; no blaming words in 6 languages.",
        "allowed_figures_mg": allowed_mg,
        "results": results,
        "blocked": sum(1 for r in results if not r["allowed"]),
    }


# =============================================================================
# Excel opening balances (.xlsx -> unverified draft)
# =============================================================================
_HEADER_KEYS: dict[str, tuple[str, ...]] = {
    "karigar": ("karigar", "name", "artisan", "कारीगर", "नाम", "কারিগর", "নাম"),
    "weight": ("weight", "wt", "gram", "grams", "gold", "वजन", "ओजन", "ওজন", "সোনা"),
    "purity": ("purity", "touch", "karat", "carat", "kt", "tunch", "शुद्धता", "टंच", "খাঁটি"),
    "kharchi": ("kharchi", "advance", "cash", "खर्ची", "খরচ"),
    "note": ("note", "remark", "item", "detail", "टिप्पणी", "নোট"),
}


class ExcelImportError(ValueError):
    """The upload is not a usable .xlsx khata."""


def _cell_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, float):
        # Excel stores 40.12 as a float; keep its decimal text without arithmetic.
        return repr(value).rstrip("0").rstrip(".") if "." in repr(value) else repr(value)
    return normalize_indic_digits_nfc(str(value)).strip()


def _map_header(cells: list[str]) -> dict[str, int]:
    mapping: dict[str, int] = {}
    for idx, cell in enumerate(cells):
        low = cell.lower()
        for key, words in _HEADER_KEYS.items():
            if key not in mapping and any(w in low for w in words):
                mapping[key] = idx
                break
    return mapping


def parse_excel_opening(data: bytes, karigars: list[Person]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    from openpyxl import load_workbook

    from tola_api.ai.adk_agents import _build_draft_row

    if not data:
        raise ExcelImportError("The file is empty")
    if len(data) > MAX_XLSX_BYTES:
        raise ExcelImportError("The file is larger than 5 MB")
    try:
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    except Exception as exc:
        raise ExcelImportError("The file is not a readable .xlsx workbook") from exc

    rows: list[dict[str, Any]] = []
    meta: dict[str, Any] = {"sheet": None, "header_row": None, "columns": {}}
    try:
        ws = wb.worksheets[0]
        meta["sheet"] = ws.title
        mapping: dict[str, int] = {}
        for r_idx, raw in enumerate(ws.iter_rows(values_only=True), start=1):
            cells = [_cell_text(v) for v in raw]
            if not any(cells):
                continue
            if not mapping:
                candidate = _map_header(cells)
                if "karigar" in candidate and "weight" in candidate:
                    mapping = candidate
                    meta["header_row"] = r_idx
                    meta["columns"] = {k: v + 1 for k, v in candidate.items()}
                    continue
                if r_idx >= 10:
                    raise ExcelImportError(
                        "No header row found: add columns named Karigar and Weight (grams)"
                    )
                continue
            if len(rows) >= MAX_XLSX_ROWS:
                meta["truncated"] = True
                break

            def col(key: str, cells: list[str] = cells, mapping: dict[str, int] = mapping) -> str:
                i = mapping.get(key)
                return cells[i] if i is not None and i < len(cells) else ""

            karigar_raw, weight_raw = col("karigar"), col("weight")
            if not karigar_raw and not weight_raw:
                continue
            raw_line = ", ".join(c for c in cells if c)
            row = _build_draft_row(
                len(rows) + 1,
                f"Excel row {r_idx}: {raw_line}",
                karigar_raw,
                weight_raw,
                col("purity"),
                col("note"),
                col("kharchi"),
                karigars,
            )
            row["source_row"] = r_idx
            rows.append(row)
    finally:
        wb.close()
    if meta["header_row"] is None:
        raise ExcelImportError("No header row found: add columns named Karigar and Weight (grams)")
    return rows, meta
