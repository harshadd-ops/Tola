"""Generate the 2-page A4 GST job-work draft for the CA (Rule 55 challan + SAC 9988 or Sec 9(4) voucher).

Page 1 is the Rule 55 delivery challan for gold movement (incl. HSN 7108/7113, GSTINs, Rule 55(1)(c)
taxable value, and Sec 143 1-year return deadline). Page 2 is either the karigar's Rule 46 SAC 9988
5% tax invoice (when GST-registered) or an Unregistered Artisan Payment Voucher (0% GST, Sec 9(4)
exempt / no automatic RCM) with kharchi advance and Sec 194C TDS deductions.
"""

from __future__ import annotations

import io

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

INK = colors.HexColor("#1c1714")
INK_3 = colors.HexColor("#7a716b")
HAIRLINE = colors.HexColor("#e4ddd5")
FLAG = colors.HexColor("#99332a")
MARGIN = 56


def _grams(mg: int) -> str:
    sign = "-" if mg < 0 else ""
    abs_mg = abs(mg)
    return f"{sign}{abs_mg // 1000}.{abs_mg % 1000:03d} g"


def _inr(paise: int) -> str:
    sign = "-" if paise < 0 else ""
    rupees, p = divmod(abs(paise), 100)
    return f"{sign}INR {rupees:,}.{p:02d}"


def _frame(
    c: canvas.Canvas,
    page: int,
    title: str,
    subtitle: str,
    *,
    non_gst_shop: bool = False,
) -> float:
    """Watermark, header and footer for one page; returns the y where content starts."""
    width, height = A4
    c.saveState()
    c.setFillColor(FLAG)
    c.setFillAlpha(0.08)
    c.setFont("Helvetica-Bold", 48 if non_gst_shop else 54)
    c.translate(width / 2, height / 2)
    c.rotate(35)
    c.drawCentredString(
        0,
        0,
        "DRAFT · Non-GST job-work memo." if non_gst_shop else "DRAFT, for your CA. Not filed.",
    )
    c.restoreState()

    c.setFillColor(FLAG)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(
        MARGIN,
        height - 48,
        "DRAFT, FOR YOUR RECORDS. NON-GST SHOP." if non_gst_shop else "DRAFT, FOR YOUR CA. NOT FILED.",
    )
    c.setFillColor(INK_3)
    c.setFont("Helvetica", 9)
    c.drawRightString(width - MARGIN, height - 48, f"Page {page} of 2")
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 17)
    c.drawString(MARGIN, height - 80, title)
    c.setFillColor(INK_3)
    c.setFont("Helvetica", 10)
    c.drawString(MARGIN, height - 98, subtitle)
    c.setStrokeColor(HAIRLINE)
    c.line(MARGIN, height - 112, width - MARGIN, height - 112)

    c.setFont("Helvetica-Oblique", 8.5)
    c.drawString(
        MARGIN,
        40,
        (
            "Drafted by Tola from the dual-signed ledger. Principal shop is not GST-registered; "
            "not a Rule 55 challan or GSTN filing."
            if non_gst_shop
            else "Drafted by Tola from the dual-signed ledger. Not an e-invoice, not a GSTN filing. "
            "Codes, ITC-04 period and TDS rates are for the CA to confirm."
        ),
    )
    return height - 140


def _rows(c: canvas.Canvas, y: float, rows: list[tuple[str, str]], bold_last: bool = False) -> float:
    width, _ = A4
    for i, (label, value) in enumerate(rows):
        last = bold_last and i == len(rows) - 1
        c.setFillColor(INK)
        c.setFont("Helvetica-Bold" if last else "Helvetica", 10)
        c.drawString(MARGIN, y, label)
        c.drawRightString(width - MARGIN, y, value)
        c.setStrokeColor(HAIRLINE)
        c.line(MARGIN, y - 7, width - MARGIN, y - 7)
        y -= 24
    return y


def _parties(
    c: canvas.Canvas,
    y: float,
    shop_name: str,
    jeweller_name: str,
    shop_gstin: str | None,
    karigar_name: str,
    karigar_gst_registered: bool,
    karigar_gstin: str | None,
    ref: str,
) -> float:
    c.setFillColor(INK_3)
    c.setFont("Helvetica", 9)
    c.drawString(MARGIN, y, "PRINCIPAL (JEWELLER)")
    c.drawString(MARGIN + 255, y, "JOB WORKER (KARIGAR)")
    c.setFillColor(INK)
    c.setFont("Helvetica", 10)
    c.drawString(MARGIN, y - 15, shop_name)
    c.drawString(
        MARGIN,
        y - 29,
        f"{jeweller_name} · GSTIN {shop_gstin}" if shop_gstin else f"{jeweller_name} · Not GST-registered",
    )
    c.drawString(MARGIN + 255, y - 15, karigar_name)
    k_tax_line = (
        f"GST-registered · {karigar_gstin or 'GSTIN on file'}"
        if karigar_gst_registered
        else "Unregistered (< Rs 20L; no RCM u/s 9(4))"
    )
    c.drawString(MARGIN + 255, y - 29, k_tax_line)
    c.setFillColor(INK_3)
    c.setFont("Helvetica", 9)
    c.drawString(MARGIN, y - 49, ref)
    return y - 76


def render_gst_draft_pdf(
    *,
    settlement_id: str,
    order_code: str,
    shop_name: str,
    jeweller_name: str,
    karigar_name: str,
    issued_gross_mg: int,
    returned_gross_mg: int,
    purity_text: str,
    purity_fineness: int,
    carry_forward_mg: int,
    carry_forward_fine_mg: int,
    labour_amount_paise: int,
    gst_paise: int,
    total_invoice_paise: int,
    payment_intent_id: str,
    shop_gstin: str | None = "29AABCS1429B1Z5",
    karigar_gst_registered: bool = True,
    karigar_gstin: str | None = None,
    goods_description: str = "Gold for job-work ornament",
    challan_serial: str | None = None,
    period_start: str = "2026-10-12",
    period_end: str = "2026-10-18",
    kharchi_deduction_paise: int = 0,
    tds_paise: int = 0,
    net_upi_payable_paise: int | None = None,
    gold_24k_inr_per_g: int = 14904,
    issued_fine_mg: int | None = None,
) -> bytes:
    """Render the Rule 55 challan / non-GST memo (page 1) and labour invoice or voucher (page 2)."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4, pageCompression=0)
    clean_gstin = (shop_gstin or "").strip() or None
    non_gst_shop = clean_gstin is None
    is_mixed_purity = "+" in purity_text
    c.setTitle(
        f"Tola job-work memo draft - {order_code} ({settlement_id})"
        if non_gst_shop
        else f"Tola GST job-work draft - {order_code} ({settlement_id})"
    )

    serial = challan_serial or (
        f"MEMO-2026-{settlement_id[-4:]}" if non_gst_shop else f"CH-2026-{settlement_id[-4:]}"
    )
    ref_prefix = "Memo" if non_gst_shop else "Challan"
    ref = f"{ref_prefix} {serial} · Order {order_code} · Period {period_start} to {period_end}"
    if issued_fine_mg is not None:
        gold_value_paise = (issued_fine_mg * gold_24k_inr_per_g * 100 + 500) // 1000
    else:
        gold_value_paise = (
            issued_gross_mg * purity_fineness * gold_24k_inr_per_g * 100 + 500_000
        ) // 1_000_000
    net_pay = (
        net_upi_payable_paise
        if net_upi_payable_paise is not None
        else max(0, total_invoice_paise - kharchi_deduction_paise - tds_paise)
    )
    wastage_mg = issued_gross_mg - returned_gross_mg - carry_forward_mg

    if non_gst_shop:
        p1_title = "Job-work delivery memo (non-GST shop)"
        p1_subtitle = (
            "Non-GST principal shop · Signed custody memo (no Rule 55 / ITC-04) · Mixed-purity fine gold"
            if is_mixed_purity
            else (
                "Principal shop is not GST-registered; signed custody record "
                "(no CGST Rule 55 / ITC-04 filing)"
            )
        )
        p1_head = [
            ("Memo Serial & Location", f"{serial} · Karnataka"),
            ("Goods description", goods_description),
            ("Movement nature", "Job-work processing (non-GST shop; not a sale)"),
        ]
    else:
        p1_title = "Delivery challan for job work"
        p1_subtitle = (
            "CGST Act s.143 & Rule 55: job-work inputs · Mixed-purity per-order fine gold"
            if is_mixed_purity
            else "CGST Act s.143 & Rule 55: inputs dispatched for job work (ITC-04 annual / half-yearly)"
        )
        p1_head = [
            ("Challan Serial & Place of Supply", f"{serial} · Karnataka (29)"),
            ("Goods description", goods_description),
            ("HSN Outward / Return (CA to confirm)", "7108 (Unwrought) -> 7113 (Article)"),
        ]

    if is_mixed_purity:
        fine_suffix = f" ({_grams(issued_fine_mg)} fine)" if issued_fine_mg is not None else ""
        purity_rows = [
            ("Purity mix (per-order fine gold)", f"{purity_text}{fine_suffix}"),
            (
                "Est. Gold Value (per-order fine)"
                if non_gst_shop
                else "Taxable Value (Rule 55(1)(c), per-order fine)",
                _inr(gold_value_paise),
            ),
        ]
    else:
        purity_rows = [
            (
                "Purity declared & Est. Gold Value"
                if non_gst_shop
                else "Purity declared & Taxable Value (Rule 55(1)(c))",
                f"{purity_text} · {_inr(gold_value_paise)}",
            ),
        ]

    p1_rows = [
        *p1_head,
        *purity_rows,
        (f"Issued to job worker ({period_start}, from scale)", _grams(issued_gross_mg)),
        (f"Received back ({period_end}: piece + scrap)", _grams(returned_gross_mg)),
        ("Wastage agreed by both, incl. rework", _grams(wastage_mg)),
        (
            "Carried on account (metal balance)"
            if non_gst_shop
            else "Sec 143 1-yr return due / Carried on account",
            f"{_grams(carry_forward_mg)} ({_grams(carry_forward_fine_mg)} fine)"
            if non_gst_shop
            else f"1 yr window · {_grams(carry_forward_mg)} ({_grams(carry_forward_fine_mg)} fine)",
        ),
    ]

    y = _frame(c, 1, p1_title, p1_subtitle, non_gst_shop=non_gst_shop)
    y = _parties(
        c,
        y,
        shop_name,
        jeweller_name,
        clean_gstin,
        karigar_name,
        karigar_gst_registered,
        karigar_gstin,
        ref,
    )
    y = _rows(c, y, p1_rows)
    c.setFillColor(INK_3)
    c.setFont("Helvetica", 9)
    c.drawString(MARGIN, y - 6, "Every figure above is a line both parties signed on the Tola ledger.")
    c.showPage()

    # Page 2: Registered Tax Invoice (SAC 9988 5%) OR Unregistered Job-Work Payment Voucher (0% GST).
    if karigar_gst_registered:
        p2_title = "Labour invoice for job work (Rule 46)"
        p2_sub = "Making charges for job work on page 1, SAC 9988 (5% GST)"
        p2_rows = [
            ("SAC (CA to confirm)", "9988 (Job work on Ch. 71 jewellery)"),
            (f"Making charges, order {order_code} (taxable value)", _inr(labour_amount_paise)),
            ("CGST 2.5%", _inr(gst_paise // 2)),
            ("SGST 2.5%", _inr(gst_paise - (gst_paise // 2))),
            ("Gross invoice value", _inr(total_invoice_paise)),
        ]
    else:
        p2_title = "Unregistered artisan payment voucher"
        p2_sub = "Karigar below GST threshold; 0% GST, no Sec 9(4) RCM applicable"
        p2_rows = [
            ("SAC reference (CA to confirm)", "9988 · Unregistered job worker"),
            (f"Making charges, order {order_code}", _inr(labour_amount_paise)),
            ("GST (Sec 9(4) exempt for unregistered karigar)", _inr(0)),
            ("Gross payable before advances", _inr(total_invoice_paise)),
        ]

    if kharchi_deduction_paise > 0:
        p2_rows.append(("Less: Kharchi cash advances already paid", _inr(-kharchi_deduction_paise)))
    if tds_paise > 0:
        p2_rows.append(("Less: Income Tax TDS u/s 194C", _inr(-tds_paise)))
    p2_rows.append(("Net UPI payable to job worker", _inr(net_pay)))

    y = _frame(c, 2, p2_title, p2_sub, non_gst_shop=non_gst_shop)
    y = _parties(
        c,
        y,
        shop_name,
        jeweller_name,
        clean_gstin,
        karigar_name,
        karigar_gst_registered,
        karigar_gstin,
        ref,
    )
    y = _rows(c, y, p2_rows, bold_last=True)
    c.setFillColor(INK_3)
    c.setFont("Helvetica", 9)
    c.drawString(
        MARGIN,
        y - 6,
        f"Payment: UPI intent {payment_intent_id}, simulated in this demo. No money moved.",
    )
    c.showPage()
    c.save()
    return buf.getvalue()
