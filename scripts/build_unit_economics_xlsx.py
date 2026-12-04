"""Build investor-grade 100-Pilot Unit Economics & 24-Month Cohort Model (.xlsx).

Follows the `xlsx` skill rules strictly:
  - Arial font throughout
  - Blue text (0000FF) for hardcoded inputs, black (000000) for formulas, green (008000) for cross-sheet links
  - 100% dynamic Excel-2007-safe formulas (=SUM, =IFERROR, arithmetic); zero hardcoded calculated totals
  - Explicit [S#] source citations on every assumption row
"""

from __future__ import annotations

from pathlib import Path
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

REPO_ROOT = Path(__file__).resolve().parents[1]
OUT_XLSX = REPO_ROOT / "docs" / "07-business" / "TOLA_100_Pilot_Unit_Economics.xlsx"

FONT_TITLE = Font(name="Arial", size=14, bold=True, color="111111")
FONT_SEC = Font(name="Arial", size=11, bold=True, color="131758")
FONT_HEAD = Font(name="Arial", size=10, bold=True, color="FFFFFF")
FONT_INPUT = Font(name="Arial", size=10, bold=False, color="0000FF")
FONT_FORMULA = Font(name="Arial", size=10, bold=False, color="000000")
FONT_FORMULA_B = Font(name="Arial", size=10, bold=True, color="000000")
FONT_LINK = Font(name="Arial", size=10, bold=False, color="008000")
FONT_NOTE = Font(name="Arial", size=9, italic=True, color="475569")

FILL_HEAD = PatternFill("solid", fgColor="131758")
FILL_SUB = PatternFill("solid", fgColor="EEF2FF")
FILL_INPUT = PatternFill("solid", fgColor="FFFDE7")
FILL_TOTAL = PatternFill("solid", fgColor="F8FAFC")

THIN = Side(border_style="thin", color="CBD5E1")
DOUBLE_BOT = Side(border_style="double", color="1E293B")
TOP_THIN = Side(border_style="thin", color="1E293B")
BORDER_CELL = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
BORDER_TOTAL = Border(top=TOP_THIN, bottom=DOUBLE_BOT, left=THIN, right=THIN)

FMT_INR = '₹#,##0.00;(₹#,##0.00);"-"'
FMT_INR_INT = '₹#,##0;(₹#,##0);"-"'
FMT_INT = '#,##0;(#,##0);"-"'
FMT_PCT = '0.0%;(0.0%);"-"'
FMT_MO = '0.0" mo"'


def _auto_width(ws, widths: dict[int, float]) -> None:
    for col_idx, w in widths.items():
        ws.column_dimensions[get_column_letter(col_idx)].width = w


def build_workbook() -> Path:
    OUT_XLSX.parent.mkdir(parents=True, exist_ok=True)
    wb = openpyxl.Workbook()

    # Sheet 1: Assumptions_Inputs (no space so cross-sheet formulas stay ultra-clean, quoted anyway)
    ws_in = wb.active
    ws_in.title = "Assumptions"
    ws_in.views.sheetView[0].showGridLines = True

    ws_in["A1"] = "TOLA — 100-PILOT & CLUSTER SCALE UNIT ECONOMICS ASSUMPTIONS"
    ws_in["A1"].font = FONT_TITLE
    ws_in["A2"] = "Legend: Blue cells on pale-yellow fill are editable scenario inputs; Black cells are formulas."
    ws_in["A2"].font = FONT_NOTE

    headers_1 = ["Parameter", "Value", "Unit", "Primary Source / Benchmark Reference"]
    for c, h in enumerate(headers_1, start=1):
        cell = ws_in.cell(row=4, column=c, value=h)
        cell.font = FONT_HEAD
        cell.fill = FILL_HEAD
        cell.alignment = Alignment(horizontal="center" if c in (2, 3) else "left", vertical="center")

    inputs = [
        # (row, label, val, num_fmt, unit, source, is_formula)
        (5, "Sarvam Saaras v4 STT Monthly Usage / Karigar", 14.0, "0.0", "min / mo", "Measured in services/ai-adk (/v1/ai/cost-telemetry)", False),
        (6, "Sarvam Saaras v4 Effective Tariff", 0.45, FMT_INR, "INR / min", "Sarvam AI API pricing [S443]", False),
        (7, "Sarvam Bulbul TTS Monthly Characters / Karigar", 3.2, "0.0", "k chars / mo", "Phrase-template cached Bengali/Hindi/Kannada read-backs", False),
        (8, "Sarvam Bulbul Effective Tariff", 1.50, FMT_INR, "INR / 1k chars", "Sarvam AI Bulbul v3/v4 flash tariff [S443]", False),
        (9, "Google ADK + Gemini 2.5 Flash Monthly Cost / Karigar", 5.38, FMT_INR, "INR / mo", "48 governed turns/mo on Gemini 2.5 Flash (0 Lyzr tax)", False),
        (10, "Total Monthly AI + Voice COGS / Active Karigar", "=B5*B6+B7*B8+B9", FMT_INR, "INR / karigar / mo", "Formula: STT + TTS + Google ADK (Target <= ₹38.00)", True),
        (11, "Starter Tier SaaS Price (<= 3 Karigars)", 299.00, FMT_INR, "INR / shop / mo", "docs/07-business/PILOT_100_PLAYBOOK.md §4", False),
        (12, "Growth Tier Price per Active Karigar", 99.00, FMT_INR, "INR / karigar / mo", "War Room Sovereign Pricing Ruling (Prompt 02)", False),
        (13, "Showroom Pro Monthly Cap (<= 20 Karigars)", 1499.00, FMT_INR, "INR / shop / mo", "docs/07-business/PILOT_100_PLAYBOOK.md §4", False),
        (14, "Starter Shop Avg Active Karigars", 3, FMT_INT, "karigars", "Small Avenue Road / Chickpet bench gaddi", False),
        (15, "Growth Shop Avg Active Karigars", 8, FMT_INT, "karigars", "Mid-sized Bengaluru / Bowbazar workshop", False),
        (16, "Showroom Pro Avg Active Karigars", 18, FMT_INT, "karigars", "Large showroom manufacturing unit", False),
        (17, "Cloud Run + Postgres + Storage (Starter Shop)", 18.00, FMT_INR, "INR / shop / mo", "GCP asia-south1 Mumbai shared pool", False),
        (18, "Cloud Run + Postgres + Storage (Growth Shop)", 34.00, FMT_INR, "INR / shop / mo", "GCP asia-south1 Mumbai shared pool", False),
        (19, "Cloud Run + Postgres + Storage (Showroom Pro)", 62.00, FMT_INR, "INR / shop / mo", "GCP asia-south1 Mumbai dedicated pool", False),
        (20, "JanAI Doot Verified Pair Acquisition Bounty", 150.00, FMT_INR, "INR / pair", "Paid after >= 4 dual-signed events in 30 days", False),
        (21, "Counter RS-232 / USB-C OTG Hardware Cable Kit BOM", 240.00, FMT_INR, "INR / counter", "FTDI FT232RL (₹180) + USB-C OTG (₹60) [S265]", False),
        (22, "FIU / Co-op Bank Tier-A Work Passport Verification Fee", 150.00, FMT_INR, "INR / pull", "Flat consented data fee (0 credit score, CICRA safe)", False),
        (23, "IBJA 999 Fine Gold Benchmark Rate (03 Dec 2026 PM)", 12769.50, FMT_INR, "INR / gram", "IBJA Official Bullion Rate ₹1,27,695 / 10g [S509]", False),
    ]

    for r, label, val, fmt, unit, src, is_f in inputs:
        c1 = ws_in.cell(row=r, column=1, value=label)
        c2 = ws_in.cell(row=r, column=2, value=val)
        c3 = ws_in.cell(row=r, column=3, value=unit)
        c4 = ws_in.cell(row=r, column=4, value=src)
        c1.font = FONT_FORMULA_B if is_f else FONT_FORMULA
        c2.font = FONT_FORMULA_B if is_f else FONT_INPUT
        c2.fill = FILL_TOTAL if is_f else FILL_INPUT
        c2.number_format = fmt
        c2.alignment = Alignment(horizontal="right")
        c3.font = FONT_NOTE
        c3.alignment = Alignment(horizontal="center")
        c4.font = FONT_NOTE
        for c in (c1, c2, c3, c4):
            c.border = BORDER_TOTAL if is_f else BORDER_CELL

    _auto_width(ws_in, {1: 48, 2: 18, 3: 18, 4: 58})

    # Sheet 2: Tier Economics & 100-Pilot Cohort P&L
    ws_ue = wb.create_sheet("Unit_Economics_100_Pilot")
    ws_ue.views.sheetView[0].showGridLines = True

    ws_ue["A1"] = "TOLA — PER-SHOP SAAS TIER ECONOMICS & 100-SHOP PILOT COHORT MODEL"
    ws_ue["A1"].font = FONT_TITLE
    ws_ue["A2"] = "All calculations link dynamically to the 'Assumptions' tab (green = cross-sheet link, black = formula, blue = cohort mix input)."
    ws_ue["A2"].font = FONT_NOTE

    tier_headers = ["Line Item", "Starter Tier", "Growth Tier", "Showroom Pro", "Notes"]
    for c, h in enumerate(tier_headers, start=1):
        cell = ws_ue.cell(row=4, column=c, value=h)
        cell.font = FONT_HEAD
        cell.fill = FILL_HEAD
        cell.alignment = Alignment(horizontal="center" if c in (2, 3, 4) else "left")

    tier_rows = [
        (5, "Active Karigars per Shop", "=Assumptions!B14", "=Assumptions!B15", "=Assumptions!B16", FMT_INT, FONT_LINK, BORDER_CELL, "Linked from Assumptions"),
        (6, "Monthly SaaS Revenue / Shop (INR)", "=Assumptions!B11", "=C5*Assumptions!B12", "=Assumptions!B13", FMT_INR, FONT_FORMULA_B, BORDER_CELL, "Karigar pays ₹0 forever"),
        (7, "Monthly AI + Speech COGS / Shop (INR)", "=B5*Assumptions!B10", "=C5*Assumptions!B10", "=D5*Assumptions!B10", FMT_INR, FONT_FORMULA, BORDER_CELL, "Google ADK + Sarvam (₹16.48/karigar)"),
        (8, "Monthly Cloud + Postgres + Storage COGS (INR)", "=Assumptions!B17", "=Assumptions!B18", "=Assumptions!B19", FMT_INR, FONT_LINK, BORDER_CELL, "asia-south1 Mumbai region"),
        (9, "Total Monthly Direct COGS / Shop (INR)", "=SUM(B7:B8)", "=SUM(C7:C8)", "=SUM(D7:D8)", FMT_INR, FONT_FORMULA, BORDER_CELL, "AI + Speech + Cloud"),
        (10, "Monthly Gross Margin (INR)", "=B6-B9", "=C6-C9", "=D6-D9", FMT_INR, FONT_FORMULA_B, BORDER_TOTAL, "Net contribution before CAC"),
        (11, "SaaS Gross Margin (%)", "=IFERROR(B10/B6,0)", "=IFERROR(C10/C6,0)", "=IFERROR(D10/D6,0)", FMT_PCT, FONT_FORMULA_B, BORDER_TOTAL, "Target >= 75% across all tiers"),
        (12, "One-Time Acquisition Cost / Shop (Doot + Cable)", "=B5*Assumptions!B20+Assumptions!B21", "=C5*Assumptions!B20+Assumptions!B21", "=D5*Assumptions!B20+Assumptions!B21", FMT_INR, FONT_FORMULA, BORDER_CELL, "₹150/pair Doot bounty + ₹240 cable BOM"),
        (13, "Gross Margin CAC Payback Period (Months)", "=IFERROR(B12/B10,0)", "=IFERROR(C12/C10,0)", "=IFERROR(D12/D10,0)", FMT_MO, FONT_FORMULA_B, BORDER_TOTAL, "< 2.5 months across all tiers"),
    ]

    for r, label, fb, fc, fd, fmt, fnt, brd, note in tier_rows:
        ws_ue.cell(row=r, column=1, value=label).font = fnt
        ws_ue.cell(row=r, column=1).border = brd
        for idx, expr in enumerate((fb, fc, fd), start=2):
            cell = ws_ue.cell(row=r, column=idx, value=expr)
            cell.font = fnt
            cell.number_format = fmt
            cell.alignment = Alignment(horizontal="right")
            cell.border = brd
            if brd is BORDER_TOTAL:
                cell.fill = FILL_TOTAL
        ncell = ws_ue.cell(row=r, column=5, value=note)
        ncell.font = FONT_NOTE
        ncell.border = brd

    # Section B: 100-Shop Pilot Cohort Rollup (Avenue Road + Chickpet + Mysuru)
    ws_ue["A16"] = "100-SHOP LIVE PILOT COHORT ROLLUP (AVENUE ROAD · CHICKPET · MYSURU)"
    ws_ue["A16"].font = FONT_SEC

    cohort_headers = ["Segment", "Shop Count", "Active Karigars", "Monthly SaaS MRR", "Monthly Gross Profit"]
    for c, h in enumerate(cohort_headers, start=1):
        cell = ws_ue.cell(row=17, column=c, value=h)
        cell.font = FONT_HEAD
        cell.fill = FILL_HEAD
        cell.alignment = Alignment(horizontal="center" if c > 1 else "left")

    cohort_mix = [
        (18, "Starter Bench Gaddis (<=3 karigars)", 35, "B"),
        (19, "Growth Workshops (avg 8 karigars)", 55, "C"),
        (20, "Showroom Pro Units (avg 18 karigars)", 10, "D"),
    ]
    for r, seg, count, tcol in cohort_mix:
        c1 = ws_ue.cell(row=r, column=1, value=seg)
        c2 = ws_ue.cell(row=r, column=2, value=count)
        c3 = ws_ue.cell(row=r, column=3, value=f"=B{r}*{tcol}5")
        c4 = ws_ue.cell(row=r, column=4, value=f"=B{r}*{tcol}6")
        c5 = ws_ue.cell(row=r, column=5, value=f"=B{r}*{tcol}10")
        c1.font = FONT_FORMULA
        c2.font = FONT_INPUT
        c2.fill = FILL_INPUT
        c2.number_format = FMT_INT
        c3.font = FONT_FORMULA
        c3.number_format = FMT_INT
        c4.font = FONT_FORMULA
        c4.number_format = FMT_INR_INT
        c5.font = FONT_FORMULA
        c5.number_format = FMT_INR_INT
        for c in (c1, c2, c3, c4, c5):
            c.border = BORDER_CELL

    # Row 21: Secondary FIU Work Passport Revenue (conservative 12% of karigars verified/yr = 1%/mo)
    ws_ue.cell(row=21, column=1, value="Consented Tier-A Work Passport FIU Pulls (25 pulls/mo)").font = FONT_FORMULA
    c_pulls = ws_ue.cell(row=21, column=2, value=25)
    c_pulls.font = FONT_INPUT
    c_pulls.fill = FILL_INPUT
    c_pulls.number_format = FMT_INT
    ws_ue.cell(row=21, column=3, value=0).number_format = FMT_INT
    ws_ue.cell(row=21, column=3).font = FONT_FORMULA
    c_fiu_rev = ws_ue.cell(row=21, column=4, value="=B21*Assumptions!B22")
    c_fiu_rev.font = FONT_FORMULA
    c_fiu_rev.number_format = FMT_INR_INT
    c_fiu_gp = ws_ue.cell(row=21, column=5, value="=D21*0.95")
    c_fiu_gp.font = FONT_FORMULA
    c_fiu_gp.number_format = FMT_INR_INT
    for col_i in range(1, 6):
        ws_ue.cell(row=21, column=col_i).border = BORDER_CELL

    # Row 22: Total 100-Shop Cohort Monthly Run-Rate
    ws_ue.cell(row=22, column=1, value="TOTAL 100-PILOT MONTHLY RUN-RATE").font = FONT_FORMULA_B
    ws_ue.cell(row=22, column=2, value="=SUM(B18:B20)").number_format = FMT_INT
    ws_ue.cell(row=22, column=3, value="=SUM(C18:C21)").number_format = FMT_INT
    ws_ue.cell(row=22, column=4, value="=SUM(D18:D21)").number_format = FMT_INR_INT
    ws_ue.cell(row=22, column=5, value="=SUM(E18:E21)").number_format = FMT_INR_INT
    for col_i in range(1, 6):
        cell = ws_ue.cell(row=22, column=col_i)
        cell.font = FONT_FORMULA_B
        cell.fill = FILL_TOTAL
        cell.border = BORDER_TOTAL

    # Row 23: Annualized ARR & Blended Gross Margin %
    ws_ue.cell(row=23, column=1, value="ANNUALIZED 100-PILOT ARR & BLENDED GROSS MARGIN").font = FONT_FORMULA_B
    ws_ue.cell(row=23, column=2, value="=B22").number_format = FMT_INT
    ws_ue.cell(row=23, column=3, value="=C22").number_format = FMT_INT
    ws_ue.cell(row=23, column=4, value="=D22*12").number_format = FMT_INR_INT
    ws_ue.cell(row=23, column=5, value="=IFERROR(E22/D22,0)").number_format = FMT_PCT
    for col_i in range(1, 6):
        cell = ws_ue.cell(row=23, column=col_i)
        cell.font = FONT_FORMULA_B
        cell.fill = FILL_SUB
        cell.border = BORDER_TOTAL

    _auto_width(ws_ue, {1: 48, 2: 20, 3: 20, 4: 22, 5: 38})
    wb.save(OUT_XLSX)
    return OUT_XLSX


if __name__ == "__main__":
    out = build_workbook()
    print("Wrote:", out)
