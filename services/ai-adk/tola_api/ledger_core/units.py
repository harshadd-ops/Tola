"""Integer unit helpers for milligrams (mg), fineness (‰), basis points (bp), and paise.

Strictly rejects floats and booleans via `type(x) is int`.
"""

from __future__ import annotations


def require_int(value: object, name: str = "value") -> int:
    """Ensure `value` is a strict Python `int` (rejecting float, bool, str, Decimal)."""
    if type(value) is not int:
        raise TypeError(f"{name} must be int, got {type(value).__name__}")
    return value


def require_non_neg_int(value: object, name: str = "value") -> int:
    """Ensure `value` is a non-negative Python `int`."""
    v = require_int(value, name)
    if v < 0:
        raise ValueError(f"{name} must be >= 0, got {v}")
    return v


def fine_mg(gross_mg: int, fineness: int) -> int:
    """Convert gross weight in mg at fineness (‰, e.g. 916 for 22K) to fine gold mg.

    Floors, matching ledger-core (`math.rs`) and PROJECT_BRIEF: `(gross_mg * fineness) // 1000`.
    Canonical check:
    - `fine_mg(40000, 916) == 36640`
    - `fine_mg(380, 916) == 348`
    - `fine_mg(250, 916) == 229`
    - `fine_mg(18250, 916) == 16717`
    """
    require_non_neg_int(gross_mg, "gross_mg")
    require_int(fineness, "fineness")
    if not (1 <= fineness <= 1000):
        raise ValueError(f"fineness must be in 1..1000, got {fineness}")
    return (gross_mg * fineness) // 1000


def signed_fine_mg(mg: int, fineness: int) -> int:
    """Signed version of `fine_mg` for variances that may be negative (under norm) or positive."""
    require_int(mg, "mg")
    if mg >= 0:
        return fine_mg(mg, fineness)
    return -fine_mg(-mg, fineness)


def bp_of(mg: int, bp: int) -> int:
    """Compute basis points of a weight in mg (`250 bp = 2.50%`), floored to integer mg.

    Canonical check: `bp_of(40000, 250) == 1000`.
    """
    require_non_neg_int(mg, "mg")
    require_non_neg_int(bp, "bp")
    if bp > 10000:
        raise ValueError(f"bp must be in 0..10000, got {bp}")
    return (mg * bp) // 10000


# BIS IS 1417 hallmark grades (ppt -> karat label). 9K (375) was added in July 2025.
BIS_HALLMARK_GRADES: dict[int, str] = {
    995: "24KS",
    958: "23K",
    916: "22K",
    833: "20K",
    750: "18K",
    585: "14K",
    375: "9K",
}


def is_bis_hallmark_grade(fineness: int) -> bool:
    """True when `fineness` is one of the 7 BIS IS 1417 hallmark grades."""
    return fineness in BIS_HALLMARK_GRADES


def purity_label(fineness: int) -> str:
    """Bazaar label for a fineness in ppt: `22K (916)`, `24K (999)`, `78% touch (780)`.

    Non-hallmark purities (old-gold remakes, custom tunch) are shown as % touch from integers only.
    """
    require_int(fineness, "fineness")
    if not (1 <= fineness <= 1000):
        raise ValueError(f"fineness must be in 1..1000, got {fineness}")
    if fineness >= 999:
        return f"24K ({fineness})"
    grade = BIS_HALLMARK_GRADES.get(fineness)
    if grade:
        return f"{grade} ({fineness})"
    whole, tenth = divmod(fineness, 10)
    pct = f"{whole}" if tenth == 0 else f"{whole}.{tenth}"
    return f"{pct}% touch ({fineness})"


def gst_paise(labour_paise: int, rate_bp: int = 500) -> int:
    """Compute GST in paise on job-work labour charges (default 500 bp = 5% SAC 9988).

    Canonical check: `gst_paise(480000, 500) == 24000`.
    """
    require_non_neg_int(labour_paise, "labour_paise")
    require_non_neg_int(rate_bp, "rate_bp")
    if rate_bp > 10000:
        raise ValueError(f"rate_bp must be in 0..10000, got {rate_bp}")
    return (labour_paise * rate_bp) // 10000


def format_grams(mg: int) -> str:
    """Format integer milligrams as `XX.XXX g` (e.g. `40000 -> '40.000 g'`)."""
    require_int(mg, "mg")
    sign = "-" if mg < 0 else ""
    abs_mg = abs(mg)
    return f"{sign}{abs_mg // 1000}.{abs_mg % 1000:03d} g"


def net_gold_from_gross_mg(gross_mg: int, stone_lac_mg: int = 0) -> int:
    """Subtract non-gold stone, meena, or lac weight in integer milligrams."""
    require_non_neg_int(gross_mg, "gross_mg")
    require_non_neg_int(stone_lac_mg, "stone_lac_mg")
    if stone_lac_mg > gross_mg:
        raise ValueError(f"stone_lac_mg ({stone_lac_mg}) cannot exceed gross_mg ({gross_mg})")
    return gross_mg - stone_lac_mg


def nyara_dust_split_mg(recovered_fine_mg: int, karigar_share_bps: int = 5000) -> tuple[int, int]:
    """Split recovered nyara/bhuka fine gold deterministically into (karigar_mg, shop_mg)."""
    require_non_neg_int(recovered_fine_mg, "recovered_fine_mg")
    require_non_neg_int(karigar_share_bps, "karigar_share_bps")
    if karigar_share_bps > 10000:
        raise ValueError(f"karigar_share_bps must be in 0..10000, got {karigar_share_bps}")
    karigar_mg = (recovered_fine_mg * karigar_share_bps) // 10000
    shop_mg = recovered_fine_mg - karigar_mg
    return karigar_mg, shop_mg


def tds_194c_paise(
    labour_paise: int,
    *,
    in_kind_gold_mg: int = 0,
    fineness: int = 916,
    gold_24k_paise_per_g: int = 1490400,
    is_individual_huf: bool = True,
    annual_paid_paise: int = 0,
) -> int:
    """Compute Income Tax Sec 194C TDS (1% Ind/HUF, 2% company) when threshold is crossed.

    Threshold: >30k single or >1L annual. Retained in-kind gold is valued at market rate and grossed up.
    """
    require_non_neg_int(labour_paise, "labour_paise")
    require_non_neg_int(in_kind_gold_mg, "in_kind_gold_mg")
    require_non_neg_int(gold_24k_paise_per_g, "gold_24k_paise_per_g")
    require_non_neg_int(annual_paid_paise, "annual_paid_paise")

    in_kind_fine_mg = fine_mg(in_kind_gold_mg, fineness) if in_kind_gold_mg > 0 else 0
    in_kind_paise = (in_kind_fine_mg * gold_24k_paise_per_g + 500) // 1000
    taxable_base = labour_paise + in_kind_paise

    if taxable_base <= 3_000_000 and (annual_paid_paise + taxable_base) <= 10_000_000:
        return 0
    rate_bp = 100 if is_individual_huf else 200
    return (taxable_base * rate_bp + 5000) // 10000
