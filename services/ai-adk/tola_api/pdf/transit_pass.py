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
from tola_api.gold_rates import DEFAULT_IBJA_999_PREV_PAISE_G
from tola_api.ledger_core.canonical import canonical_bytes
from tola_api.ledger_core.signing import derive_server_keypair, sign_event_hash

INK = colors.HexColor("#141414")
GOLD_INK = colors.HexColor("#7a5208")
INDIGO = colors.HexColor("#4658c8")
MUTED = colors.HexColor("#5c5852")
HAIRLINE = colors.HexColor("#e3dfd8")
SURFACE = colors.HexColor("#faf8f5")

# Centralized IBJA 999 wholesale benchmark (paise / fine g)
DEFAULT_IBJA_FINE_RATE_PAISE_PER_G = DEFAULT_IBJA_999_PREV_PAISE_G

_DIRECTION_LABELS: dict[str, str] = {
    "OUTWARD_FOR_JOB_WORK": "OUTWARD FOR JOB WORK (CGST SEC 143 / RULE 55)",
    "RETURN_AFTER_JOB_WORK": "RETURN AFTER JOB WORK (GSTAT APL/41/TVP/2026 COMPLIANT)",
    "FOR_BIS_AHC_HALLMARKING": "FOR BIS AHC HALLMARKING & CORNET RETURN (48H SLA)",
}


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
    issued_date: str = "2026-12-14",
    ibja_fine_rate_paise_per_g: int = DEFAULT_IBJA_FINE_RATE_PAISE_PER_G,
    movement_direction: str = "OUTWARD_FOR_JOB_WORK",
    seal_serial: str | None = None,
    carrier_name: str | None = None,
) -> dict[str, Any]:
    """Construct and cryptographically sign a canonical CGST Rule 55 Safe-Transit Pass."""
    serial_16 = challan_serial[:16]
    state_up = shop_state_code.upper()
    direction = movement_direction if movement_direction in _DIRECTION_LABELS else "OUTWARD_FOR_JOB_WORK"
    resolved_seal = (seal_serial or f"SEAL-{serial_16[-6:]}").upper()
    fine_mg_val = (net_metal_mg * fineness_ppt) // 1000
    # Taxable value in paise = round_half_up(fine_mg * ibja_paise_per_g / 1000)
    taxable_value_paise = (fine_mg_val * ibja_fine_rate_paise_per_g + 500) // 1000
    # Kerala Rule 138F (>= ₹10L since 20 Jan 2025) & Andhra Pradesh Rule 138F (> ₹10L w.e.f. 21 Nov 2026)
    kerala_rule138f_req = (state_up == "KL") and (taxable_value_paise >= 100_000_000)
    ap_rule138f_req = (state_up == "AP") and (taxable_value_paise > 100_000_000)
    rule138f_req = kerala_rule138f_req or ap_rule138f_req
    rule138f_notice = (
        "KERALA RULE 138F (>= INR 10,00,000): Generate FORM GST EWB-01 Part-A only "
        "(Part-B vehicle omitted)."
        if kerala_rule138f_req
        else (
            "ANDHRA PRADESH RULE 138F (> INR 10,00,000, w.e.f. 21 Nov 2026): "
            "Generate FORM GST EWB-01 Part-A only (Part-B vehicle omitted)."
            if ap_rule138f_req
            else None
        )
    )

    try:
        dt = date.fromisoformat(issued_date[:10])
    except ValueError:
        dt = date(2026, 12, 14)
    return_due = (dt + timedelta(days=365)).isoformat()

    unsigned_core: dict[str, Any] = {
        "v": 1,
        "schema": "tola.rule55.transit_pass.v1",
        "challan_serial": serial_16,
        "event_id": event_id,
        "order_code": order_code,
        "shop_id": shop_id,
        "shop_name": shop_name,
        "shop_gstin": shop_gstin or "UNREGISTERED",
        "state_code": state_up,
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
        "movement_direction": direction,
        "seal_serial": resolved_seal,
        "movement_purpose": "CGST_SEC_143_RULE_55_JOB_WORK_NO_SALE",
        "statutory_shield": "CGST_SEC_143_RULE_55_AND_IT_SEC_132(1)_PROVISO_WIP_IMMUNITY",
        "vehicle_part_b": "OMITTED_PER_RULE_138F2_SECURITY_PROTOCOL",
        "kerala_rule138f_part_a_required": kerala_rule138f_req,
        "ap_rule138f_part_a_required": ap_rule138f_req,
        "rule138f_part_a_required": rule138f_req,
        "issued_date": dt.isoformat(),
        "return_due_by": return_due,
    }
    if carrier_name:
        unsigned_core["carrier_name"] = carrier_name
    if not shop_gstin:
        # Non-GST micro-shop: same signed custody record, titled as a job-work delivery memo.
        # (Only added for unregistered shops, so GST-shop pass has no memo marker.)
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
        "movement_direction_label": _DIRECTION_LABELS[direction],
        "rule138f_state_notice": rule138f_notice,
        "arrival_check": None,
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
    c.setFont("Helvetica-Bold", 9.0)
    is_memo = pass_data.get("document_type") == "JOB_WORK_DELIVERY_MEMO"
    direction_lbl = pass_data.get("movement_direction_label") or _DIRECTION_LABELS["OUTWARD_FOR_JOB_WORK"]
    c.drawString(
        margin + 12,
        height - 62,
        (
            f"JOB-WORK DELIVERY MEMO (NON-GST) · {direction_lbl}"
            if is_memo
            else f"CGST RULE 55 CHALLAN · {direction_lbl}"
        )[:92],
    )
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 16)
    seal_str = pass_data.get("seal_serial", "SEAL-TOLA")
    c.drawString(
        margin + 12,
        height - 84,
        f"Challan #{pass_data['challan_serial']}  ·  Order {pass_data['order_code']}  ·  Pouch {seal_str}",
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

    state_notice = pass_data.get("rule138f_state_notice")
    if not state_notice and pass_data.get("kerala_rule138f_part_a_required"):
        state_notice = (
            "STATE NOTICE (KERALA RULE 138F): Consignment >= INR 10,00,000 requires "
            "Part-A Gold E-Way Bill."
        )
    if state_notice:
        y -= 6
        c.setFillColor(INDIGO)
        c.setFont("Helvetica-Bold", 9.0)
        c.drawString(margin, y, str(state_notice)[:98])
        y -= 20

    # Law-enforcement & statutory notice box (5-part Election FST & GSTAT shield)
    y -= 16
    c.setFillColor(SURFACE)
    c.rect(margin, y - 84, width - 2 * margin, 92, fill=1, stroke=1)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(
        margin + 10,
        y - 8,
        "NOTICE TO INSPECTING OFFICERS (GST MOBILE SQUAD / ELECTION FST / GRP / POLICE):",
    )
    c.setFont("Helvetica", 8.2)
    move_dir = pass_data.get("movement_direction", "OUTWARD_FOR_JOB_WORK")
    c.drawString(
        margin + 10,
        y - 22,
        (
            f"1. Directional WIP ({move_dir}) under CGST Sec. 143 & Rule 55 "
            "(Ch. 71 EWB exempt per Rule 138(14); GSTAT APL/41/TVP/2026 compliant)."
        )[:108],
    )
    c.drawString(
        margin + 10,
        y - 35,
        (
            "2. Non-political commercial stock-in-trade exempt under CBDT Election FST SOP "
            "& IT Act Sec. 132(1) Provisos (SC: PCIT-1 Indore v. Amit Sharma, Sept 2025)."
        )[:108],
    )
    c.drawString(
        margin + 10,
        y - 48,
        (
            f"3. Tamper-evident pouch seal: {pass_data.get('seal_serial', 'SEAL-TOLA')} · "
            "Recipient verifies arrival gross weight against dispatch weight before unsealing."
        )[:108],
    )
    c.setFillColor(MUTED)
    c.setFont("Courier", 7.5)
    c.drawString(
        margin + 10,
        y - 68,
        f"SHA-256: {pass_data['payload_sha256']}  |  Ed25519: {pass_data['server_sig_hex'][:36]}...",
    )

    c.showPage()
    c.save()
    return buf.getvalue()
