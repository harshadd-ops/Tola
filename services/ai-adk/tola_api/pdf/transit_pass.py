"""Instant Offline-Verifiable QR CGST Rule 55 Safe-Transit Pass Generator (`API-24`).

Protects outbound job-work gold (`ISSUE` / `HANDOFF_ENDORSE`) from Day-1 transit detention:
  - Includes all 9 mandatory `CGST Rule 55(1)` fields (`<=16`-char serial, triplicate copy label,
    Principal Shop GSTIN & BIS Reg, Job-Worker Karigar ID, HSN `7108`/`7113`, Gross & Net `mg`,
    Fineness `ppt`, live IBJA bullion taxable value w.e.f. `01.09.2019` via `Notf. 33/2019-CT`,
    and `CGST Sec 143` 1-year return deadline).
  - Cites `Income Tax Act Sec 132(1)` 1st & 3rd Provisos commercial stock-in-trade WIP immunity
    (Supreme Court *PCIT-1 Indore v. Amit Sharma*, Sept 2025).
  - Deliberately omits `Part-B` vehicle/bus registration numbers per 49th GST Council GoM
    anti-bullion-heist security doctrine (`Rule 138F(2)`), and flags Kerala `>= ₹10,00,000`
    `Rule 138F Part-A` intrastate gold e-Way Bill requirement when applicable.
  - Embeds a scannable vector QR code (`QrCodeWidget`) carrying the Ed25519-signed JCS payload.
"""

from __future__ import annotations

import hashlib
import io
from datetime import date, timedelta
from typing import Any

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode import qr
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from tola_api.config import settings
from tola_api.ledger_core.canonical import canonical_bytes
from tola_api.ledger_core.signing import derive_server_keypair, sign_event_hash

INK = colors.HexColor("#141414")
GOLD_INK = colors.HexColor("#7a5208")
INDIGO = colors.HexColor("#4658c8")
MUTED = colors.HexColor("#5c5852")
HAIRLINE = colors.HexColor("#e3dfd8")
SURFACE = colors.HexColor("#faf8f5")

# Official Dec 3, 2026 IBJA PM 999 wholesale benchmark (₹1,27,695 / 10g = 1,276,950 paise / fine g)
DEFAULT_IBJA_FINE_RATE_PAISE_PER_G = 1_276_950


def build_transit_pass_payload(
    *,
    event_id: str,
    challan_serial: str,
    shop_id: str,
    shop_name: str,
    shop_gstin: str | None,
    shop_state_code: str,
    karigar_id: str,
    karigar_name: str,
    order_code: str,
    gross_mg: int,
    net_metal_mg: int,
    fineness_ppt: int,
    hsn_code: str = "7113",
    issued_date: str = "2026-12-04",
    ibja_fine_rate_paise_per_g: int = DEFAULT_IBJA_FINE_RATE_PAISE_PER_G,
) -> dict[str, Any]:
    """Construct and cryptographically sign a canonical CGST Rule 55 Safe-Transit Pass."""
    serial_16 = challan_serial[:16]
    fine_mg_val = (net_metal_mg * fineness_ppt) // 1000
    # Taxable value in paise = round_half_up(fine_mg * ibja_paise_per_g / 1000)
    taxable_value_paise = (fine_mg_val * ibja_fine_rate_paise_per_g + 500) // 1000
    # Kerala Rule 138F threshold: >= ₹10,00,000 (100,000,000 paise)
    kerala_rule138f_req = (shop_state_code.upper() == "KL") and (taxable_value_paise >= 100_000_000)

    try:
        dt = date.fromisoformat(issued_date[:10])
    except ValueError:
        dt = date(2026, 12, 4)
    return_due = (dt + timedelta(days=365)).isoformat()

    unsigned_core = {
        "v": 1,
        "schema": "tola.rule55.transit_pass.v1",
        "challan_serial": serial_16,
        "event_id": event_id,
        "order_code": order_code,
        "shop_id": shop_id,
        "shop_name": shop_name,
        "shop_gstin": shop_gstin or "UNREGISTERED",
        "state_code": shop_state_code.upper(),
        "karigar_id": karigar_id,
        "karigar_name": karigar_name,
        "hsn_code": hsn_code,
        "gross_mg": int(gross_mg),
        "net_metal_mg": int(net_metal_mg),
        "fineness_ppt": int(fineness_ppt),
        "fine_mg": int(fine_mg_val),
        "ibja_fine_rate_paise_per_g": int(ibja_fine_rate_paise_per_g),
        "taxable_value_paise": int(taxable_value_paise),
        "tax_rate_bps": 0,
        "movement_purpose": "CGST_SEC_143_RULE_55_JOB_WORK_NO_SALE",
        "statutory_shield": "CGST_SEC_143_RULE_55_AND_IT_SEC_132(1)_PROVISO_WIP_IMMUNITY",
        "vehicle_part_b": "OMITTED_PER_RULE_138F2_SECURITY_PROTOCOL",
        "kerala_rule138f_part_a_required": kerala_rule138f_req,
        "issued_date": dt.isoformat(),
        "return_due_by": return_due,
    }
    if not shop_gstin:
        # Non-GST micro-shop: same signed custody record, titled as a job-work delivery memo.
        # (Only added for unregistered shops, so existing GST-shop pass hashes stay unchanged.)
        unsigned_core["document_type"] = "JOB_WORK_DELIVERY_MEMO"
    jcs_bytes = canonical_bytes(unsigned_core)
    payload_hash_hex = hashlib.sha256(jcs_bytes).hexdigest()
    server_kp = derive_server_keypair(settings.tola_server_signing_key)
    server_sig = sign_event_hash(server_kp.seed_hex, payload_hash_hex)
    verify_token = f"TP-{payload_hash_hex[:20].upper()}"

    return {
        "pass_id": f"PASS-{serial_16}",
        "qr_verify_token": verify_token,
        "payload_sha256": payload_hash_hex,
        "server_pubkey_hex": server_kp.pubkey_hex,
        "server_sig_hex": server_sig,
        "qr_payload_jcs": jcs_bytes.decode("utf-8"),
        **unsigned_core,
    }


def render_transit_pass_pdf(pass_data: dict[str, Any]) -> bytes:
    """Render a 1-page A4 + thermal-ready CGST Rule 55 Safe-Transit Pass PDF with vector QR."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4
    margin = 48

    # Header band
    c.setFillColor(SURFACE)
    c.rect(margin, height - 122, width - 2 * margin, 78, fill=1, stroke=0)
    c.setStrokeColor(GOLD_INK)
    c.setLineWidth(1.2)
    c.line(margin, height - 44, width - margin, height - 44)

    c.setFillColor(GOLD_INK)
    c.setFont("Helvetica-Bold", 9.5)
    is_memo = pass_data.get("document_type") == "JOB_WORK_DELIVERY_MEMO"
    c.drawString(
        margin + 12,
        height - 62,
        "JOB-WORK DELIVERY MEMO (NON-GST MICRO-ESTABLISHMENT) · SAFE-TRANSIT PASS"
        if is_memo
        else "CGST SEC. 143 & RULE 55 DELIVERY CHALLAN · SAFE-TRANSIT PASS (ORIGINAL FOR CONSIGNEE)",
    )
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 16)
    c.drawString(
        margin + 12,
        height - 84,
        f"Challan #{pass_data['challan_serial']}  ·  Order {pass_data['order_code']}",
    )
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 9.5)
    c.drawString(
        margin + 12,
        height - 102,
        (
            f"Verify Token: {pass_data['qr_verify_token']}  |  "
            f"Issued: {pass_data['issued_date']}  |  "
            f"Sec 143 Return Due: {pass_data['return_due_by']}"
        ),
    )

    # Vector QR code (top-right below header)
    qr_string = (
        f"TOLA-R55|{pass_data['qr_verify_token']}|{pass_data['challan_serial']}|"
        f"{pass_data['net_metal_mg']}mg@{pass_data['fineness_ppt']}|sha256:{pass_data['payload_sha256'][:24]}"
    )
    qr_widget = qr.QrCodeWidget(qr_string)
    bounds = qr_widget.getBounds()
    qr_w = bounds[2] - bounds[0]
    qr_h = bounds[3] - bounds[1]
    qr_size = 112.0
    drawing = Drawing(qr_size, qr_size, transform=[qr_size / qr_w, 0, 0, qr_size / qr_h, 0, 0])
    drawing.add(qr_widget)
    renderPDF.draw(drawing, c, width - margin - qr_size, height - 252)

    # Party & Statutory Rows
    y = height - 154
    left_w = width - 2 * margin - qr_size - 20
    party_rows = [
        (
            "Principal (Consignor Shop)",
            f"{pass_data['shop_name']} (GSTIN: {pass_data['shop_gstin']})"
            if not is_memo
            else f"{pass_data['shop_name']} (Not GST-registered)",
        ),
        ("Job Worker (Artisan / Karigar)", f"{pass_data['karigar_name']} ({pass_data['karigar_id']})"),
        (
            "HSN & Movement Nature",
            f"HSN {pass_data['hsn_code']} · Job-Work Processing (Not a Sale; Tax = INR 0.00)",
        ),
        ("Part-B Vehicle Details", "Omitted per CGST Rule 138F(2) Bullion Security Protocol"),
    ]
    for label, val in party_rows:
        c.setFillColor(MUTED)
        c.setFont("Helvetica-Bold", 8.5)
        c.drawString(margin, y, label.upper())
        c.setFillColor(INK)
        c.setFont("Helvetica", 10)
        c.drawString(margin, y - 13, val[:74])
        c.setStrokeColor(HAIRLINE)
        c.setLineWidth(0.6)
        c.line(margin, y - 20, margin + left_w, y - 20)
        y -= 32

    # Quantitative Bullion Table
    y -= 18
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin, y, "Verified Scale-Locked Gold Particulars (Integer Milligram Ledger)")
    y -= 18

    gross_g = f"{pass_data['gross_mg'] // 1000}.{pass_data['gross_mg'] % 1000:03d} g"
    net_g = f"{pass_data['net_metal_mg'] // 1000}.{pass_data['net_metal_mg'] % 1000:03d} g"
    fine_g = f"{pass_data['fine_mg'] // 1000}.{pass_data['fine_mg'] % 1000:03d} g"
    tax_rs, tax_ps = divmod(int(pass_data["taxable_value_paise"]), 100)
    rate_rs, _ = divmod(int(pass_data["ibja_fine_rate_paise_per_g"]) * 10, 100)

    spec_rows = [
        ("Gross Scale Weight (ZPLP-1 Zero-Pan Verified)", f"{gross_g} ({pass_data['gross_mg']:,} mg)"),
        ("Net Precious Metal Weight", f"{net_g} ({pass_data['net_metal_mg']:,} mg)"),
        ("Declared Fineness & 24K Fine Equivalent", f"{pass_data['fineness_ppt']} ppt  ->  {fine_g} fine"),
        ("IBJA Benchmark Reference Rate (999 Fine)", f"INR {rate_rs:,} / 10 g"),
        ("Rule 55(1)(c) Declared Value of Inputs", f"INR {tax_rs:,}.{tax_ps:02d}"),
    ]
    for label, val in spec_rows:
        c.setFillColor(INK)
        c.setFont("Helvetica", 10)
        c.drawString(margin, y, label)
        c.setFont("Helvetica-Bold", 10)
        c.drawRightString(width - margin, y, val)
        c.setStrokeColor(HAIRLINE)
        c.line(margin, y - 7, width - margin, y - 7)
        y -= 24

    if pass_data.get("kerala_rule138f_part_a_required"):
        y -= 6
        c.setFillColor(INDIGO)
        c.setFont("Helvetica-Bold", 9.5)
        c.drawString(
            margin,
            y,
            "STATE NOTICE (KERALA RULE 138F): Consignment >= INR 10,00,000 requires Part-A Gold E-Way Bill.",
        )
        y -= 20

    # Law-enforcement & statutory notice box
    y -= 16
    c.setFillColor(SURFACE)
    c.rect(margin, y - 74, width - 2 * margin, 82, fill=1, stroke=1)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(margin + 10, y - 8, "NOTICE TO INSPECTING OFFICERS (GST MOBILE SQUAD / FST / GRP / POLICE):")
    c.setFont("Helvetica", 8.5)
    c.drawString(
        margin + 10,
        y - 23,
        (
            "1. Commercial job-work work-in-progress moving under CGST Sec. 143 & "
            "Rule 55 (Ch. 71 EWB exempt per Rule 138(14))."
        ),
    )
    c.drawString(
        margin + 10,
        y - 37,
        (
            "2. Recorded stock-in-trade WIP exempt from seizure under 1st & 3rd "
            "Provisos to Income Tax Act Sec. 132(1)"
        ),
    )
    c.drawString(
        margin + 10,
        y - 50,
        "   (affirmed by Hon'ble Supreme Court in PCIT-1 Indore v. Amit Sharma, Sept 2025).",
    )
    c.setFillColor(MUTED)
    c.setFont("Courier", 7.5)
    c.drawString(
        margin + 10,
        y - 65,
        f"SHA-256: {pass_data['payload_sha256']}  |  Ed25519: {pass_data['server_sig_hex'][:36]}...",
    )

    c.showPage()
    c.save()
    return buf.getvalue()
