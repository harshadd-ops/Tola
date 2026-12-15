"""1-page Signed Bank Stock-Audit & RBI/2025-26/124 270-Day GML WIP Certificate PDF.

Reuses the shared palette and typography conventions of `transit_pass.py` so zero styling is duplicated.
"""

from __future__ import annotations

import hashlib
import io
from typing import Any

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from tola_api.config import settings
from tola_api.ledger_core.canonical import canonical_bytes
from tola_api.ledger_core.signing import derive_server_keypair, sign_event_hash
from tola_api.ledger_core.units import format_grams
from tola_api.pdf.transit_pass import GOLD_INK, HAIRLINE, INK, MUTED, SURFACE


def _fmt_inr(paise: int) -> str:
    rs, ps = divmod(abs(int(paise)), 100)
    sign = "-" if paise < 0 else ""
    return f"{sign}INR {rs:,}.{ps:02d}"


def render_bank_wip_audit_pdf(shield_data: dict[str, Any]) -> bytes:
    """Render a compact 1-page bank CC Drawing-Power & RBI 270-day GML WIP custody certificate."""
    jcs_bytes = canonical_bytes(shield_data)
    digest_hex = hashlib.sha256(jcs_bytes).hexdigest()
    server_kp = derive_server_keypair(settings.tola_server_signing_key)
    server_sig = sign_event_hash(server_kp.seed_hex, digest_hex)

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4
    margin = 48

    c.setFillColor(SURFACE)
    c.rect(margin, height - 118, width - 2 * margin, 74, fill=1, stroke=0)
    c.setStrokeColor(GOLD_INK)
    c.setLineWidth(1.2)
    c.line(margin, height - 44, width - margin, height - 44)

    c.setFillColor(GOLD_INK)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(
        margin + 12,
        height - 62,
        "SIGNED KARIGAR WIP CUSTODY SCHEDULE · RBI/2025-26/47 PARA 17 & RBI/2025-26/124 GML AUDIT",
    )
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(margin + 12, height - 84, f"{shield_data['shop_name']} · Karigar WIP Stock Proof")
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 9)
    rate = shield_data["gold_rate"]
    signed_cnt = shield_data["signed_custody_orders_count"]
    c.drawString(
        margin + 12,
        height - 102,
        (
            f"Benchmark: IBJA 999 Para 17 = {_fmt_inr(rate['rbi_para17_paise_g'] * 10)} / 10g  |  "
            f"Date: {rate['benchmark_date']}  |  Signed Custody Orders: {signed_cnt}"
        ),
    )

    y = height - 146
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin, y, "Summary of Net Pure-Gold Work-In-Progress (Stripped of Stones, Lac & Dori)")
    y -= 20

    gml_fine_txt = format_grams(int(shield_data["gml_270d_eligible_fine_mg"]))
    summary_rows = [
        ("Open Gross Weight with Karigars", format_grams(int(shield_data["open_gross_mg"]))),
        (
            "Non-Gold Deductions (Stones + Lac/Wax + Dori)",
            format_grams(int(shield_data["non_gold_deductions_mg"])),
        ),
        (
            "Net Pure 24K Fine Gold Equivalent (All Purities)",
            format_grams(int(shield_data["open_fine_mg"])),
        ),
        (
            "RBI Para 17 Intrinsic Valuation (min 30d avg & prev close)",
            _fmt_inr(int(shield_data["intrinsic_value_paise"])),
        ),
        (
            f"Price-Softening Stress Test (-{int(shield_data['shock_bps']) // 100}%)",
            _fmt_inr(int(shield_data["stressed_value_paise"])),
        ),
        (
            "Metal-for-Metal (Price-Neutral) vs Rupee Rate-Lock Orders",
            (
                f"{shield_data['metal_for_metal_count']} metal-hedged  /  "
                f"{shield_data['rupee_rate_lock_count']} rate-locked"
            ),
        ),
        (
            "RBI/2025-26/124 270-Day GML & Bank CC Drawing-Power Eligible",
            f"{gml_fine_txt} fine ({signed_cnt} dual-signed)",
        ),
    ]
    for label, val in summary_rows:
        c.setFillColor(INK)
        c.setFont("Helvetica", 9.5)
        c.drawString(margin, y, label)
        c.setFont("Helvetica-Bold", 9.5)
        c.drawRightString(width - margin, y, val)
        c.setStrokeColor(HAIRLINE)
        c.setLineWidth(0.6)
        c.line(margin, y - 6, width - margin, y - 6)
        y -= 22

    y -= 14
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 10.5)
    c.drawString(margin, y, "Itemized Open Karigar Custody Lots (CGST Sec. 143 Bailment)")
    y -= 18

    lots = shield_data.get("lots", [])[:12]
    if not lots:
        c.setFillColor(MUTED)
        c.setFont("Helvetica", 9.5)
        c.drawString(margin, y, "No open work-in-progress lots currently outside the shop vault.")
        y -= 18
    else:
        c.setFillColor(MUTED)
        c.setFont("Helvetica-Bold", 8.5)
        c.drawString(margin, y, "ORDER / KARIGAR")
        c.drawString(margin + 195, y, "GROSS / DED.")
        c.drawString(margin + 305, y, "PURITY / FINE")
        c.drawRightString(width - margin, y, "PARA 17 VALUE")
        y -= 14
        for lot in lots:
            c.setFillColor(INK)
            c.setFont("Helvetica", 8.5)
            lot_title = f"{lot['order_code']} · {lot['karigar_name']} ({lot['rate_contract_mode']})"
            c.drawString(margin, y, lot_title[:38])
            c.drawString(
                margin + 195,
                y,
                f"{format_grams(int(lot['gross_mg']))} (-{format_grams(int(lot['non_gold_mg']))})",
            )
            c.drawString(margin + 305, y, f"{lot['fineness_ppt']} ppt -> {format_grams(int(lot['fine_mg']))}")
            c.drawRightString(width - margin, y, _fmt_inr(int(lot["intrinsic_value_paise"])))
            c.setStrokeColor(HAIRLINE)
            c.line(margin, y - 5, width - margin, y - 5)
            y -= 18

    y = max(110, y - 16)
    c.setFillColor(SURFACE)
    c.rect(margin, y - 58, width - 2 * margin, 64, fill=1, stroke=1)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(margin + 10, y - 8, "DISCLOSURE & STATUTORY SCOPE (CICRA / RBI DIGITAL LENDING SAFE):")
    c.setFont("Helvetica", 8)
    c.drawString(
        margin + 10,
        y - 22,
        (
            "1. Factual custody schedule from append-only dual-signed ledger "
            "(zero credit score, zero loan brokerage)."
        ),
    )
    c.drawString(
        margin + 10,
        y - 34,
        (
            "2. Physical bailment weight only (Contract Act Sec 148 / CGST Sec 143); "
            "retail sales books remain separate."
        ),
    )
    c.setFillColor(MUTED)
    c.setFont("Courier", 7.2)
    c.drawString(margin + 10, y - 49, f"SHA-256: {digest_hex}  |  Ed25519: {server_sig[:32]}...")

    c.showPage()
    c.save()
    return buf.getvalue()
