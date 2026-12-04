"""Cross-Language Parity Test (`Python <-> Rust chain_v2.json` — Prompt 06 CP-06-5)."""

from __future__ import annotations

import hashlib
import json
import unicodedata
from pathlib import Path

from nacl.signing import VerifyKey


def _jcs_nfc_bytes(obj: object) -> bytes:
    def _norm(v: object) -> object:
        if isinstance(v, str):
            return unicodedata.normalize("NFC", v)
        if isinstance(v, list):
            return [_norm(x) for x in v]
        if isinstance(v, dict):
            return {unicodedata.normalize("NFC", str(k)): _norm(val) for k, val in v.items()}
        return v

    return json.dumps(_norm(obj), sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def test_python_matches_rust_chain_v2_golden_vectors_bit_for_bit() -> None:
    repo_root = Path(__file__).resolve().parent.parent.parent.parent
    v2_path = repo_root / "tests" / "vectors" / "chain_v2.json"
    data = json.loads(v2_path.read_text(encoding="utf-8"))

    for ev in data["events"]:
        bh = hashlib.sha256(_jcs_nfc_bytes(ev["body"])).digest()
        assert bh.hex() == ev["body_hash_hex"]

        prev = bytes.fromhex(ev["prev_hash_hex"])
        seq_be = int(ev["seq"]).to_bytes(8, "big")
        eh = hashlib.sha256(b"tola:v1:chain:" + prev + seq_be + bh).hexdigest()
        assert eh == ev["event_hash_hex"]

        rb = bytes.fromhex(ev["readback_sha256_hex"])
        preimage = b"TOLA-EVENT-V1\x00" + ev["pair_id"].encode("utf-8") + b"\x00" + bh + rb
        VerifyKey(bytes.fromhex(ev["jeweller_pubkey_hex"])).verify(
            preimage, bytes.fromhex(ev["jeweller_sig_hex"])
        )
        VerifyKey(bytes.fromhex(ev["karigar_pubkey_hex"])).verify(
            preimage, bytes.fromhex(ev["karigar_sig_hex"])
        )

    rec = data["canonical_order_14"]["reconcile"]
    assert rec["net_variance_gross_mg"] == 250
    assert rec["net_variance_fine_mg"] == 229
    stl = data["canonical_order_14"]["settlement_registered"]
    assert stl["net_cash_payable_paise"] == 504_000
