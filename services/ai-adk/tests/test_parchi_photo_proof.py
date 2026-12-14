"""The parchi photo is kept as proof; OCR never invents an entry."""

from __future__ import annotations

import base64
import hashlib
import io
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from tola_api.ai.adk_agents import _parse_purity_and_mode
from tola_api.config import settings
from tola_api.intake.parchi_photo import ParchiPhotoError, load_parchi_photo, store_parchi_photo
from tola_api.main import app


def _jpeg_b64_with_exif() -> str:
    img = Image.new("RGB", (40, 20), (200, 180, 120))
    exif = Image.Exif()
    exif[0x010F] = "PhoneMaker"  # Make
    out = io.BytesIO()
    img.save(out, format="JPEG", exif=exif.tobytes())
    return base64.b64encode(out.getvalue()).decode()


def test_store_strips_exif_and_is_content_addressed(tmp_path: Path) -> None:
    with patch.object(settings, "parchi_photo_dir", tmp_path):
        stored = store_parchi_photo(_jpeg_b64_with_exif())
        data = load_parchi_photo(stored.sha256)
    assert data is not None
    assert hashlib.sha256(data).hexdigest() == stored.sha256
    assert stored.mime == "image/webp"
    assert b"PhoneMaker" not in data
    with Image.open(io.BytesIO(data)) as img:
        assert not img.getexif()


def test_store_rejects_non_images(tmp_path: Path) -> None:
    with patch.object(settings, "parchi_photo_dir", tmp_path):
        with pytest.raises(ParchiPhotoError):
            store_parchi_photo(base64.b64encode(b"not an image").decode())
        with pytest.raises(ParchiPhotoError):
            store_parchi_photo("@@@not-base64@@@")


def test_load_refuses_bad_or_tampered_hashes(tmp_path: Path) -> None:
    with patch.object(settings, "parchi_photo_dir", tmp_path):
        assert load_parchi_photo("../../etc/passwd") is None
        stored = store_parchi_photo(_jpeg_b64_with_exif())
        (tmp_path / f"{stored.sha256}.webp").write_bytes(b"tampered")
        assert load_parchi_photo(stored.sha256) is None


def test_photo_upload_without_ocr_returns_empty_row_and_keeps_photo(tmp_path: Path) -> None:
    with (
        patch.object(settings, "parchi_photo_dir", tmp_path),
        patch.object(settings, "ai_fallback_mode", "cached"),
        patch.object(settings, "google_api_key", ""),
        TestClient(app) as client,
    ):
        res = client.post(
            "/v1/agents/onboarding-parse",
            json={"image_b64": _jpeg_b64_with_exif(), "filename": "parchi.jpg"},
        )
        assert res.status_code == 200
        body = res.json()
        photo = body["parchi_photo"]
        assert len(photo["photo_sha256"]) == 64
        row = body["rows"][0]
        # Never a made-up karigar, weight or purity.
        assert row["weight_mg"] is None
        assert row["purity_ppt"] is None
        assert row["matched_karigar_id"] is None
        assert row["needs_review"] is True
        assert row["photo_sha256"] == photo["photo_sha256"]
        assert body["writes_to_ledger"] is False

        img = client.get(photo["url"])
        assert img.status_code == 200
        assert hashlib.sha256(img.content).hexdigest() == photo["photo_sha256"]
        assert client.get("/v1/agents/parchi-photo/" + "0" * 64).status_code == 404


@pytest.mark.parametrize(
    ("text", "ppt"),
    [
        ("22K", 916),
        ("24k fine", 999),
        ("995", 995),
        ("20k", 833),
        ("18k ring", 750),
        ("14k", 585),
        ("9K", 375),
        ("78% touch", 780),
        ("touch 80", 800),
        ("40.750 g 22k", 916),
    ],
)
def test_parchi_parser_reads_every_legal_purity(text: str, ppt: int) -> None:
    assert _parse_purity_and_mode(text)[0] == ppt
