import { describe, it, expect } from "vitest";
import {
  analysePartnership,
  monthlyInstalment,
  partnershipTerms,
  partnershipMaximum,
  partnershipCashFlow,
  sellerPrice,
  doorsOf,
  RECORDAL_FEE,
} from "./partnership.js";
import { rand } from "../num.js";

// A worked deal: market value R1m, asking R900k, rent R12k–R14k (midpoint R13k),
// rates R800, no levies, insurance R500, no deposit, no repairs.
const base = {
  marketValue: 1000000,
  askingPrice: 900000,
  rentLow: 12000,
  rentHigh: 14000,
  rates: 800,
  levies: 0,
  insurance: 500,
  depositMode: "pct",
  depositValue: 0,
  doors: 1,
  areaScore: 3,
  conditionScore: 3,
  occupancyScore: 4,
  propertyType: "freestanding",
  sizeM2: 150,
  repairs: {},
};
const deal = (over = {}) => ({ ...base, ...over });
const line = (cf, id) => cf.lines.find((l) => l.id === id).amount;

describe("instalment", () => {
  it("is standard monthly amortisation at 7% over 30 years", () => {
    // Known value: R1 000 000 at 7% over 30 years is R6 653.02 a month.
    expect(monthlyInstalment(1000000)).toBeCloseTo(6653.02, 2);
    expect(monthlyInstalment(500000)).toBeCloseTo(3326.51, 2);
  });
  it("is 0 on a zero or negative principal", () => {
    expect(monthlyInstalment(0)).toBe(0);
    expect(monthlyInstalment(-10)).toBe(0);
  });
  it("is charged on the offer price less the rand deposit", () => {
    const d = deal({ depositMode: "rand", depositValue: 100000 });
    const cf = partnershipCashFlow(d, 800000);
    expect(cf.principal).toBe(700000);
    expect(cf.instalment).toBeCloseTo(monthlyInstalment(700000), 6);
  });
});

describe("terms by deposit", () => {
  it("0% deposit: 120% of market value, no early settlement, minimum term 20 years", () => {
    const t = partnershipTerms(deal());
    expect(t).toMatchObject({ zeroDeposit: true, maxPct: 1.2, settlementYears: null, minTermYears: 20 });
    expect(partnershipMaximum(deal()).maximum).toBe(1200000);
  });
  it("5% deposit: 95% of market value, settlement after 15 years", () => {
    const t = partnershipTerms(deal({ depositValue: 5 }));
    expect(t.maxPct).toBeCloseTo(0.95, 10);
    expect(t.settlementYears).toBe(15);
    expect(partnershipMaximum(deal({ depositValue: 5 })).maximum).toBe(950000);
  });
  it("9.99% deposit: still 15 years; max rounded down to R5k", () => {
    const t = partnershipTerms(deal({ depositValue: 9.99 }));
    expect(t.settlementYears).toBe(15);
    // 90.01% × R1m = R900 100 → R900 000
    expect(partnershipMaximum(deal({ depositValue: 9.99 })).maximum).toBe(900000);
  });
  it("10% deposit: 90% of market value, settlement after 10 years", () => {
    const t = partnershipTerms(deal({ depositValue: 10 }));
    expect(t.settlementYears).toBe(10);
    expect(t.minTermYears).toBe(null);
    expect(partnershipMaximum(deal({ depositValue: 10 })).maximum).toBe(900000);
  });
  it("a rand deposit is converted to a % of market value", () => {
    const d = deal({ depositMode: "rand", depositValue: 80000 }); // 8%
    const t = partnershipTerms(d);
    expect(t.depositPct).toBeCloseTo(8, 10);
    expect(t.settlementYears).toBe(15);
    expect(partnershipMaximum(d).maximum).toBe(920000);
    const d15 = deal({ depositMode: "rand", depositValue: 150000 }); // 15%
    expect(partnershipTerms(d15).settlementYears).toBe(10);
    expect(partnershipMaximum(d15).maximum).toBe(850000);
  });
  it("repairs come off the maximum before rounding down to R5k", () => {
    // 150 m² painting = R46 000 + R80 × 150 = R58 000; 120% × R1m − R58 000 = R1 142 000 → R1 140 000.
    const m = partnershipMaximum(deal({ repairs: { painting: true } }));
    expect(m.repairs).toBe(58000);
    expect(m.maximum).toBe(1140000);
  });
});

describe("seller price", () => {
  it("uses the agreed partnership price when entered, else the asking price", () => {
    expect(sellerPrice(deal()).price).toBe(900000);
    expect(sellerPrice(deal({ agreedPrices: { partnership: 950000, onSale: 1 } }))).toMatchObject({ price: 950000, source: "agreed" });
  });
});

describe("cash flow", () => {
  it("is rent − instalment − rates − levies − insurance − 5% maintenance − 5% vacancy", () => {
    const cf = partnershipCashFlow(deal({ levies: 300 }), 900000);
    const inst = monthlyInstalment(900000);
    expect(line(cf, "rent")).toBe(13000);
    expect(line(cf, "instalment")).toBeCloseTo(-inst, 6);
    expect(line(cf, "rates")).toBe(-800);
    expect(line(cf, "levies")).toBe(-300);
    expect(line(cf, "insurance")).toBe(-500);
    expect(line(cf, "maintenance")).toBe(-650);
    expect(line(cf, "vacancy")).toBe(-650);
    expect(cf.net).toBeCloseTo(13000 - inst - 800 - 300 - 500 - 1300, 2);
  });
  it("uses the R500 insurance default when the field is blank", () => {
    const cf = partnershipCashFlow(deal({ insurance: undefined }), 900000);
    expect(line(cf, "insurance")).toBe(-500);
    expect(line(partnershipCashFlow(deal({ insurance: 0 }), 900000), "insurance")).toBe(-0);
  });
  it("doors default to 1 and never go below 1", () => {
    expect(doorsOf({})).toBe(1);
    expect(doorsOf({ doors: 0 })).toBe(1);
    expect(doorsOf({ doors: 3 })).toBe(3);
  });
});

// Rates set so the net cash flow lands exactly on the target at the offer price.
function ratesForNet(target, price = 900000, over = {}) {
  const d = deal(over);
  const rent = (d.rentLow + d.rentHigh) / 2;
  const inst = monthlyInstalment(price - (over.depositMode === "rand" ? over.depositValue || 0 : 0));
  return Math.round((rent * 0.9 - inst - d.levies - d.insurance - target) * 100) / 100;
}

describe("analysePartnership", () => {
  it("Yes with headroom on the worked deal", () => {
    const r = analysePartnership(deal());
    expect(r.verdict).toBe("yes");
    expect(r.maximum).toBe(1200000);
    expect(r.offer).toBe(900000);
    expect(r.headline).toBe(`Yes – ${rand(300000)} headroom`);
    expect(r.headroom).toMatchObject({ ask: 900000, max: 1200000, amount: 300000 });
    expect(r.headroom.pct).toBeCloseTo(33.33, 2);
    expect(r.instalment).toBeCloseTo(monthlyInstalment(900000), 6);
  });

  it("cash flow exactly R500 a door is a Yes", () => {
    const r = analysePartnership(deal({ rates: ratesForNet(500) }));
    expect(r.cashFlow.net).toBeCloseTo(500, 2);
    expect(r.verdict).toBe("yes");
  });

  it("R1 below R500 a door is a hard No with the shortfall in rand", () => {
    const r = analysePartnership(deal({ rates: ratesForNet(499) }));
    expect(r.verdict).toBe("no");
    expect(r.cashFlow.shortfall).toBeCloseTo(1, 2);
    expect(r.headline).toBe("No – R1 a month short of R500 a door");
    expect(r.rules.find((x) => x.id === "cashFlow").ok).toBe(false);
  });

  it("multiple doors need R500 each", () => {
    const rates = ratesForNet(1200);
    expect(analysePartnership(deal({ rates, doors: 2 })).verdict).toBe("yes");
    const r = analysePartnership(deal({ rates, doors: 3 }));
    expect(r.verdict).toBe("no");
    expect(r.cashFlow.required).toBe(1500);
    expect(r.headline).toBe("No – R300 a month short of R500 a door");
  });

  it("No when the seller's price is above the maximum", () => {
    const r = analysePartnership(deal({ depositValue: 10, askingPrice: 950000 }));
    expect(r.maximum).toBe(900000);
    expect(r.offer).toBe(900000);
    expect(r.verdict).toBe("no");
    expect(r.headline).toBe(`No – asking price ${rand(50000)} above the maximum`);
  });

  it("uses the offer price (never more than the seller asks) for the instalment", () => {
    const r = analysePartnership(deal({ askingPrice: 600000 }));
    expect(r.offer).toBe(600000);
    expect(r.instalment).toBeCloseTo(monthlyInstalment(600000), 6);
  });

  it("area 1 or occupancy 1 is a No, even before the figures", () => {
    expect(analysePartnership(deal({ areaScore: 1 })).verdict).toBe("no");
    const r = analysePartnership({ occupancyScore: 1 });
    expect(r.verdict).toBe("no");
    expect(r.headline).toMatch(/^No – occupancy 1/);
  });

  it("is incomplete without market value, asking price or rent", () => {
    const r = analysePartnership({});
    expect(r.verdict).toBe("incomplete");
    expect(r.missing).toEqual(["market value", "the asking price", "the rent range"]);
    expect(r.headline).toBe("Can't assess yet – enter market value, the asking price and the rent range");
    expect(r.maximum).toBe(null);
    expect(r.cashFlow).toBe(null);
    expect(analysePartnership(deal({ rentLow: 0, rentHigh: 0 })).verdict).toBe("incomplete");
  });

  it("cash you need is the deposit plus the R15 000 recordal fee, without changing the verdict", () => {
    const r = analysePartnership(deal({ depositMode: "rand", depositValue: 50000 }));
    expect(r.cashYouNeed).toEqual({ deposit: 50000, recordalFee: RECORDAL_FEE, total: 65000 });
    expect(r.maximum).toBe(950000);
    expect(r.verdict).toBe("yes");
    const pct = analysePartnership(deal({ depositValue: 5 }));
    expect(pct.cashYouNeed.total).toBe(65000);
  });
});

describe("other loans", () => {
  it("come off the monthly cash flow", async () => {
    const { partnershipCashFlow } = await import("./partnership.js");
    const base = { marketValue: 1_000_000, rentLow: 10_000, rentHigh: 10_000, depositMode: "pct", depositValue: 10, insurance: 0 };
    const a = partnershipCashFlow(base, 900_000);
    const b = partnershipCashFlow({ ...base, otherLoans: 1_000 }, 900_000);
    expect(a.net - b.net).toBeCloseTo(1_000, 2);
  });
});
