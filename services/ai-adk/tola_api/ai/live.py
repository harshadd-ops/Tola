"""Live Gemini / Google ADK runtime: one API key, hard timeouts and a circuit breaker.

Why this exists:
- google-adk and google-genai read `GOOGLE_API_KEY` from the process environment, while our
  settings may arrive as `GOOGLE_API_KEY`, `GEMINI_API_KEY` or `.env`. `sync_gemini_env()` runs
  once at startup so every agent sees the same key, on the Gemini API (not Vertex AI).
- On stage, Wi-Fi drops and the free tier rate-limits. Every live call has a hard timeout; any
  failure opens a breaker for `BREAKER_COOLDOWN_S`, so the next calls skip the network and go
  straight to the deterministic ledger-core path instead of hanging the demo.

No function here touches a weight, purity or rupee figure.
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
import re
import threading
import time
from collections.abc import Coroutine
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FuturesTimeout
from typing import Any

from tola_api.config import settings

LIVE_CALL_TIMEOUT_S = 15.0
ADK_RUN_TIMEOUT_S = 25.0
BREAKER_COOLDOWN_S = 60.0

_lock = threading.Lock()
_breaker: dict[str, Any] = {"open_until": 0.0, "last_error": "", "failures": 0, "successes": 0}


def resolve_gemini_api_key() -> str:
    return (
        settings.google_api_key or os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
    ).strip()


def sync_gemini_env() -> str:
    """Export the key as `GOOGLE_API_KEY` and pin the Gemini API (no Vertex AI / GCP project)."""
    key = resolve_gemini_api_key()
    if key:
        # The configured key wins over any older GOOGLE_API_KEY / GEMINI_API_KEY in the shell, and
        # GEMINI_API_KEY is dropped so google-genai doesn't warn about two keys.
        os.environ["GOOGLE_API_KEY"] = key
        os.environ.pop("GEMINI_API_KEY", None)
        os.environ.setdefault("GOOGLE_GENAI_USE_VERTEXAI", "FALSE")
    return key


def breaker_open() -> bool:
    return time.monotonic() < float(_breaker["open_until"])


def trip_breaker(reason: str) -> None:
    with _lock:
        _breaker["open_until"] = time.monotonic() + BREAKER_COOLDOWN_S
        _breaker["last_error"] = _short_reason(reason)
        _breaker["failures"] = int(_breaker["failures"]) + 1


def record_success() -> None:
    with _lock:
        _breaker["open_until"] = 0.0
        _breaker["successes"] = int(_breaker["successes"]) + 1


def reset_breaker() -> None:
    with _lock:
        _breaker.update({"open_until": 0.0, "last_error": "", "failures": 0, "successes": 0})


def live_allowed() -> bool:
    """True only when live mode is on, a key is set, and the breaker is closed."""
    return settings.ai_fallback_mode == "live" and bool(sync_gemini_env()) and not breaker_open()


def status() -> dict[str, Any]:
    remaining = max(0.0, float(_breaker["open_until"]) - time.monotonic())
    key_set = bool(resolve_gemini_api_key())
    if settings.ai_fallback_mode != "live":
        engine = f"deterministic ({settings.ai_fallback_mode} mode)"
    elif not key_set:
        engine = "deterministic (no Gemini key)"
    elif remaining > 0:
        engine = "deterministic (breaker open after a Gemini failure)"
    else:
        engine = f"google-adk + {settings.gemini_model}"
    return {
        "ai_mode": settings.ai_fallback_mode,
        "gemini_key_configured": key_set,
        "gemini_model": settings.gemini_model,
        "vertex_ai": os.getenv("GOOGLE_GENAI_USE_VERTEXAI", "FALSE").upper() in ("1", "TRUE"),
        "engine": engine,
        "breaker_open_seconds": int(remaining),
        "last_live_error": _breaker["last_error"],
        "live_failures": _breaker["failures"],
        "live_successes": _breaker["successes"],
    }


def _short_reason(reason: str) -> str:
    text = re.sub(r"\s+", " ", reason).strip()
    if "429" in text or "RESOURCE_EXHAUSTED" in text:
        return "RATE_LIMITED (429)"
    if "timed out" in text.lower() or "timeout" in text.lower():
        return "TIMEOUT"
    return text[:120]


def run_coro_sync(coro: Coroutine[Any, Any, Any]) -> Any:
    """Run a coroutine whether or not an event loop is already running (FastAPI sync routes)."""
    try:
        asyncio.get_running_loop()
    except RuntimeError:
        return asyncio.run(coro)
    with ThreadPoolExecutor(max_workers=1) as pool:
        return pool.submit(asyncio.run, coro).result()


def parse_json_object(raw_text: str) -> dict[str, Any] | None:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if not match:
            return None
        try:
            parsed = json.loads(match.group(0))
            return parsed if isinstance(parsed, dict) else None
        except json.JSONDecodeError:
            return None


def call_gemini_json(
    prompt: str,
    *,
    image_b64: str | None = None,
    image_mime: str = "image/jpeg",
    timeout_s: float = LIVE_CALL_TIMEOUT_S,
) -> dict[str, Any] | None:
    """One structured-JSON Gemini call. Returns None (never raises) when not live or on failure."""
    if not live_allowed():
        return None
    key = sync_gemini_env()
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=key,
            http_options=types.HttpOptions(timeout=int(timeout_s * 1000)),
        )
        parts: list[Any] = [prompt]
        if image_b64:
            raw_b64 = image_b64.split(",", 1)[-1].strip()
            parts.append(types.Part.from_bytes(data=base64.b64decode(raw_b64), mime_type=image_mime))
        resp = client.models.generate_content(
            model=settings.gemini_model,
            contents=parts,
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.1),
        )
        parsed = parse_json_object(getattr(resp, "text", None) or "")
    except Exception as exc:
        trip_breaker(str(exc))
        return None
    if parsed is None:
        return None
    record_success()
    return parsed


def run_adk_agent(
    agent: Any,
    prompt: str,
    *,
    app_name: str,
    user_id: str = "tola",
    timeout_s: float = ADK_RUN_TIMEOUT_S,
) -> str | None:
    """Run a google-adk agent tree with InMemoryRunner; return its last text reply.

    Returns None (never raises) when not live, on timeout or on any model/network error, after
    tripping the breaker. Tool calls the agent made still land in the caller's tool log.
    """
    if not live_allowed():
        return None
    from google.adk.runners import InMemoryRunner
    from google.genai import types

    runner = InMemoryRunner(agent=agent, app_name=app_name)
    texts: list[str] = []

    async def _exec() -> None:
        session = await runner.session_service.create_session(app_name=app_name, user_id=user_id)
        content = types.Content(role="user", parts=[types.Part(text=prompt)])
        async for event in runner.run_async(user_id=user_id, session_id=session.id, new_message=content):
            parts = getattr(getattr(event, "content", None), "parts", None) or []
            for part in parts:
                txt = getattr(part, "text", None)
                if txt and not getattr(part, "thought", False):
                    texts.append(txt)

    async def _bounded() -> None:
        await asyncio.wait_for(_exec(), timeout=timeout_s)

    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            pool.submit(asyncio.run, _bounded()).result(timeout=timeout_s + 5)
    except (FuturesTimeout, TimeoutError) as exc:
        trip_breaker(f"timeout: {exc}")
        return None
    except Exception as exc:
        trip_breaker(str(exc))
        return None
    record_success()
    return texts[-1] if texts else ""
