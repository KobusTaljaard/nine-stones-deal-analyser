import { describe, it, expect } from "vitest";
import {
  OPTION_FEE_BY_TERM,
  tenantBuyerPrice,
  optionFees,
  tenantBuyerRentYear1,
  tenantBuyerRent,
  cashFlowByYear,
  analyseTenantBuyer,
} from "./tenantBuyer.js";

// Market value R1m; rent R9k–R11k (midpoint R10k, so tenant-buyer rent
// starts at R10 500); instalment R9k.
const base = { marketValue: 1_000_000, rentLow: 9_000, rentHigh: 11_000, bondInstalment: 9_000 };

describe("option fee", () => {
  it("is 2.5% / 3% / 5% / 7.5% / 10% for terms 1–5", () => {
    expect(OPTION_FEE_BY_TERM).toEqual({ 1: 0.025, 2: 0.03, 3: 0.05, 4: 0.075, 5: 0.10 });
  });

  it("is a % of the tenant-buyer price and comes off the price", () => {
    const fees = optionFees(base);
    expect(fees.map((f) => f.term)).toEqual([1, 2, 3, 4, 5]);
    expect(fees.map((f) => Math.round(f.fee))).toEqual([25_000, 30_000, 50_000, 75_000, 100_000]);
    expect(fees.map((f) => Math.round(f.balance))).toEqual([975_000, 970_000, 950_000, 925_000, 900_000]);
  });
});

describe("tenant-buyer price", () => {
  it("is market value, with no markup", () => {
    expect(tenantBuyerPrice(base)).toBe(1_000_000);
    expect(tenantBuyerPrice({ marketValue: "1 250 000" })).toBe(1_250_000);
  });
});

describe("tenant-buyer rent", () => {
  it("starts halfway between the rent midpoint and the top", () => {
    expect(tenantBuyerRentYear1(base)).toBe(10_500);
  });

  it("rises 7% a year", () => {
    expect(tenantBuyerRent(base, 1)).toBeCloseTo(10_500, 6);
    expect(tenantBuyerRent(base, 2)).toBeCloseTo(11_235, 6);
    expect(tenantBuyerRent(base, 3)).toBeCloseTo(12_021.45, 6);
    expect(tenantBuyerRent(base, 4)).toBeCloseTo(12_862.9515, 6);
    expect(tenantBuyerRent(base, 5)).toBeCloseTo(13_763.358105, 6);
  });
});

describe("Kobus's monthly cash flow, years 1–5", () => {
  it("is tenant-buyer rent − instalment − 5% maintenance − 5% vacancy", () => {
    const years = cashFlowByYear(base);
    expect(years).toHaveLength(5);
    const y1 = years[0];
    expect(y1.rent).toBe(10_500);
    expect(y1.instalment).toBe(9_000);
    expect(y1.maintenance).toBeCloseTo(525, 6);
    expect(y1.vacancy).toBeCloseTo(525, 6);
    expect(y1.cashFlow).toBeCloseTo(450, 6);
    const expected = [450, 1_111.5, 1_819.305, 2_576.65635, 3_387.0222945];
    years.forEach((y, i) => {
      expect(y.year).toBe(i + 1);
      expect(y.instalment).toBe(9_000);
      expect(y.cashFlow).toBeCloseTo(expected[i], 6);
      expect(y.negative).toBe(false);
    });
  });

  it("ignores rates, levies and insurance (the tenant-buyer pays them)", () => {
    const withCosts = { ...base, rates: 1_200, levies: 2_000, insurance: 500 };
    expect(cashFlowByYear(withCosts)[0].cashFlow).toBeCloseTo(450, 6);
  });

  it("flags a negative year", () => {
    const years = cashFlowByYear({ ...base, bondInstalment: 10_000 });
    expect(years[0].cashFlow).toBeCloseTo(-550, 6);
    expect(years[0].negative).toBe(true);
    expect(years[1].cashFlow).toBeCloseTo(111.5, 6);
    expect(years[1].negative).toBe(false);
  });
});

describe("blanks", () => {
  it("gives no price or option fees without market value", () => {
    const r = analyseTenantBuyer({ ...base, marketValue: "" });
    expect(r.price).toBeNull();
    expect(r.optionFees).toBeNull();
    expect(r.years).not.toBeNull();
    expect(r.missing).toEqual(["market value"]);
  });

  it("gives no rent or cash flow without both ends of the rent range", () => {
    expect(tenantBuyerRentYear1({ rentHigh: 11_000 })).toBeNull();
    expect(tenantBuyerRentYear1({ rentLow: 9_000 })).toBeNull();
    const r = analyseTenantBuyer({ ...base, rentLow: 0 });
    expect(r.rentYear1).toBeNull();
    expect(r.years).toBeNull();
    expect(r.optionFees).not.toBeNull();
    expect(r.missing).toEqual(["rent range"]);
  });

  it("gives no cash flow without the bond instalment", () => {
    const r = analyseTenantBuyer({ ...base, bondInstalment: undefined });
    expect(r.rentYear1).toBe(10_500);
    expect(r.years).toBeNull();
    expect(r.missing).toEqual(["bond instalment"]);
  });

  it("handles an empty deal without NaN", () => {
    const r = analyseTenantBuyer(undefined);
    expect(r).toEqual({ price: null, optionFees: null, rentYear1: null, years: null, missing: ["market value", "rent range", "bond instalment"] });
  });
});
