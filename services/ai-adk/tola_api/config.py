"""Application settings loaded from environment variables or `.env`."""

from __future__ import annotations

from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


def _resolve_default_seed_dir() -> Path:
    here = Path(__file__).resolve()
    candidates = [
        here.parent.parent / "seed",  # container ./seed
        here.parent.parent.parent.parent / "seed",  # monorepo <root>/seed
    ]
    for candidate in candidates:
        if candidate.is_dir():
            return candidate
    return candidates[-1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "sqlite:///./tola-demo.db"
    postgres_url: str = ""
    ai_fallback_mode: Literal["live", "cached", "off"] = "cached"
    google_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    lyzr_api_key: str = ""
    lyzr_agent_id_manager: str = ""
    lyzr_agent_id_intake: str = ""
    lyzr_agent_id_reconcile: str = ""
    lyzr_agent_id_settle: str = ""
    sarvam_api_key: str = ""
    tola_server_signing_key: str = ""
    tola_upi_vpa: str = "rafiq.demo@upi"
    tola_upi_payee_name: str = "Rafiq Sheikh (demo)"
    demo_reset_token: str = ""
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8080"
    seed_dir: Path = _resolve_default_seed_dir()
    # Original parchi photos kept as proof (content-addressed by SHA-256, EXIF stripped).
    parchi_photo_dir: Path = Path("./parchi-photos")


settings = Settings()
