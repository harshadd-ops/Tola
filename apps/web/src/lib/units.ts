/**
 * Integer milligram and paise formatting & parsing.
 *
 * House rule (CLAUDE.md §5 / FRONTEND.md §4):
 * - Grams are stored and transported as integer milligrams (`mg`).
 * - Never divide by 1000 or use float arithmetic for display or parsing; use string slicing.
 */

export function assertIntMg(mg: number): void {
  if (typeof mg !== "number" || !Number.isInteger(mg) || Number.isNaN(mg)) {
    throw new TypeError(`Expected integer milligrams, got ${String(mg)}`);
  }
}

export function assertNonNegativeIntMg(mg: number): void {
  assertIntMg(mg);
  if (mg < 0) {
    throw new RangeError(`Expected non-negative integer milligrams, got ${mg}`);
  }
}

/**
 * Format integer milligrams to a 3-decimal gram string by string slicing.
 * Example: `formatGrams(40000)` -> `"40.000 g"`, `formatGrams(40000, false)` -> `"40.000"`.
 */
export function formatGrams(mg: number, includeUnit = true): string {
  assertIntMg(mg);
  const sign = mg < 0 ? "−" : "";
  const abs = Math.abs(mg);
  const padded = String(abs).padStart(4, "0");
  const whole = padded.slice(0, -3);
  const frac = padded.slice(-3);
  return includeUnit ? `${sign}${whole}.${frac} g` : `${sign}${whole}.${frac}`;
}

/**
 * Format signed variance in milligrams (`+0.380 g`, `−0.105 g`, `0.000 g`).
 */
export function formatSignedGrams(mg: number, includeUnit = true): string {
  assertIntMg(mg);
  if (mg === 0) {
    return includeUnit ? "0.000 g" : "0.000";
  }
  const prefix = mg > 0 ? "+" : "−";
  const body = formatGrams(Math.abs(mg), includeUnit);
  return `${prefix}${body}`;
}

/**
 * Compute integer fine-gold milligrams: `floor(grossMg * fineness / 1000)`, matching ledger-core.
 */
export function fineMg(grossMg: number, fineness = 916): number {
  assertIntMg(grossMg);
  if (!Number.isInteger(fineness) || fineness <= 0 || fineness > 1000) {
    throw new RangeError(`Invalid fineness: ${fineness}`);
  }
  const sign = grossMg < 0 ? -1 : 1;
  const abs = Math.abs(grossMg);
  return sign * Math.floor((abs * fineness) / 1000);
}

/** BIS IS 1417 hallmark grades in ppt. 9K (375) was added in July 2025. */
export const BIS_HALLMARK_GRADES: Readonly<Record<number, string>> = {
  995: "24KS",
  958: "23K",
  916: "22K",
  833: "20K",
  750: "18K",
  585: "14K",
  375: "9K",
};

export function isBisHallmarkGrade(fineness: number): boolean {
  return Object.prototype.hasOwnProperty.call(BIS_HALLMARK_GRADES, fineness);
}

/**
 * Bazaar purity label from an integer ppt: `22K (916)`, `24K (999)`, `78% touch (780)`.
 * Integer-only (no floats): tenths come from `fineness % 10`.
 */
export function purityLabel(fineness: number): string {
  if (!Number.isInteger(fineness) || fineness <= 0 || fineness > 1000) {
    throw new RangeError(`Invalid fineness: ${fineness}`);
  }
  if (fineness >= 999) return `24K (${fineness})`;
  const grade = BIS_HALLMARK_GRADES[fineness];
  if (grade) return `${grade} (${fineness})`;
  const whole = Math.trunc(fineness / 10);
  const tenth = fineness % 10;
  return `${tenth === 0 ? whole : `${whole}.${tenth}`}% touch (${fineness})`;
}

/** Purity choices offered at the counter: bullion, every BIS grade, and common old-gold touches. */
export const PURITY_CHOICES: ReadonlyArray<{ value: number; group: string }> = [
  { value: 999, group: "Bullion" },
  { value: 995, group: "BIS hallmark" },
  { value: 958, group: "BIS hallmark" },
  { value: 916, group: "BIS hallmark" },
  { value: 833, group: "BIS hallmark" },
  { value: 750, group: "BIS hallmark" },
  { value: 585, group: "BIS hallmark" },
  { value: 375, group: "BIS hallmark" },
  { value: 800, group: "Old gold / custom touch" },
  { value: 780, group: "Old gold / custom touch" },
  { value: 700, group: "Old gold / custom touch" },
];

/**
 * Format fine gold in milligrams (`36.640 g fine`).
 */
export function formatFine(grossOrFineMg: number, fineness?: number): string {
  assertIntMg(grossOrFineMg);
  const targetMg = fineness !== undefined ? fineMg(grossOrFineMg, fineness) : grossOrFineMg;
  return `${formatGrams(targetMg, false)} g fine`;
}

/**
 * Format gross variance in INR display estimate (₹14,904/g 24K, fineness 916‰).
 * Formula: `(abs(varianceMg) * fineness * rate24kPerGramInr + 500_000) // 1_000_000`.
 * Returns whole-rupee display string like `"₹5,188"` for `380 mg`.
 */
export function formatFineInrEstimate(
  varianceMg: number,
  rate24kPerGramInr = 14904,
  fineness = 916,
): string {
  assertIntMg(varianceMg);
  const absMg = Math.abs(varianceMg);
  const rupees = Math.floor((absMg * fineness * rate24kPerGramInr + 500_000) / 1_000_000);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    numberingSystem: "latn",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rupees);
}

/**
 * Format integer paise as Indian Rupees (`formatInr(504000)` -> `"₹5,040.00"`).
 */
export function formatInr(paise: number, withDecimals = true): string {
  if (typeof paise !== "number" || !Number.isInteger(paise) || Number.isNaN(paise)) {
    throw new TypeError(`Expected integer paise, got ${String(paise)}`);
  }
  const sign = paise < 0 ? "−" : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const remPaise = abs % 100;
  const formattedRupees = new Intl.NumberFormat("en-IN", {
    numberingSystem: "latn",
    maximumFractionDigits: 0,
  }).format(rupees);
  if (!withDecimals) {
    return `${sign}₹${formattedRupees}`;
  }
  return `${sign}₹${formattedRupees}.${String(remPaise).padStart(2, "0")}`;
}

/**
 * Parse a gram string (`"40.000"`, `"40.000 g"`, `"0.500g"`, `"40"`) to integer milligrams
 * using string slicing only (no `parseFloat`). Rejects >3 decimal places.
 */
export function parseGramsToMg(input: string): number {
  if (typeof input !== "string") {
    throw new TypeError("Expected string input");
  }
  const trimmed = input.trim().replace(/\s*g$/i, "").trim();
  const match = /^([+\-−])?(\d+)(?:\.(\d{1,3}))?$/.exec(trimmed);
  if (!match) {
    throw new ValueError(`Invalid gram string: "${input}"`);
  }
  const signChar = match[1];
  const wholeStr = match[2] ?? "0";
  const fracStr = (match[3] ?? "").padEnd(3, "0");
  const sign = signChar === "-" || signChar === "−" ? -1 : 1;
  const mg = Number(wholeStr) * 1000 + Number(fracStr);
  if (!Number.isSafeInteger(mg)) {
    throw new RangeError(`Gram value out of safe integer range: "${input}"`);
  }
  return sign === -1 && mg === 0 ? 0 : sign * mg;
}

export class ValueError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValueError";
  }
}

/**
 * Accessible spoken label for screen readers (F-14).
 */
export function spokenGrams(mg: number): string {
  assertIntMg(mg);
  return `${formatGrams(mg, false)} grams`;
}

export const ONE_TOLA_MG = 11_664;
export type WeightDisplayUnit = "g" | "tola";
export type SolderType = "IS3095_PLUMB" | "NON_KDM_AG_CU_ZN" | "BANNED_CADMIUM_KDM";
export type RateContractMode = "METAL_FOR_METAL" | "RUPEE_RATE_LOCK";

/**
 * Format integer milligrams as statutory troy Tola (`1 Tola = 11.664 g = 11,664 mg`)
 * using integer arithmetic and string slicing only (read-only display projection).
 */
export function formatTola(mg: number, includeUnit = true): string {
  assertIntMg(mg);
  const sign = mg < 0 ? "−" : "";
  const abs = Math.abs(mg);
  const milliTola = Math.floor((abs * 1000 + Math.floor(ONE_TOLA_MG / 2)) / ONE_TOLA_MG);
  const padded = String(milliTola).padStart(4, "0");
  const whole = padded.slice(0, -3);
  const frac = padded.slice(-3);
  return includeUnit ? `${sign}${whole}.${frac} tola` : `${sign}${whole}.${frac}`;
}

/** Format integer mg in either metric grams or statutory 11.664g tola. */
export function formatWeight(mg: number, unit: WeightDisplayUnit = "g", includeUnit = true): string {
  return unit === "tola" ? formatTola(mg, includeUnit) : formatGrams(mg, includeUnit);
}

/**
 * Predict composite post-melt fineness (`ppt`) under IS 3095:2025 solder mass conservation.
 * Matches `tola-ledger-core::math::predict_solder_melt_ppt` bit-for-bit using integers only.
 */
export function predictSolderMeltPpt(
  baseMg: number,
  basePpt: number,
  solderMg: number,
  solderPpt: number,
): { predictedMeltPpt: number; dilutionDeltaPpt: number } {
  assertNonNegativeIntMg(baseMg);
  assertNonNegativeIntMg(solderMg);
  const total = baseMg + solderMg;
  if (total === 0 || solderMg === 0) {
    return { predictedMeltPpt: basePpt, dilutionDeltaPpt: 0 };
  }
  const predicted = Math.floor((baseMg * basePpt + solderMg * solderPpt) / total);
  return { predictedMeltPpt: predicted, dilutionDeltaPpt: predicted - basePpt };
}

export interface RegionalPreset {
  id: "chickpet" | "deccan" | "zaveri" | "ap_kl";
  shortLabel: string;
  label: string;
  fineness: number;
  wastageMode: "PercentOfGross" | "PercentOfFine" | "ExtraTouchPpt" | "SetharamInKind";
  unit: WeightDisplayUnit;
  stateCode: "KA" | "MH" | "AP" | "KL";
  expandAnatomy: boolean;
  note: string;
}

export const REGIONAL_PRESETS: readonly [RegionalPreset, ...RegionalPreset[]] = [
  {
    id: "chickpet",
    shortLabel: "Chickpet",
    label: "Chickpet · 916 % Gross",
    fineness: 916,
    wastageMode: "PercentOfGross",
    unit: "g",
    stateCode: "KA",
    expandAnatomy: false,
    note: "Bengaluru standard · BIS 916 · Gross weight allowance",
  },
  {
    id: "deccan",
    shortLabel: "Deccan 70/80",
    label: "Deccan · 70 Touch + Tola",
    fineness: 700,
    wastageMode: "PercentOfGross",
    unit: "tola",
    stateCode: "MH",
    expandAnatomy: true,
    note: "North KA / MH rural · 70 Touch (700‰) · 11.664 g statutory Tola · Non-GST memo ready",
  },
  {
    id: "zaveri",
    shortLabel: "Zaveri",
    label: "Zaveri · 916 +Touch",
    fineness: 916,
    wastageMode: "ExtraTouchPpt",
    unit: "g",
    stateCode: "MH",
    expandAnatomy: false,
    note: "Mumbai Fine Hisab · Extra-touch (+‰) settlement",
  },
  {
    id: "ap_kl",
    shortLabel: "AP / KL",
    label: "AP / KL · Setharam + 138F",
    fineness: 916,
    wastageMode: "SetharamInKind",
    unit: "g",
    stateCode: "AP",
    expandAnatomy: false,
    note: "AP / Kerala · Zero-cash Setharam · Rule 138F (>₹10L Part-A) active",
  },
];

export const formatMgToGrams = formatGrams;
export const formatPaiseToInr = formatInr;
