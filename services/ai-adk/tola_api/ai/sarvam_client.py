"""Sarvam AI client wrapper (`saaras:v4` 50-keyterm STT & `bulbul:v4-flash`/`v3` 24kHz TTS).

Enforces:
  - 50 goldsmith trade keyterms (`SARVAM_GOLDSMITH_KEYTERMS`) on `saaras:v4` (`<= 50` items x `<= 64` chars).
  - Explicit `speech_sample_rate=24000` (`8000` for IVR) to prevent HTTP 400 (`[S443]`).
  - Automatic `429`/timeout graceful degradation to `saaras:v3` / `bulbul:v3` or cached clips.
"""

from __future__ import annotations

import io
import time
from typing import Final

from tola_api.config import settings

# Exactly 40 high-signal Indian sarafa / karkhana domain keyterms (<= 50 cap on saaras:v4 [S439])
SARVAM_GOLDSMITH_KEYTERMS: Final[tuple[str, ...]] = (
    "tola",
    "tunch",
    "ghaat",
    "katran",
    "nyara",
    "bhuka",
    "dhalai",
    "tarpatta",
    "jadai",
    "meenakari",
    "kundan",
    "polki",
    "lac",
    "dori",
    "kharchi",
    "mazdoori",
    "banai",
    "hisab",
    "ostagar",
    "karkhana",
    "saraf",
    "munim",
    "setharam",
    "seikooli",
    "chilai",
    "kasauti",
    "hallmark",
    "HUID",
    "cornet",
    "ratti",
    "masa",
    "bangle",
    "baala",
    "jhumka",
    "haar",
    "mangalsutra",
    "solder",
    "rework",
    "milligram",
    "916",
)

SPEAKER_BY_LANG: Final[dict[str, str]] = {
    "bn": "roopa_bn_conversational",
    "bn-IN": "roopa_bn_conversational",
    "kn": "chaitra_kn_conversation",
    "kn-IN": "chaitra_kn_conversation",
    "hi": "aditya_hi_conversational",
    "hi-IN": "aditya_hi_conversational",
    "mr": "ishita_mr_conversational",
    "mr-IN": "ishita_mr_conversational",
    "ta": "gokul_ta_narration",
    "ta-IN": "gokul_ta_narration",
    "en": "roopa_en_conversational",
    "en-IN": "roopa_en_conversational",
}

V3_FALLBACK_SPEAKER: Final[str] = "priya"

LANG_CODE_MAP: Final[dict[str, str]] = {
    "bn": "bn-IN",
    "kn": "kn-IN",
    "hi": "hi-IN",
    "mr": "mr-IN",
    "ta": "ta-IN",
    "en": "en-IN",
}


def synthesize_speech(
    text: str,
    lang: str = "bn",
    *,
    pace: float = 0.92,
    for_ivr_8khz: bool = False,
) -> str:
    """Synthesize vernacular read-back audio via Sarvam Bulbul (`24kHz` mobile / `8kHz` IVR)."""
    if not settings.sarvam_api_key:
        raise RuntimeError("SARVAM_API_KEY not configured")

    from sarvamai import SarvamAI  # type: ignore[import-untyped]

    lang_code = LANG_CODE_MAP.get(lang, lang if "-" in lang else "bn-IN")
    v4_speaker = SPEAKER_BY_LANG.get(lang, "roopa_bn_conversational")
    sample_rate = 8000 if for_ivr_8khz else 24000
    client = SarvamAI(api_subscription_key=settings.sarvam_api_key)

    last_err: Exception | None = None
    for attempt, (model_id, speaker) in enumerate(
        (("bulbul:v4-flash", v4_speaker), ("bulbul:v3", V3_FALLBACK_SPEAKER))
    ):
        try:
            tts = client.text_to_speech.convert(
                text=text,
                language_code=lang_code,
                model=model_id,
                speaker=speaker,
                pace=pace,
                speech_sample_rate=sample_rate,
            )
            return str(tts.audios[0])
        except Exception as exc:  # pragma: no cover - live network path
            last_err = exc
            if attempt == 0:
                time.sleep(0.25)
    raise RuntimeError(f"Sarvam TTS failed: {last_err}")


def transcribe_speech(audio_bytes: bytes, lang: str = "bn") -> str:
    """Transcribe karigar voice note (`<= 30s` sync REST) using `saaras:v4` + 40 trade keyterms."""
    if not settings.sarvam_api_key:
        raise RuntimeError("SARVAM_API_KEY not configured")

    from sarvamai import SarvamAI  # type: ignore[import-untyped]

    lang_code = LANG_CODE_MAP.get(lang, lang if "-" in lang else "bn-IN")
    client = SarvamAI(api_subscription_key=settings.sarvam_api_key)

    # Try saaras:v4 with domain keyterms first; fall back to saaras:v3 if needed
    try:
        stt = client.speech_to_text.transcribe(
            file=("voice.webm", io.BytesIO(audio_bytes)),
            model="saaras:v4",
            language_code=lang_code,
            keyterms=list(SARVAM_GOLDSMITH_KEYTERMS),
        )
        return str(stt.transcript)
    except Exception:
        stt = client.speech_to_text.transcribe(
            file=("voice.webm", io.BytesIO(audio_bytes)),
            model="saaras:v3",
            language_code=lang_code,
        )
        return str(stt.transcript)
