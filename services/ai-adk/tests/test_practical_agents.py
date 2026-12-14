"""Tests for Gemini env sync, Shop Watchdog, Intake guardrails & Onboarding Draft Parser."""

from __future__ import annotations

import asyncio
import json
import os
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from tola_api.ai.adk_agents import _run_coro_sync, _sync_gemini_env
from tola_api.config import settings
from tola_api.db import SessionLocal
from tola_api.main import app
from tola_api.models import LedgerEvent, Order


def test_sync_gemini_env_exports_key_and_vertex_flag() -> None:
    with (
        patch.dict(os.environ, {}, clear=False),
        patch.object(settings, "google_api_key", "test-sync-key-123"),
    ):
        os.environ.pop("GOOGLE_API_KEY", None)
        os.environ.pop("GOOGLE_GENAI_USE_VERTEXAI", None)
        resolved = _sync_gemini_env()
        assert resolved == "test-sync-key-123"
        assert os.environ["GOOGLE_API_KEY"] == "test-sync-key-123"
        assert os.environ["GOOGLE_GENAI_USE_VERTEXAI"] == "FALSE"


def test_run_coro_sync_works_inside_running_event_loop() -> None:
    async def _inner() -> int:
        await asyncio.sleep(0)
        return 42

    async def _outer() -> int:
        return _run_coro_sync(_inner())

    assert _run_coro_sync(_inner()) == 42
    assert asyncio.run(_outer()) == 42


def test_shop_watchdog_queries_real_balances_and_enforces_digit_guardrail() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S03"})

        res = client.post(
            "/v1/agents/shop-watchdog",
            json={"shop_id": "shop-shetty", "question": "Where is my gold stuck?", "lang": "en"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["agent"] == "ShopGoldWatchdogAgent"
        assert data["guardrail_status"] == "PASS"
        assert data["total_open_mg"] > 0
        assert len(data["karigars"]) >= 1
        assert any(k["polite_reminder"] for k in data["karigars"])

        # Simulate Gemini hallucinating an unsanctioned number -> guardrail must block and fall back
        with patch(
            "tola_api.ai.adk_agents._call_gemini_json",
            return_value={"summary_en": "Rafiq stole 999.999 g of gold."},
        ):
            res_guard = client.post(
                "/v1/agents/shop-watchdog",
                json={"shop_id": "shop-shetty", "question": "Where is my gold stuck?"},
            )
            assert res_guard.status_code == 200
            dg = res_guard.json()
            assert dg["mode"] == "adk-guardrail-fallback"
            assert dg["guardrail_status"] != "PASS"
            assert "999.999" not in dg["summary_en"]
            assert "stole" not in dg["summary_en"].lower()


def test_intake_alias_and_live_guardrail_fallback() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S03"})
        with (
            patch("tola_api.ai.live.live_allowed", return_value=True),
            patch(
                "tola_api.ai.live.run_adk_agent",
                return_value=json.dumps(
                    {
                        "order_code": "#14",
                        "english_summary": "Order #14 bangle rework noted cleanly.",
                        "remark_clean": "Solder joint redone before final weighing.",
                        "stage_hint": "GHAAT",
                        "reason_code": "REWORK",
                    }
                ),
            ),
        ):
            res = client.post(
                "/v1/agents/intake",
                json={
                    "transcript": "Order 14 ghaat rework, moti 1.25 ct alag hai",
                    "reading_ids": [],
                    "lang": "hi",
                },
            )
            assert res.status_code == 200
            d = res.json()
            assert d["mode"] == "google-adk-live"
            assert d["guardrail_status"] == "PASS"
            assert d["draft"]["order_code"] == "#14"
            assert d["draft"]["reason_code"] == "REWORK"
            assert d["draft"]["stage_code"] == "GHAAT"
            assert d["draft"]["has_lac_or_stone_flag"] is True


def test_onboarding_parse_flags_ambiguous_rows_and_never_writes_to_ledger() -> None:
    sample_csv = "\n".join(
        [
            "Karigar,Weight,Purity,Note",
            "Rafiq Sheikh,40.000,22K,Plain bangles 2.5% norm",
            "Manjunath,25.500,91.6+3,Temple haar extra touch",
            "Raju,42.5,,Opening balance unclear purity",
            "Subrata,18.200,22K,Bangles kharchi ₹2000",
        ]
    )

    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S02"})
        with SessionLocal() as db:
            events_before = db.scalar(select(func.count(LedgerEvent.id)))
            orders_before = db.scalar(select(func.count(Order.id)))

        res = client.post(
            "/v1/agents/onboarding-parse",
            json={"raw_text": sample_csv, "filename": "old_bahi_oct.csv"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "UNVERIFIED_DRAFT"
        assert body["writes_to_ledger"] is False
        assert body["requires_dual_confirm"] is True
        assert body["summary"]["total_rows"] == 4
        assert body["summary"]["needs_review_rows"] >= 2

        rows = body["rows"]
        # Row 1: Rafiq matched cleanly, 40_000 mg, 916 ppt, ready
        assert rows[0]["matched_karigar_id"] == "p-rafiq"
        assert rows[0]["weight_mg"] == 40_000
        assert rows[0]["purity_ppt"] == 916
        assert rows[0]["needs_review"] is False

        # Row 2: Manjunath matched, ExtraTouchPpt detected
        assert rows[1]["matched_karigar_id"] == "p-manju"
        assert rows[1]["wastage_mode"] == "ExtraTouchPpt"
        assert rows[1]["weight_mg"] == 25_500

        # Row 3: Raju unknown + missing purity -> flagged clearly
        assert rows[2]["matched_karigar_id"] is None
        assert rows[2]["purity_ppt"] is None
        assert rows[2]["needs_review"] is True
        assert "22K (916) or 24K fine gold" in rows[2]["flag_reason"]

        # Row 4: Subrata matched, kharchi cash flagged for separation
        assert rows[3]["matched_karigar_id"] == "p-subrata"
        assert rows[3]["kharchi_inr"] == 2000
        assert rows[3]["needs_review"] is True

        # Iron Law check: ZERO rows written to LedgerEvent or Order!
        with SessionLocal() as db:
            assert db.scalar(select(func.count(LedgerEvent.id))) == events_before
            assert db.scalar(select(func.count(Order.id))) == orders_before
