"""Tests for Google ADK Dispute Forensic LoopAgent & Karigar Munim Agent."""

from __future__ import annotations

from fastapi.testclient import TestClient

from tola_api.main import app


def test_adk_dispute_mediation_loop_and_hitl_trace() -> None:
    with TestClient(app) as client:
        client.post("/v1/demo/reset", json={"to_step": "S06"})

        res = client.post(
            "/v1/agents/dispute-mediate",
            json={
                "order_id": "order-14",
                "karigar_id": "p-rafiq",
                "claim_text": "Solder joint cracked during sizing",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["agent"] == "TolaDisputeMediationLoop"
        assert data["hitl_required"] is True
        tool_names = [t["tool"] for t in data["tool_calls"]]
        assert "get_order_ledger_trace" in tool_names
        assert "get_karigar_baseline" in tool_names
        assert "check_nyara_dust_pool" in tool_names
        assert "simulate_rework_adjustment" in tool_names
        assert "propose_mediation_option" in tool_names
        assert data["proposal"]["recommended_allowance_mg"] == 130
        assert data["proposal"]["remaining_variance_mg"] == 250

        # Confirm human decision updates E-19 AiTrace
        conf = client.post(
            f"/v1/agents/dispute-mediate/{data['trace_id']}/confirm",
            json={"decision": "approved"},
        )
        assert conf.status_code == 200
        assert conf.json()["human_decision"] == "approved"

        # Karigar Munim multi-order query
        munim = client.post(
            "/v1/agents/karigar-munim",
            json={"karigar_id": "p-rafiq", "question": "What gold do I hold right now?"},
        )
        assert munim.status_code == 200
        assert "18.250 g" in munim.json()["answer_en"] or "order" in munim.json()["answer_en"]

        traces = client.get("/v1/agents/traces")
        assert traces.status_code == 200
        assert len(traces.json()["traces"]) >= 2
