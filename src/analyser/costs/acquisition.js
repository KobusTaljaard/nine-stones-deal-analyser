import { toNum } from "../num.js";

// Kobus's own transfer costs on an on-sale (simultaneous transfer), all worked
// out on his purchase price. Tables: docs/DECISIONS.md "Cost tables".
// No disbursement buffer. Amounts are rand, rounded to the cent.

export const VAT_RATE = 0.15;
export const LODGEMENT_FEE = 52;

const cents = (n) => Math.round(n * 100) / 100;

// SARS transfer duty, effective 1 April 2025 (no change for 2026/27).
// Each band: from (exclusive lower edge), base duty, marginal rate above `from`.
const DUTY_BANDS = [
  { from: 13_310_000, base: 1_241_456, rate: 0.13 },
  { from: 2_994_800, base: 106_784, rate: 0.11 },
  { from: 2_329_300, base: 53_544, rate: 0.08 },
  { from: 1_663_800, base: 13_614, rate: 0.06 },
  { from: 1_210_000, base: 0, rate: 0.03 },
];

export function transferDuty(price) {
  const p = toNum(price);
  const band = DUTY_BANDS.find((b) => p > b.from);
  return band ? cents(band.base + band.rate * (p - band.from)) : 0;
}

// LSSA conveyancing guideline (1 July 2026), Schedule column B, excl. VAT.
// "Per R x or part thereof": each started step counts in full (round up).
const LSSA_BANDS = [
  { from: 5_000_000, base: 68_675, step: 1_000_000, perStep: 5_340 },
  { from: 1_000_000, base: 26_275, step: 200_000, perStep: 2_120 },
  { from: 500_000, base: 15_675, step: 100_000, perStep: 2_120 },
  { from: 100_000, base: 6_875, step: 50_000, perStep: 1_100 },
];
const LSSA_MIN = 6_875;

export function lssaFee(price) {
  const p = toNum(price);
  const band = LSSA_BANDS.find((b) => p > b.from);
  if (!band) return LSSA_MIN;
  return band.base + band.perStep * Math.ceil((p - band.from) / band.step);
}

// Conveyancing fee incl. 15% VAT.
export function conveyancing(price) {
  return cents(lssaFee(price) * (1 + VAT_RATE));
}

// Deeds Office transfer fee (GN 7180, Gazette 54225, 27 Feb 2026).
// Each band: highest value it covers (inclusive) and the fee.
const DEEDS_BANDS = [
  { upTo: 100_000, fee: 50 },
  { upTo: 200_000, fee: 114 },
  { upTo: 300_000, fee: 727 },
  { upTo: 600_000, fee: 956 },
  { upTo: 800_000, fee: 1_346 },
  { upTo: 1_000_000, fee: 1_546 },
  { upTo: 2_000_000, fee: 1_738 },
  { upTo: 4_000_000, fee: 2_408 },
  { upTo: 6_000_000, fee: 2_922 },
  { upTo: 8_000_000, fee: 3_480 },
  { upTo: 10_000_000, fee: 4_068 },
  { upTo: 15_000_000, fee: 4_844 },
  { upTo: 20_000_000, fee: 5_818 },
];
const DEEDS_TOP = 7_751;

// Band is set by the greater of the price and the fair value. Excludes lodgement.
export function deedsFee(price, fairValue = price) {
  const v = Math.max(toNum(price), toNum(fairValue));
  const band = DEEDS_BANDS.find((b) => v <= b.upTo);
  return band ? band.fee : DEEDS_TOP;
}

// Full breakdown of Kobus's acquisition costs at a purchase price.
// fairValue defaults to the price; it only moves the Deeds Office band.
export function acquisitionCosts(price, { fairValue } = {}) {
  const p = toNum(price);
  const duty = transferDuty(p);
  const lssa = lssaFee(p);
  const vat = cents(lssa * VAT_RATE);
  const deeds = deedsFee(p, fairValue === undefined ? p : fairValue);
  const lodgement = LODGEMENT_FEE;
  const total = cents(duty + lssa + vat + deeds + lodgement);
  return { duty, lssa, vat, deeds, lodgement, total };
}

// Highest whole-rand price p with p + costs(p) ≤ budget. 0 when budget ≤ 0 or
// nothing fits. costFn(p) returns { total } (or a number); default is
// acquisitionCosts. Costs never fall as the price rises, so p + costs(p) is
// strictly increasing and a bisection over whole rands is exact.
export function maxPriceWithinBudget(budget, costFn = acquisitionCosts) {
  const b = toNum(budget);
  if (b <= 0) return 0;
  const cost = (p) => { const c = costFn(p); return typeof c === "number" ? c : toNum(c?.total); };
  const fits = (p) => p + cost(p) <= b + 1e-6;
  let lo = 0;
  let hi = Math.floor(b);
  if (!fits(lo)) return 0;
  if (fits(hi)) return hi;
  // Invariant: fits(lo), !fits(hi).
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid)) lo = mid; else hi = mid;
  }
  return lo;
}
