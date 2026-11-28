import { describe, it, expect } from "vitest";
import {
  transferDuty, lssaFee, conveyancing, deedsFee, acquisitionCosts,
  maxPriceWithinBudget, LODGEMENT_FEE,
} from "./acquisition.js";

describe("transferDuty (SARS)", () => {
  it.each([
    [0, 0],
    [1_000_000, 0],
    [1_210_000, 0],
    [1_210_001, 0.03],
    [1_500_000, 8_700],
    [1_663_800, 13_614],
    [1_663_801, 13_614.06],
    [2_329_300, 53_544],
    [2_329_301, 53_544.08],
    [2_994_800, 106_784],
    [2_994_801, 106_784.11],
    [13_310_000, 1_241_456],
    [13_310_001, 1_241_456.13],
    [20_000_000, 1_241_456 + 0.13 * 6_690_000],
  ])("at R%d is R%d", (price, duty) => {
    expect(transferDuty(price)).toBeCloseTo(duty, 2);
  });

  it("treats blank or negative input as no duty", () => {
    expect(transferDuty("")).toBe(0);
    expect(transferDuty(-5)).toBe(0);
  });
});

describe("lssaFee (LSSA column B, excl. VAT)", () => {
  it.each([
    [0, 6_875],
    [100_000, 6_875],
    [100_001, 7_975],      // part of a R50 000 step counts in full
    [150_000, 7_975],
    [150_001, 9_075],
    [500_000, 15_675],
    [500_001, 17_795],
    [600_000, 17_795],
    [600_001, 19_915],
    [1_000_000, 26_275],
    [1_000_001, 28_395],
    [1_200_000, 28_395],
    [1_200_001, 30_515],
    [5_000_000, 68_675],
    [5_000_001, 74_015],
    [6_000_000, 74_015],
    [6_000_001, 79_355],
  ])("at R%d is R%d", (price, fee) => {
    expect(lssaFee(price)).toBe(fee);
  });

  it("conveyancing adds 15% VAT", () => {
    expect(conveyancing(100_000)).toBeCloseTo(7_906.25, 2);
    expect(conveyancing(1_000_000)).toBeCloseTo(30_216.25, 2);
  });
});

describe("deedsFee (Deeds Office transfer fee)", () => {
  it.each([
    [0, 50],
    [100_000, 50], [100_001, 114],
    [200_000, 114], [200_001, 727],
    [300_000, 727], [300_001, 956],
    [600_000, 956], [600_001, 1_346],
    [800_000, 1_346], [800_001, 1_546],
    [1_000_000, 1_546], [1_000_001, 1_738],
    [2_000_000, 1_738], [2_000_001, 2_408],
    [4_000_000, 2_408], [4_000_001, 2_922],
    [6_000_000, 2_922], [6_000_001, 3_480],
    [8_000_000, 3_480], [8_000_001, 4_068],
    [10_000_000, 4_068], [10_000_001, 4_844],
    [15_000_000, 4_844], [15_000_001, 5_818],
    [20_000_000, 5_818], [20_000_001, 7_751],
  ])("at R%d is R%d", (value, fee) => {
    expect(deedsFee(value)).toBe(fee);
  });

  it("bands on the greater of price and fair value", () => {
    expect(deedsFee(900_000, 1_100_000)).toBe(1_738);
    expect(deedsFee(1_100_000, 900_000)).toBe(1_738);
    expect(deedsFee(900_000, 0)).toBe(1_546);
  });
});

describe("acquisitionCosts", () => {
  it("breaks down the costs at R1 500 000", () => {
    const c = acquisitionCosts(1_500_000);
    expect(c.duty).toBeCloseTo(8_700, 2);
    expect(c.lssa).toBe(32_635);
    expect(c.vat).toBeCloseTo(4_895.25, 2);
    expect(c.deeds).toBe(1_738);
    expect(c.lodgement).toBe(LODGEMENT_FEE);
    expect(c.lodgement).toBe(52);
    expect(c.total).toBeCloseTo(8_700 + 32_635 + 4_895.25 + 1_738 + 52, 2);
  });

  it("uses fair value only for the Deeds Office band", () => {
    const atPrice = acquisitionCosts(950_000);
    const withFv = acquisitionCosts(950_000, { fairValue: 1_200_000 });
    expect(withFv.duty).toBe(atPrice.duty);
    expect(withFv.lssa).toBe(atPrice.lssa);
    expect(atPrice.deeds).toBe(1_546);
    expect(withFv.deeds).toBe(1_738);
  });

  it("has no disbursement buffer: total is exactly the five items", () => {
    const c = acquisitionCosts(2_000_000);
    expect(c.total).toBeCloseTo(c.duty + c.lssa + c.vat + c.deeds + c.lodgement, 2);
  });
});

describe("maxPriceWithinBudget", () => {
  const total = (p) => acquisitionCosts(p).total;
  const fits = (p, b) => p + total(p) <= b;

  it("returns 0 when the budget is zero, negative or too small for any price", () => {
    expect(maxPriceWithinBudget(0)).toBe(0);
    expect(maxPriceWithinBudget(-100_000)).toBe(0);
    expect(maxPriceWithinBudget(5_000)).toBe(0); // fixed minimum costs are ~R8 008
  });

  it("finds the exact price when the budget equals price + costs", () => {
    for (const p of [100_000, 500_000, 1_000_000, 1_210_000, 1_663_800, 2_329_300, 2_994_800, 5_000_000]) {
      const budget = p + total(p);
      expect(maxPriceWithinBudget(budget)).toBe(p);
    }
  });

  it("drops below a step edge when the next rand jumps the fee", () => {
    // At R500 001 the LSSA fee jumps by R2 120 + VAT; one rand over is not enough.
    const budget = 500_000 + total(500_000) + 1;
    expect(maxPriceWithinBudget(budget)).toBe(500_000);
  });

  it("is exact to the rand: the answer fits and one rand more does not", () => {
    const budgets = [];
    for (let b = 50_000; b < 25_000_000; b = Math.round(b * 1.137) + 7_919) budgets.push(b);
    for (const b of budgets) {
      const p = maxPriceWithinBudget(b);
      expect(fits(p, b)).toBe(true);
      expect(fits(p + 1, b)).toBe(false);
    }
  });

  it("accepts a custom cost function returning a number or { total }", () => {
    expect(maxPriceWithinBudget(1_100_000, (p) => p * 0.1)).toBe(1_000_000);
    expect(maxPriceWithinBudget(1_100_000, (p) => ({ total: p * 0.1 }))).toBe(1_000_000);
    expect(maxPriceWithinBudget(1_000, () => 0)).toBe(1_000);
  });
});
