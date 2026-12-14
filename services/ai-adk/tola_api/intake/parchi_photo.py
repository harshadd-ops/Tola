"""Keep the original parchi photo as proof next to its digitised draft.

The photo is the evidence; OCR only suggests numbers. Each upload is:
1. decoded and size-checked,
2. re-encoded as WebP without EXIF (drops phone GPS and device data), capped at 1600 px and
   about 200 KB,
3. stored under its SHA-256, which is returned so the entry can cite exactly this photo.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import io
import re
from dataclasses import dataclass
from pathlib import Path

from tola_api.config import settings

MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MAX_EDGE_PX = 1600
TARGET_BYTES = 200 * 1024
_SHA_RE = re.compile(r"^[0-9a-f]{64}$")


class ParchiPhotoError(ValueError):
    """The upload is not a usable image."""


@dataclass(frozen=True)
class StoredParchiPhoto:
    sha256: str
    mime: str
    size_bytes: int
    width: int | None
    height: int | None

    def to_dict(self) -> dict[str, object]:
        return {
            "photo_sha256": self.sha256,
            "mime": self.mime,
            "size_bytes": self.size_bytes,
            "width": self.width,
            "height": self.height,
            "url": f"/v1/agents/parchi-photo/{self.sha256}",
        }


def photo_dir() -> Path:
    d = settings.parchi_photo_dir
    d.mkdir(parents=True, exist_ok=True)
    return d


def _strip_and_shrink(raw: bytes) -> tuple[bytes, str, int | None, int | None]:
    """Re-encode as WebP without metadata. Falls back to the original bytes if Pillow can't read it."""
    try:
        from PIL import Image, ImageOps
    except ImportError:  # pragma: no cover - Pillow ships with reportlab
        return raw, "application/octet-stream", None, None
    try:
        with Image.open(io.BytesIO(raw)) as img:
            img = ImageOps.exif_transpose(img)
            img.thumbnail((MAX_EDGE_PX, MAX_EDGE_PX))
            if img.mode not in ("RGB", "L"):
                img = img.convert("RGB")
            # Step quality, then size, down until the proof fits a phone upload budget.
            out = io.BytesIO()
            for edge in (MAX_EDGE_PX, 1280, 1024, 800, 640):
                if max(img.width, img.height) > edge:
                    img.thumbnail((edge, edge))
                for quality in (82, 65, 50):
                    out = io.BytesIO()
                    img.save(out, format="WEBP", quality=quality)
                    if out.tell() <= TARGET_BYTES:
                        return out.getvalue(), "image/webp", img.width, img.height
            return out.getvalue(), "image/webp", img.width, img.height
    except Exception as exc:
        raise ParchiPhotoError("The file is not a readable image") from exc


def store_parchi_photo(image_b64: str) -> StoredParchiPhoto:
    payload = image_b64.split(",", 1)[1] if image_b64.startswith("data:") else image_b64
    try:
        raw = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ParchiPhotoError("Photo is not valid base64") from exc
    if not raw:
        raise ParchiPhotoError("Photo is empty")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise ParchiPhotoError("Photo is larger than 8 MB")

    data, mime, width, height = _strip_and_shrink(raw)
    sha = hashlib.sha256(data).hexdigest()
    path = photo_dir() / f"{sha}.webp"
    if not path.exists():
        path.write_bytes(data)
    return StoredParchiPhoto(sha256=sha, mime=mime, size_bytes=len(data), width=width, height=height)


def load_parchi_photo(sha256: str) -> bytes | None:
    if not _SHA_RE.match(sha256):
        return None
    path = photo_dir() / f"{sha256}.webp"
    if not path.is_file():
        return None
    data = path.read_bytes()
    # Content-addressed: refuse a file whose bytes no longer match its name.
    if hashlib.sha256(data).hexdigest() != sha256:
        return None
    return data
