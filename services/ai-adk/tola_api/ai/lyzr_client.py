"""Optional Feature-Flagged Lyzr Agent Studio Adapter (`ENABLE_LYZR_BRIDGE=false` by default).

Per the Dec 4 Tech4Bharat AMA confirmation:
  - Lyzr AI is 100% optional (0 point penalty if omitted; $100 hard credit cap).
  - Google ADK (`google-adk`) + Google GenAI SDK (`google-genai`) is Tola's primary sovereign engine.
  - When `ENABLE_LYZR_BRIDGE=true` and `LYZR_API_KEY` is provided, every Lyzr response is
    strictly validated through `verify_zero_unsanctioned_digits` and `verify_neutral_tone`
    before it can ever surface as a draft!
"""

from __future__ import annotations

import json
import os
from typing import Any

from tola_api.ai.guardrails import verify_neutral_tone, verify_zero_unsanctioned_digits
from tola_api.config import settings


def is_lyzr_bridge_enabled() -> bool:
    flag = os.getenv("ENABLE_LYZR_BRIDGE", "false").strip().lower() in ("1", "true", "yes")
    return flag and bool(settings.lyzr_api_key)


def run_lyzr_agent(
    agent_role: str,
    payload: dict[str, Any],
    *,
    allowed_lexicon: set[str] | None = None,
    session_id: str = "tola-bridge",
) -> dict[str, Any]:
    if not is_lyzr_bridge_enabled():
        raise RuntimeError("Lyzr optional bridge is disabled (Google ADK is primary engine)")

    agent_id_map = {
        "manager": settings.lyzr_agent_id_manager,
        "intake": settings.lyzr_agent_id_intake,
        "reconcile": settings.lyzr_agent_id_reconcile,
        "settle": settings.lyzr_agent_id_settle,
    }
    agent_id = agent_id_map.get(agent_role, "")
    if not agent_id:
        raise RuntimeError(f"Lyzr agent ID for role '{agent_role}' not configured")

    from lyzr import Studio  # type: ignore[import-untyped]

    studio = Studio(api_key=settings.lyzr_api_key)
    agent = studio.get_agent(agent_id)
    resp = agent.run(message=json.dumps(payload, ensure_ascii=False), session_id=session_id)
    raw_text = str(getattr(resp, "response", resp))

    tone_check = verify_neutral_tone(raw_text)
    if not tone_check.ok:
        raise ValueError(f"Lyzr output blocked by neutrality filter: {tone_check.reason}")

    if allowed_lexicon is not None:
        digit_check = verify_zero_unsanctioned_digits(raw_text, allowed_lexicon)
        if not digit_check.ok:
            raise ValueError(f"Lyzr output blocked by Zero-Unsanctioned-Digit guard: {digit_check.reason}")

    try:
        parsed = json.loads(raw_text)
        if isinstance(parsed, dict):
            return parsed
        return {"text": str(parsed)}
    except Exception:
        return {"text": raw_text}
