"""The four agentic jobs, their deterministic standby, and the guardrail proof (no network)."""

from __future__ import annotations

import base64
import io
import os
import time
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from openpyxl import Workbook
from PIL import Image

from tola_api.ai import live
from tola_api.config import settings
from tola_api.main import app


def _xlsx_bytes(rows: list[list[object]]) -> bytes:
    wb = Workbook()
    ws = wb.active
    for r in rows:
        ws.append(r)
    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


def test_startup_syncs_one_gemini_key_on_the_gemini_api() -> None:
    with patch.dict(os.environ, {}, clear=False), patch.object(settings, "google_api_key", ""):
        os.environ.pop("GOOGLE_API_KEY", None)
        os.environ.pop("GOOGLE_GENAI_USE_VERTEXAI", None)
        os.environ["GEMINI_API_KEY"] = "gemini-only-key"
        assert live.sync_gemini_env() == "gemini-only-key"
        assert os.environ["GOOGLE_API_KEY"] == "gemini-only-key"
        assert os.environ["GOOGLE_GENAI_USE_VERTEXAI"] == "FALSE"


def test_breaker_trips_on_rate_limit_and_next_call_skips_network() -> None:
    live.reset_breaker()
    calls = {"n": 0}

    class _Boom:
        def __init__(self, *a: object, **k: object) -> None:
            calls["n"] += 1
            raise RuntimeError("429 RESOURCE_EXHAUSTED quota")

    try:
        with (
            patch.object(settings, "ai_fallback_mode", "live"),
            patch.object(settings, "google_api_key", "k"),
            patch("google.genai.Client", _Boom),
        ):
            assert live.call_gemini_json("hi") is None
            assert live.status()["last_live_error"] == "RATE_LIMITED (429)"
            assert live.breaker_open()
            t = time.perf_counter()
            assert live.call_gemini_json("hi again") is None
            assert (time.perf_counter() - t) * 1000 < 5
            assert calls["n"] == 1
            assert live.status()["engine"].startswith("deterministic (breaker open")
    finally:
        live.reset_breaker()


def test_voice_intake_ignores_spoken_weight_and_detects_rework() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S04"})
        r = client.post(
            "/v1/agents/intake",
            json={"transcript": "dada solder korte giye #14 e 130 mg beshi kete geche", "lang": "bn"},
        )
        assert r.status_code == 200
        d = r.json()["draft"]
        assert d["order_code"] == "#14"
        assert d["stage_code"] == "GHAAT"
        assert d["reason_code"] == "REWORK"
        assert d["spoken_weights_mg_ignored"] == [130]
        assert d["scale_mismatch_warning"].startswith("SPOKEN_NUMBER_DIFFERS_FROM_SCALE")


def test_weekly_reconcile_clears_clean_orders_and_explains_only_flagged() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S05"})
        r = client.post("/v1/agents/weekly-reconcile", json={"shop_id": "shop-shetty"})
        assert r.status_code == 200
        d = r.json()
        assert d["writes_to_ledger"] is False
        flagged = {f["order_code"]: f for f in d["flagged"]}
        assert "#14" in flagged
        f14 = flagged["#14"]
        assert f14["variance_mg"] == 380
        assert f14["needs_both_signatures"] is True
        assert f14["note_en"]
        assert all(c["order_code"] != "#14" for c in d["auto_cleared"])


def test_guardrail_proof_blocks_invented_gram_accusation_and_indic_digits() -> None:
    with TestClient(app) as client:
        r = client.post("/v1/agents/guardrail-proof", json={"candidate_text": "Rafiq owes 9.999 g"})
        assert r.status_code == 200
        res = {x["case"]: x for x in r.json()["results"]}
        assert res["safe"]["allowed"] is True
        for bad in ("invented_gram", "accusation", "accusation_bn", "indic_digit_smuggle", "your_text"):
            assert res[bad]["allowed"] is False, bad


def test_excel_opening_reads_headers_flags_unknowns_and_never_writes() -> None:
    data = _xlsx_bytes(
        [
            ["Opening balance Diwali 2026"],
            ["Karigar", "Weight (g)", "Touch", "Note"],
            ["Rafiq Sheikh", "40.120", "22K", "bangles"],
            ["Manju", "75+3", "916", ""],
            ["Unknown Babu", "১২.৫০০", "", ""],
        ]
    )
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S01"})
        before = client.get("/v1/ledger/events").json()
        r = client.post(
            "/v1/intake/excel-opening",
            files={"file": ("khata.xlsx", data, "application/vnd.ms-excel")},
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["status"] == "UNVERIFIED_DRAFT" and d["writes_to_ledger"] is False
        assert d["sheet"]["header_row"] == 2
        rows = d["rows"]
        assert rows[0]["weight_mg"] == 40_120 and rows[0]["purity_ppt"] == 916
        assert rows[1]["weight_mg"] == 78_000 and "sum" in rows[1]["flag_reason"]
        assert rows[2]["weight_mg"] == 12_500 and rows[2]["needs_review"] is True
        assert client.get("/v1/ledger/events").json() == before


def test_excel_opening_rejects_non_xlsx_and_missing_headers() -> None:
    with TestClient(app) as client:
        r = client.post("/v1/intake/excel-opening", files={"file": ("a.csv", b"x,y", "text/csv")})
        assert r.status_code == 415
        r = client.post(
            "/v1/intake/excel-opening",
            files={"file": ("a.xlsx", _xlsx_bytes([["foo", "bar"], ["1", "2"]]), "application/x")},
        )
        assert r.status_code == 422


def test_parchi_draft_keeps_small_webp_proof_and_falls_back_to_empty_form(tmp_path: Path) -> None:
    img = Image.effect_noise((2400, 1800), 90).convert("RGB")
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=95)
    b64 = base64.b64encode(out.getvalue()).decode()
    with patch.object(settings, "parchi_photo_dir", tmp_path), TestClient(app) as client:
        r = client.post("/v1/intake/parchi-draft", json={"image_b64": b64, "filename": "p.jpg"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["parchi_photo"]["size_bytes"] <= 200 * 1024
        assert d["ocr_unavailable"] is True
        assert d["rows"][0]["karigar_name"] in ("Unknown", "")
        assert d["rows"][0]["weight_mg"] is None
        assert d["rows"][0]["photo_sha256"] == d["parchi_photo"]["photo_sha256"]


def test_agents_status_reports_engine() -> None:
    with TestClient(app) as client:
        s = client.get("/v1/agents/status").json()
        assert s["vertex_ai"] is False
        assert "engine" in s


def test_model_invented_allowance_is_discarded_for_ledger_core_option() -> None:
    """Live run seen on 15 Dec 2026: Gemini proposed 120 mg. Grams the ledger never offered are dropped."""
    from tola_api.ai import adk_agents
    from tola_api.db import SessionLocal

    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S06"})
    real_build = adk_agents._build_adk_tools

    def _factory(db: object, t_log: list[dict]) -> dict:
        tools = real_build(db, t_log)
        t_log.append(
            {
                "tool": "propose_mediation_option",
                "args": {},
                "result": {
                    "status": "proposed_hitl_ready",
                    "order_id": "#14",
                    "recommended_allowance_mg": 120,
                    "remaining_variance_mg": 260,
                    "remaining_fine_mg": 238,
                    "rationale_en": "A mediation allowance of 0.120 g is proposed.",
                    "rationale_bn": "প্রস্তাব",
                },
            }
        )
        return tools

    with (
        SessionLocal() as db,
        patch.object(adk_agents, "_build_adk_tools", side_effect=_factory),
    ):
        res = adk_agents.run_dispute_mediation(db, order_id="#14", karigar_id="p-rafiq", claim_text="")
    assert res["proposal"]["recommended_allowance_mg"] == 130
    assert res["proposal"]["remaining_variance_mg"] == 250
    assert "0.120" not in res["proposal"]["rationale_en"]
