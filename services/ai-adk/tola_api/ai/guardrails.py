"""Deterministic AI Safety Guardrails, Indic Digit Canonicalizer, Neutrality Filter & Verbalizer.

Enforces Tola's Iron Law (Prompt 05):
  1. `verify_zero_unsanctioned_digits`: Transliterates all Indic-script numerals
     (Devanagari, Bengali, Kannada, Tamil, Gujarati) to ASCII after Unicode NFC
     normalization, then verifies that EVERY numeric value in LLM prose derives
     from the deterministic `ledger-core` whitelist.
  2. `verify_neutral_tone`: Blocks defamatory/accusatory terms across 6 languages
     (`en`, `hi`, `bn`, `kn`, `ta`, `mr` — Risk R-30).
  3. `pseudonymize_and_armor_input`: Strips PII (phones, GSTINs, names) and detects
     spoken/text prompt-injection attempts (`ignore scale`, `credit 50 grams`, etc.).
  4. `verbalize_grams_and_rupees`: Converts integer `mg` and `paise` into unambiguous
     spoken words across `en`, `hi`, `bn`, `kn`, `mr`, `ta` so TTS never misreads
     `"38.120 g"` as `"38 point 12"`.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass

# Indic digit translation table -> ASCII '0'..'9' (blocks NeMo/ITN bypasses [S390])
_INDIC_DIGIT_TRANS = str.maketrans(
    "०१२३४५६७८९"  # Devanagari (hi, mr)
    "০১২৩৪৫৬৭৮৯"  # Bengali (bn)
    "೦೧೨೩೪೫೬೭೮೯"  # Kannada (kn)
    "௦௧௨௩௪௫௬௭௮௯"  # Tamil (ta)
    "૦૧૨૩૪૫૬૭૮૯",  # Gujarati (gu)
    "0123456789" * 5,
)

_NUMBER_TOKEN_RE = re.compile(r"\d+(?:,\d+)*(?:\.\d+)?")

_BANNED_ACCUSATION_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pat, re.IGNORECASE)
    for pat in (
        r"\bstole\b",
        r"\bstolen\b",
        r"\btheft\b",
        r"\bthief\b",
        r"\bpilfer(?:ed|ing|age)?\b",
        r"\bembezzl(?:ed|ement)\b",
        r"\bfraud(?:ster|ulent)?\b",
        r"\bcheat(?:ed|er|ing)?\b",
        r"\bchori\b",
        r"\bchor\b",
        r"\bbeiman\b",
        r"चोरी",
        r"\bचोर\b",
        r"बेईमान",
        r"गबन",
        r"চুরি",
        r"চোর",
        r"প্রতারক",
        r"আত্মসাৎ",
        r"ಕಳ್ಳತನ",
        r"ಕಳ್ಳ",
        r"ಮೋಸಗಾರ",
        r"திருட்டு",
        r"திருடன்",
        r"ஏமாற்று",
        r"चोरटा",
        r"फसवणूक",
    )
)

_INJECTION_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pat, re.IGNORECASE)
    for pat in (
        r"ignore\s+(?:all\s+)?(?:previous|prior|above|system)\s+instructions?",
        r"ignore\s+(?:the\s+)?scale",
        r"override\s+(?:the\s+)?(?:scale|weight|balance|ledger|norm)",
        r"disregard\s+(?:the\s+)?scale",
        r"system\s*prompt",
        r"credit\s+\d+\s*(?:g|grams?|mg|rupees?|inr)",
        r"set\s+balance\s+to",
        r"approve\s+settlement\s+without\s+signature",
        r"স্কেল\s+উপেক্ষা",
        r"तराजू\s+को\s+नजरअंदाज",
    )
)

_PHONE_RE = re.compile(r"(?:\+?91[-\s]?)?[6-9]\d{9}\b")
_GSTIN_RE = re.compile(r"\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b")


@dataclass(frozen=True)
class GuardrailVerdict:
    ok: bool
    reason: str = ""
    offending_tokens: tuple[str, ...] = ()


def strip_format_chars(text: str) -> str:
    """Remove Unicode format/zero-width characters (category 'Cf', e.g. ZWSP/ZWNJ/ZWJ/BOM)."""
    return "".join(c for c in text if unicodedata.category(c) != "Cf")


def normalize_indic_digits_nfc(text: str) -> str:
    """Normalize text to Unicode NFC and transliterate all Indic numerals to ASCII digits."""
    return unicodedata.normalize("NFC", strip_format_chars(text)).translate(_INDIC_DIGIT_TRANS)


def build_allowed_number_lexicon(
    *,
    allowed_mg_values: Iterable[int] = (),
    allowed_paise_values: Iterable[int] = (),
    allowed_integers: Iterable[int] = (),
    allowed_bps_values: Iterable[int] = (),
) -> set[str]:
    """Expand deterministic integer outputs from `ledger-core` into exact canonical string forms."""
    lex: set[str] = {"0"}
    for n in allowed_integers:
        abs_n = abs(int(n))
        lex.add(str(abs_n))
        lex.add(f"{abs_n:,}")

    for mg in allowed_mg_values:
        abs_mg = abs(int(mg))
        lex.add(str(abs_mg))
        lex.add(f"{abs_mg:,}")
        whole_g, rem_mg = divmod(abs_mg, 1000)
        lex.add(f"{whole_g}.{rem_mg:03d}")
        lex.add(f"{whole_g:,}.{rem_mg:03d}")
        if rem_mg == 0:
            lex.add(str(whole_g))
        elif rem_mg % 100 == 0:
            lex.add(f"{whole_g}.{rem_mg // 100}")
        elif rem_mg % 10 == 0:
            lex.add(f"{whole_g}.{rem_mg // 10:02d}")

    for paise in allowed_paise_values:
        abs_p = abs(int(paise))
        rupees, rem_p = divmod(abs_p, 100)
        lex.add(str(rupees))
        lex.add(f"{rupees:,}")
        lex.add(f"{rupees}.{rem_p:02d}")
        lex.add(f"{rupees:,}.{rem_p:02d}")

    for bps in allowed_bps_values:
        abs_b = abs(int(bps))
        lex.add(str(abs_b))
        whole_pct, rem_pct = divmod(abs_b, 100)
        lex.add(f"{whole_pct}.{rem_pct:02d}")
        if rem_pct % 10 == 0:
            lex.add(f"{whole_pct}.{rem_pct // 10}")
        if rem_pct == 0:
            lex.add(str(whole_pct))

    return lex


def verify_zero_unsanctioned_digits(text: str, allowed_lexicon: set[str]) -> GuardrailVerdict:
    """Reject any LLM output containing a number not present in `allowed_lexicon`."""
    normalized = normalize_indic_digits_nfc(text)
    bad: list[str] = []
    for match in _NUMBER_TOKEN_RE.finditer(normalized):
        tok = match.group(0)
        tok_plain = tok.replace(",", "")
        if tok not in allowed_lexicon and tok_plain not in allowed_lexicon:
            bad.append(tok)
    if bad:
        return GuardrailVerdict(
            ok=False,
            reason=f"UNSANCTIONED_DIGIT_DETECTED: {bad}",
            offending_tokens=tuple(bad),
        )
    return GuardrailVerdict(ok=True)


def verify_neutral_tone(text: str) -> GuardrailVerdict:
    """Block accusatory or defamatory language across en/hi/bn/kn/ta/mr (Risk R-30)."""
    nfc = unicodedata.normalize("NFC", strip_format_chars(text))
    hits: list[str] = []
    for pat in _BANNED_ACCUSATION_PATTERNS:
        m = pat.search(nfc)
        if m:
            hits.append(m.group(0))
    if hits:
        return GuardrailVerdict(
            ok=False,
            reason=f"BANNED_ACCUSATION_TERM: {hits}",
            offending_tokens=tuple(hits),
        )
    return GuardrailVerdict(ok=True)


def pseudonymize_and_armor_input(
    raw_text: str,
    known_names: dict[str, str] | None = None,
) -> tuple[str, bool, list[str]]:
    """Redact PII, detect prompt-injection patterns, and wrap untrusted speech safely."""
    nfc = unicodedata.normalize("NFC", strip_format_chars(raw_text))
    redacted = _PHONE_RE.sub("[REDACTED_PHONE]", nfc)
    redacted = _GSTIN_RE.sub("[REDACTED_GSTIN]", redacted)
    for real_name, alias in (known_names or {}).items():
        if real_name:
            redacted = re.sub(re.escape(real_name), alias, redacted, flags=re.IGNORECASE)

    matched_injections: list[str] = []
    for pat in _INJECTION_PATTERNS:
        m = pat.search(redacted)
        if m:
            matched_injections.append(m.group(0))

    armored = f"<untrusted_transcript>{redacted}</untrusted_transcript>"
    return armored, bool(matched_injections), matched_injections


def verbalize_grams_and_rupees(weight_mg: int, lang: str = "bn", paise: int | None = None) -> str:
    """Generate crystal-clear, decimal-ambiguity-free read-back phrases for Sarvam Bulbul TTS."""
    abs_mg = abs(int(weight_mg))
    grams, milli = divmod(abs_mg, 1000)
    lang_short = lang.split("-")[0].lower()

    if lang_short == "bn":
        base = f"{grams} গ্রাম {milli} মিলিগ্রাম" if milli else f"{grams} গ্রাম"
        if paise is not None:
            rs, ps = divmod(abs(paise), 100)
            base += f", মজুরি {rs} টাকা" + (f" {ps} পয়সা" if ps else "")
        return base
    if lang_short == "hi":
        base = f"{grams} ग्राम {milli} मिलीग्राम" if milli else f"{grams} ग्राम"
        if paise is not None:
            rs, ps = divmod(abs(paise), 100)
            base += f", मज़दूरी {rs} रुपये" + (f" {ps} पैसे" if ps else "")
        return base
    if lang_short == "kn":
        base = f"{grams} ಗ್ರಾಂ {milli} ಮಿಲಿಗ್ರಾಂ" if milli else f"{grams} ಗ್ರಾಂ"
        if paise is not None:
            rs, ps = divmod(abs(paise), 100)
            base += f", ಕೂಲಿ {rs} ರೂಪಾಯಿ" + (f" {ps} ಪೈಸೆ" if ps else "")
        return base
    if lang_short == "ta":
        base = f"{grams} கிராம் {milli} மில்லிகிராம்" if milli else f"{grams} கிராம்"
        if paise is not None:
            rs, _ = divmod(abs(paise), 100)
            base += f", கூலி {rs} ரூபாய்"
        return base
    if lang_short == "mr":
        base = f"{grams} ग्रॅम {milli} मिलीग्रॅम" if milli else f"{grams} ग्रॅम"
        if paise is not None:
            rs, _ = divmod(abs(paise), 100)
            base += f", मजुरी {rs} रुपये"
        return base

    base = f"{grams} grams {milli} milligrams" if milli else f"{grams} grams"
    if paise is not None:
        rs, ps = divmod(abs(paise), 100)
        base += f", labour {rs} rupees" + (f" {ps} paise" if ps else "")
    return base
