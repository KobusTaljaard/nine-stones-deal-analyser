import { describe, it, expect } from "vitest";
import { onSaleFee, onSaleExits, sellerPrice, analyseOnSale, landlordYield, maximumOfferFrom } from "./onSale.js";
import { acquisitionCosts, maxPriceWithinBudget } from "../costs/acquisition.js";

// A worked deal: market value R900k, ARV R1.4m, kitchen ticked (R250k),
// rent R8k–R10k (midpoint R9k), Durbanville (Cape Town metro, 10%).
const base = {
  marketValue: 900000,
  arv: 1400000,
  rentLow: 8000,
  rentHigh: 10000,
  address: "12 Oak St, Durbanville 7550",
  askingPrice: 300000,
  areaScore: 4,
  conditionScore: 3,
  occupancyScore: 5,
  propertyType: "freestanding",
  sizeM2: 150,
  repairs: { kitchen: true },
};
const deal = (over = {}) => ({ ...base, ...over });
const costFn = (mv) => (p) => acquisitionCosts(p, { fairValue: mv });
const exit = (d, id) => onSaleExits(d).find((e) => e.id === id);

describe("on-sale fee", () => {
  it("is R100 000 below R1m", () => {
    expect(onSaleFee({ marketValue: 999999 })).toBe(100000);
    expect(onSaleFee({ marketValue: 400000 })).toBe(100000);
  });
  it("is 10% of market value from R1m (both rules agree at R1m)", () => {
    expect(onSaleFee({ marketValue: 1000000 })).toBe(100000);
    expect(onSaleFee({ marketValue: 1000001 })).toBeCloseTo(100000.1, 5);
    expect(onSaleFee({ marketValue: 2500000 })).toBe(250000);
  });
  it("never uses ARV or the price", () => {
    expect(onSaleFee({ marketValue: 900000, arv: 5000000, askingPrice: 4000000 })).toBe(100000);
  });
});

describe("on-sale exits", () => {
  it("A retail is 90% of market value, no repairs", () => {
    expect(exit(deal(), "retail").price).toBe(810000);
  });
  it("B landlord is midpoint rent × 12 ÷ yield − repairs", () => {
    expect(exit(deal(), "landlord").price).toBeCloseTo(9000 * 12 / 0.10 - 250000, 6);
  });
  it("B uses the region's yield: CT 10%, Gauteng 12%, rest 14%", () => {
    const at = (address) => exit(deal({ address, repairs: {} }), "landlord").price;
    expect(at("5 Main Rd, Sea Point 8005")).toBeCloseTo(1080000, 6);
    expect(at("3 Rivonia Rd, Sandton 2196")).toBeCloseTo(900000, 6);
    expect(at("1 Church St, Pretoria 0002")).toBeCloseTo(900000, 6);
    expect(at("9 Long St, Kimberley 8301")).toBeCloseTo(108000 / 0.14, 6);
    expect(at("somewhere unknown")).toBeCloseTo(108000 / 0.14, 6);
    expect(landlordYield({ address: "Sandton 2196" }).yield).toBe(0.12);
  });
  it("C flipper is 70% ARV − repairs", () => {
    expect(exit(deal(), "flipper").price).toBeCloseTo(980000 - 250000, 6);
  });
  it("C flipper is 80% ARV − repairs only when area = 5", () => {
    expect(exit(deal({ areaScore: 5 }), "flipper").price).toBeCloseTo(1120000 - 250000, 6);
    expect(exit(deal({ areaScore: 4 }), "flipper").price).toBeCloseTo(730000, 6);
    expect(exit(deal({ areaScore: null }), "flipper").price).toBeCloseTo(730000, 6);
  });
  it("an exit without its inputs has no price", () => {
    const e = onSaleExits({});
    expect(e.map((x) => x.price)).toEqual([null, null, null]);
    expect(exit(deal({ rentLow: 0, rentHigh: 0 }), "landlord").needs).toBe("the rent range");
  });
});

describe("seller price", () => {
  it("uses the agreed on-sale price when entered, else the asking price", () => {
    expect(sellerPrice(deal()).price).toBe(300000);
    expect(sellerPrice(deal({ agreedPrices: { onSale: 450000 } }))).toMatchObject({ price: 450000, source: "agreed" });
    expect(sellerPrice(deal({ agreedPrices: { onSale: 0 } })).source).toBe("asking");
  });
});

describe("maximum offer", () => {
  it("solves base and exit budgets for price + costs, takes the lower, rounds down to R5k", () => {
    const r = analyseOnSale(deal());
    expect(r.fee).toBe(100000);
    expect(r.repairs).toBe(250000);
    expect(r.base.budget).toBeCloseTo(630000, 6);
    expect(r.bestExit.id).toBe("landlord");
    expect(r.exitBudget).toBeCloseTo(730000, 6);
    expect(r.maxFromBase).toBe(maxPriceWithinBudget(630000, costFn(900000)));
    expect(r.maxFromExit).toBe(maxPriceWithinBudget(730000, costFn(900000)));
    // Price + its own costs fits the base budget.
    expect(r.maxFromBase + acquisitionCosts(r.maxFromBase, { fairValue: 900000 }).total).toBeLessThanOrEqual(630000);
    expect(r.binding).toBe("base");
    expect(r.maximumOffer).toBe(Math.floor(Math.min(r.maxFromBase, r.maxFromExit) / 5000) * 5000);
    expect(r.maximumOffer % 5000).toBe(0);
    expect(r.maximumOffer).toBeLessThanOrEqual(r.maxFromBase);
  });
  it("takes the lower of the two limits", () => {
    const flat = () => 10000; // stub costs: R10k at any price
    expect(maximumOfferFrom(500000, 800000, flat)).toEqual({
      maxFromBase: 490000, maxFromExit: 790000, binding: "base", maximumOffer: 490000,
    });
    expect(maximumOfferFrom(800000, 500000, flat)).toEqual({
      maxFromBase: 790000, maxFromExit: 490000, binding: "exit", maximumOffer: 490000,
    });
  });
  it("rounds down to the nearest R5 000, never up", () => {
    const flat = () => 10000;
    expect(maximumOfferFrom(504999, 900000, flat).maximumOffer).toBe(490000);
    expect(maximumOfferFrom(509999, 900000, flat).maximumOffer).toBe(495000);
    expect(maximumOfferFrom(515000, 900000, flat).maximumOffer).toBe(505000);
  });
  it("a budget at or below zero gives no offer; a missing one gives null", () => {
    expect(maximumOfferFrom(-5, 100000).maximumOffer).toBe(0);
    expect(maximumOfferFrom(null, 100000).maximumOffer).toBeNull();
  });
  it("with ARV entered, the flipper exit keeps the exit limit at or above the base", () => {
    for (const areaScore of [3, 5]) {
      const r = analyseOnSale(deal({ areaScore, rentLow: 0, rentHigh: 0, marketValue: 500000 }));
      expect(r.exitBudget).toBeGreaterThanOrEqual(r.base.budget);
      expect(r.binding).toBe("base");
    }
  });
});

describe("verdict", () => {
  it("Yes when the seller's price is at or below the maximum, with headroom in R and %", () => {
    const r = analyseOnSale(deal({ askingPrice: 300000 }));
    expect(r.verdict).toBe("yes");
    const amount = r.maximumOffer - 300000;
    expect(r.headroom.amount).toBe(amount);
    expect(r.headroom.pct).toBeCloseTo((amount / 300000) * 100, 6);
    expect(r.headline).toMatch(/^Yes – R[\d\s]+ headroom$/);
    expect(r.rules.every((x) => x.ok)).toBe(true);
  });
  it("Yes at exactly the maximum (zero headroom)", () => {
    const max = analyseOnSale(deal()).maximumOffer;
    const r = analyseOnSale(deal({ askingPrice: max }));
    expect(r.verdict).toBe("yes");
    expect(r.headroom.amount).toBe(0);
    expect(r.offer).toBe(max);
  });
  it("never offers more than the ask", () => {
    const r = analyseOnSale(deal({ askingPrice: 300000 }));
    expect(r.maximumOffer).toBeGreaterThan(300000);
    expect(r.offer).toBe(300000);
    expect(r.costsAtOffer.total).toBe(acquisitionCosts(300000, { fairValue: 900000 }).total);
  });
  it("No when the ask is above the maximum; figures and the broken rule still show", () => {
    const r = analyseOnSale(deal({ askingPrice: 800000 }));
    expect(r.verdict).toBe("no");
    expect(r.offer).toBe(r.maximumOffer);
    const rule = r.rules.find((x) => x.id === "withinMaximum");
    expect(rule.ok).toBe(false);
    expect(rule.value).toBe(800000 - r.maximumOffer);
    expect(rule.reason).toContain("above the maximum offer");
    expect(r.headline).toMatch(/^No – asking price R[\d\s]+ above the maximum$/);
    expect(r.headroom).toBeNull();
    expect(r.exits.every((e) => e.price !== null)).toBe(true);
  });
  it("uses the agreed price over the asking price", () => {
    const r = analyseOnSale(deal({ askingPrice: 300000, agreedPrices: { onSale: 900000 } }));
    expect(r.verdict).toBe("no");
    expect(r.headline).toContain("agreed price");
  });
  it("hard No on area 1 or occupancy 1, figures still worked out", () => {
    const a = analyseOnSale(deal({ areaScore: 1 }));
    expect(a.verdict).toBe("no");
    expect(a.headline).toMatch(/^No – area 1/);
    expect(a.rules.find((x) => x.id === "neverBuy").ok).toBe(false);
    expect(a.maximumOffer).toBeGreaterThan(0);
    const o = analyseOnSale(deal({ occupancyScore: 1 }));
    expect(o.verdict).toBe("no");
    expect(o.headline).toContain("occupancy 1");
  });
  it("hard No wins even when essentials are missing", () => {
    const r = analyseOnSale({ areaScore: 1 });
    expect(r.verdict).toBe("no");
  });
  it("Can't assess yet when essentials are missing — not a fake No", () => {
    expect(analyseOnSale({}).verdict).toBe("incomplete");
    expect(analyseOnSale({}).headline).toBe("Can't assess yet – enter ARV, market value and the asking price");
    const r = analyseOnSale(deal({ askingPrice: 0 }));
    expect(r.verdict).toBe("incomplete");
    expect(r.headline).toBe("Can't assess yet – enter the asking price");
    expect(r.missing).toEqual(["the asking price"]);
    expect(r.maximumOffer).toBeGreaterThan(0); // figures still show
    expect(analyseOnSale(deal({ arv: 0 })).missing).toEqual(["ARV"]);
    expect(analyseOnSale(deal({ marketValue: 0 })).missing).toEqual(["market value"]);
  });
  it("No room for an offer when repairs eat everything", () => {
    const r = analyseOnSale(deal({ repairs: { kitchen: true, mainBathroom: true, ensuite: true, painting: true, flooring: true }, arv: 700000 }));
    expect(r.maximumOffer).toBe(0);
    expect(r.verdict).toBe("no");
    expect(r.headline).toBe("No – no room for an offer");
  });
  it("blank deal never gives NaN", () => {
    const r = analyseOnSale({});
    expect(JSON.stringify(r)).not.toContain("NaN");
  });
});
