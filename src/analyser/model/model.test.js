import { describe, it, expect } from "vitest";
import { defaultDeal, normaliseDeal, isNewModel } from "./index.js";
import { rentMidpoint } from "./property.js";
import { toNum } from "../num.js";

describe("deal model", () => {
  it("defaults are tagged v2 with one door", () => {
    const d = defaultDeal();
    expect(d.v).toBe(2);
    expect(d.doors).toBe(1);
    expect(isNewModel(d)).toBe(true);
  });
  it("normalise keeps saved values and fills missing ones", () => {
    const d = normaliseDeal({ arv: 900000 });
    expect(d.arv).toBe(900000);
    expect(d.propertyType).toBe("freestanding");
  });
  it("old-app inputs are not the new model", () => {
    expect(isNewModel({ arv: 1 })).toBe(false);
  });
});

describe("rent midpoint", () => {
  it("is the average of low and high", () => {
    expect(rentMidpoint({ rentLow: 8000, rentHigh: 10000 })).toBe(9000);
  });
  it("treats blanks as 0", () => {
    expect(rentMidpoint({ rentLow: "", rentHigh: 10000 })).toBe(5000);
  });
});

describe("toNum", () => {
  it("never returns NaN", () => {
    for (const v of ["", "abc", null, undefined, NaN, "R 1 200"]) expect(Number.isNaN(toNum(v))).toBe(false);
    expect(toNum("R 1 200")).toBe(1200);
  });
});
