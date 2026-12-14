import { describe, expect, it } from "vitest";
import { BIS_HALLMARK_GRADES, PURITY_CHOICES, fineMg, isBisHallmarkGrade, purityLabel } from "@/lib/units";

describe("multi-purity helpers", () => {
  it("labels bullion, BIS grades and old-gold touch from integers", () => {
    expect(purityLabel(999)).toBe("24K (999)");
    expect(purityLabel(916)).toBe("22K (916)");
    expect(purityLabel(833)).toBe("20K (833)");
    expect(purityLabel(750)).toBe("18K (750)");
    expect(purityLabel(375)).toBe("9K (375)");
    expect(purityLabel(780)).toBe("78% touch (780)");
    expect(purityLabel(805)).toBe("80.5% touch (805)");
    expect(() => purityLabel(0)).toThrow(RangeError);
    expect(() => purityLabel(1001)).toThrow(RangeError);
  });

  it("knows exactly the 7 BIS IS 1417 grades", () => {
    expect(Object.keys(BIS_HALLMARK_GRADES).map(Number).sort((a, b) => a - b)).toEqual([375, 585, 750, 833, 916, 958, 995]);
    expect(isBisHallmarkGrade(916)).toBe(true);
    expect(isBisHallmarkGrade(999)).toBe(false);
    expect(isBisHallmarkGrade(780)).toBe(false);
  });

  it("offers every BIS grade at the counter", () => {
    const offered = new Set(PURITY_CHOICES.map((c) => c.value));
    for (const g of Object.keys(BIS_HALLMARK_GRADES).map(Number)) expect(offered.has(g)).toBe(true);
  });

  it("floors pure gold like ledger-core", () => {
    expect(fineMg(38_120, 916)).toBe(34_917);
    expect(fineMg(40_000, 916)).toBe(36_640);
    expect(fineMg(1_000, 780)).toBe(780);
  });
});
