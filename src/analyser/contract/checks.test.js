import { describe, it, expect } from "vitest";
import { normaliseName, sellerMatchesOwners, contractPrice } from "./checks.js";
import { analyseOnSale } from "../products/onSale.js";
import { analyseBondTakeover } from "../products/bondTakeover.js";
import { analysePartnership } from "../products/partnership.js";

const owners = (...names) => names.map((name) => ({ name, idNumber: "", maritalStatus: "" }));

describe("seller name vs registered owners", () => {
  it("ignores capitals", () => {
    expect(sellerMatchesOwners("JAN VAN WYK", owners("Jan van Wyk"))).toBe(true);
    expect(sellerMatchesOwners("jan van wyk", owners("Jan Van Wyk"))).toBe(true);
  });
  it("ignores spacing, including around hyphens and apostrophes", () => {
    expect(sellerMatchesOwners("  Jan   van  Wyk ", owners("Jan van Wyk"))).toBe(true);
    expect(sellerMatchesOwners("Anna Smith - Jones", owners("Anna Smith-Jones"))).toBe(true);
    expect(sellerMatchesOwners("Pieter O ’ Brien", owners("Pieter O'Brien"))).toBe(true);
  });
  it("still counts the punctuation itself", () => {
    expect(sellerMatchesOwners("Pieter OBrien", owners("Pieter O'Brien"))).toBe(false);
  });
  it("matches any one of several owners", () => {
    const o = owners("Jan van Wyk", "Maria van Wyk");
    expect(sellerMatchesOwners("maria van wyk", o)).toBe(true);
    expect(sellerMatchesOwners("Jan van Wyk", o)).toBe(true);
    expect(sellerMatchesOwners("Koos van Wyk", o)).toBe(false);
  });
  it("a partial name doesn't match", () => {
    expect(sellerMatchesOwners("Jan", owners("Jan van Wyk"))).toBe(false);
    expect(sellerMatchesOwners("Jan van Wyk", owners("Jan"))).toBe(false);
    expect(sellerMatchesOwners("van Wyk", owners("Jan van Wyk"))).toBe(false);
  });
  it("is false when either side is blank", () => {
    expect(sellerMatchesOwners("", owners("Jan van Wyk"))).toBe(false);
    expect(sellerMatchesOwners("Jan van Wyk", [])).toBe(false);
    expect(sellerMatchesOwners("Jan van Wyk", owners(""))).toBe(false);
    expect(sellerMatchesOwners("Jan van Wyk", undefined)).toBe(false);
  });
  it("accepts plain strings as owners", () => {
    expect(sellerMatchesOwners("jan van wyk", ["Jan van Wyk"])).toBe(true);
  });
  it("normalises to lower case with no whitespace", () => {
    expect(normaliseName(" Jan  VAN\tWyk ")).toBe("janvanwyk");
    expect(normaliseName(null)).toBe("");
  });
});

// A deal every product can price: R1m market value, R1.4m ARV, rent R12k–R14k.
const base = {
  marketValue: 1000000,
  arv: 1400000,
  askingPrice: 900000,
  rentLow: 12000,
  rentHigh: 14000,
  rates: 800,
  levies: 0,
  insurance: 500,
  bondInstalment: 8000,
  bondBalance: 600000,
  address: "12 Oak St, Durbanville 7550",
  areaScore: 4,
  conditionScore: 3,
  occupancyScore: 5,
  propertyType: "freestanding",
  sizeM2: 150,
  doors: 1,
  depositMode: "pct",
  depositValue: 0,
  repairs: {},
  selectedProducts: ["onSale", "bondTakeover", "partnership"],
  agreedPrices: { onSale: 0, bondTakeover: 0, partnership: 0 },
};
const deal = (agreed = {}) => ({ ...base, agreedPrices: { ...base.agreedPrices, ...agreed } });

const MAX = {
  onSale: (d) => analyseOnSale(d).maximumOffer,
  bondTakeover: (d) => analyseBondTakeover(d).maximumOffer,
  partnership: (d) => analysePartnership(d).maximum,
};

describe("contract price", () => {
  for (const key of Object.keys(MAX)) {
    describe(key, () => {
      const max = MAX[key](deal());
      it("has a maximum offer to test against", () => {
        expect(max).toBeGreaterThan(0);
      });
      it("uses the maximum offer when no price is agreed", () => {
        expect(contractPrice(deal(), key)).toEqual({ price: max, source: "maximum", aboveMaximum: false, maximum: max });
      });
      it("uses the agreed price when one is set", () => {
        const agreed = max - 10000;
        expect(contractPrice(deal({ [key]: agreed }), key))
          .toEqual({ price: agreed, source: "agreed", aboveMaximum: false, maximum: max });
      });
      it("agreed exactly at the maximum is not above it", () => {
        expect(contractPrice(deal({ [key]: max }), key).aboveMaximum).toBe(false);
      });
      it("flags an agreed price above the maximum but still uses it", () => {
        const agreed = max + 5000;
        expect(contractPrice(deal({ [key]: agreed }), key))
          .toEqual({ price: agreed, source: "agreed", aboveMaximum: true, maximum: max });
      });
      it("only reads that product's agreed price", () => {
        const others = Object.fromEntries(Object.keys(MAX).filter((k) => k !== key).map((k) => [k, 1]));
        expect(contractPrice(deal(others), key).source).toBe("maximum");
      });
    });
  }

  it("gives no price when nothing is agreed and the maximum can't be worked out", () => {
    for (const key of Object.keys(MAX)) {
      const r = contractPrice({}, key);
      expect(r.source).toBe("maximum");
      expect(r.price).toBe(r.maximum);
      expect(r.aboveMaximum).toBe(false);
    }
  });
  it("an agreed price with no maximum yet is used and not flagged", () => {
    const r = contractPrice({ agreedPrices: { bondTakeover: 500000 } }, "bondTakeover");
    expect(r).toEqual({ price: 500000, source: "agreed", aboveMaximum: false, maximum: null });
  });
  it("rejects an unknown product", () => {
    expect(() => contractPrice(deal(), "rentToOwn")).toThrow();
  });
});
