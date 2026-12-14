"""Tests never call Gemini: pin the offline mode even when a local .env says `live`.

Environment variables beat `.env` in pydantic-settings, so this must run before tola_api imports.
Set TOLA_LIVE_TESTS=1 to keep the live settings for `-m live` runs.
"""

import os

if os.getenv("TOLA_LIVE_TESTS") != "1":
    os.environ["AI_FALLBACK_MODE"] = "cached"
