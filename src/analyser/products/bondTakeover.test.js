import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { rand } from "../num.js";
import BondTakeoverTab from "../tabs/BondTakeoverTab.jsx";
import {
  analyseBondTakeover,
  maximumOffer,
  instalmentCheck,
  bandZone,
  priceBand,
  cashYouNeed,
  sellerPrice,
  RECORDAL_FEE,
} from "./bondTakeover.js";

// A worked deal: market value R1m, no repairs, rent R9k–R11k (midpoint R10k),
// instalment R9k (10% below), asking R800k, bond R600k, no arrears.
const base = {
  marketValue: 1_000_000,
  askingPrice: 800_000,
  bondBalance: 600_000,
  bondInstalment: 9_000,
  ratesArrears: 0,
  leviesArrears: 0,
  bondArrears: 0,
  rentLow: 9_000,
  rentHigh: 11_000,
  areaScore: 4,
  conditionScore: 3,
  occupancyScore: 5,
  propertyType: "freestanding",
  sizeM2: 150,
  repairs: {},
};
const deal = (over = {}) => ({ ...base, ...over });
const rule = (r, id) => r.rules.find((x) => x.id === id);

describe("maximum offer", () => {
  it("is 90% of market value", () => {
    expect(maximumOffer(deal())).toBe(900_000);
  });
  it("takes off ticked repairs", () => {
    expect(maximumOffer(deal({ repairs: { kitchen: true } }))).toBe(650_000);
  });
  it("rounds down to R5 000", () => {
    expect(maximumOffer(deal({ marketValue: 1_005_000 }))).toBe(900_000); // 904 500
    expect(maximumOffer(deal({ marketValue: 1_011_111 }))).toBe(905_000); // 909 999.9
  });
  it("is never negative", () => {
    expect(maximumOffer(deal({ marketValue: 200_000, repairs: { kitchen: true } }))).toBe(0);
  });
});

describe("seller price", () => {
  it("uses the asking price when nothing is agreed", () => {
    expect(sellerPrice(deal())).toMatchObject({ price: 800_000, source: "asking" });
  });
  it("uses the agreed bond takeover price when entered", () => {
    const d = deal({ agreedPrices: { onSale: 500_000, bondTakeover: 700_000, partnership: 0 } });
    expect(sellerPrice(d)).toMatchObject({ price: 700_000, source: "agreed" });
  });
});

describe("instalment vs rent midpoint", () => {
  const at = (bondInstalment) => instalmentCheck(deal({ bondInstalment }));
  it("is green below and exactly at the midpoint", () => {
    expect(at(9_000).tone).toBe("green");
    expect(at(10_000).tone).toBe("green");
    expect(at(10_000).pct).toBe(0);
  });
  it("is amber just above the midpoint and at exactly +20%", () => {
    expect(at(10_001).tone).toBe("amber");
    expect(at(12_000).tone).toBe("amber");
    expect(at(12_000).pct).toBeCloseTo(20, 9);
  });
  it("is red beyond +20%", () => {
    expect(at(12_001).tone).toBe("red"); // +20.01%
    expect(at(12_001).pct).toBeCloseTo(20.01, 9);
  });
  it("reports % below as negative", () => {
    expect(at(9_000).pct).toBeCloseTo(-10, 9);
  });
  it("is null until both are entered", () => {
    expect(instalmentCheck(deal({ bondInstalment: 0 }))).toBeNull();
    expect(instalmentCheck(deal({ rentLow: 0, rentHigh: 0 }))).toBeNull();
  });
  it("red is a No and a lower price doesn't fix it", () => {
    const r = analyseBondTakeover(deal({ bondInstalment: 12_001, askingPrice: 600_000 }));
    expect(r.verdict).toBe("no");
    expect(r.headline).toBe("No – instalment 20% above rent");
    expect(rule(r, "instalment").reason).toMatch(/lower price doesn't fix/);
  });
  it("amber is a Yes with a warning", () => {
    const r = analyseBondTakeover(deal({ bondInstalment: 12_000 }));
    expect(r.verdict).toBe("yes");
    expect(rule(r, "instalment")).toMatchObject({ ok: true, warn: true });
  });
  it("green gives no warning", () => {
    const r = analyseBondTakeover(deal());
    expect(rule(r, "instalment")).toMatchObject({ ok: true, warn: false });
  });
});

describe("price vs market value", () => {
  it("passes at exactly 90%", () => {
    const r = analyseBondTakeover(deal({ askingPrice: 900_000 }));
    expect(rule(r, "priceVsMarket").ok).toBe(true);
    expect(r.verdict).toBe("yes");
    expect(r.headroom.amount).toBe(0);
  });
  it("is red above 90%", () => {
    const r = analyseBondTakeover(deal({ askingPrice: 900_001 }));
    expect(rule(r, "priceVsMarket").ok).toBe(false);
    expect(r.verdict).toBe("no");
    expect(r.headline).toBe("No – asking price is 90% of market value");
    // no second red line for the same over-pricing
    expect(rule(r, "withinMaximum")).toBeUndefined();
  });
  it("repairs pull the maximum below 90%: within 90% but above the maximum is a No", () => {
    const r = analyseBondTakeover(deal({ askingPrice: 700_000, repairs: { kitchen: true } }));
    expect(rule(r, "priceVsMarket").ok).toBe(true);
    expect(rule(r, "withinMaximum").ok).toBe(false);
    expect(r.headline).toBe(`No – asking price ${rand(50_000)} above the maximum`);
    expect(r.offer).toBe(650_000);
  });
});

describe("price band", () => {
  const zone = (p) => bandZone(p).id;
  it("below R500k is yellow, below the target band", () => {
    expect(zone(499_999)).toBe("below");
    expect(bandZone(499_999)).toMatchObject({ tone: "yellow", warn: true });
  });
  it("R500k starts the band (yellow)", () => {
    expect(zone(500_000)).toBe("low");
    expect(bandZone(500_000).tone).toBe("yellow");
    expect(zone(599_999)).toBe("low");
  });
  it("R600k shades from yellow toward green", () => {
    expect(zone(600_000)).toBe("rising");
    expect(zone(749_999)).toBe("rising");
  });
  it("R750k is the ideal (green)", () => {
    expect(zone(750_000)).toBe("ideal");
    expect(bandZone(750_000).tone).toBe("green");
    expect(zone(1_499_999)).toBe("ideal");
  });
  it("R1.5m+ is yellow with a warning", () => {
    expect(zone(1_500_000)).toBe("high");
    expect(bandZone(1_500_000)).toMatchObject({ tone: "yellow", warn: true });
    expect(zone(1_799_999)).toBe("high");
  });
  it("R1.8m–R2m is yellow, a warning not a No", () => {
    expect(zone(1_800_000)).toBe("top");
    expect(zone(2_000_000)).toBe("top");
    expect(bandZone(2_000_000)).toMatchObject({ tone: "yellow", warn: true });
    expect(bandZone(2_000_000).no).toBeUndefined();
  });
  it("above R2m is a hard No", () => {
    expect(zone(2_000_001)).toBe("over");
    expect(bandZone(2_000_001).no).toBe(true);
  });

  // Market value R3m (max R2.7m) so the band, not 90%, decides.
  const big = (askingPrice) => analyseBondTakeover(deal({ marketValue: 3_000_000, askingPrice, bondBalance: 0 }));
  it("verdict at each band edge", () => {
    expect(big(499_999)).toMatchObject({ verdict: "yes" });
    expect(rule(big(499_999), "priceBand")).toMatchObject({ ok: true, warn: true });
    expect(rule(big(500_000), "priceBand")).toMatchObject({ ok: true, warn: false });
    expect(rule(big(600_000), "priceBand")).toMatchObject({ ok: true, warn: false });
    expect(rule(big(750_000), "priceBand")).toMatchObject({ ok: true, warn: false, tone: "green" });
    expect(rule(big(1_500_000), "priceBand")).toMatchObject({ ok: true, warn: true, tone: "yellow" });
    expect(rule(big(1_800_000), "priceBand")).toMatchObject({ ok: true, warn: true, tone: "yellow" });
    expect(big(2_000_000).verdict).toBe("yes");
    const over = big(2_000_001);
    expect(over.verdict).toBe("no");
    expect(over.headline).toBe(`No – price ${rand(2_000_001)} is above R2m`);
  });
  it("market value may exceed R2m", () => {
    expect(big(1_000_000).verdict).toBe("yes");
  });
  it("is judged on Kobus's price (the offer), never above the seller's ask", () => {
    const r = big(1_000_000);
    expect(r.offer).toBe(1_000_000);
    expect(r.band.price).toBe(1_000_000);
  });
  it("places the marker on the bar and clamps it", () => {
    expect(priceBand(300_000).markerPct).toBe(0);
    expect(priceBand(100_000).markerPct).toBe(0);
    expect(priceBand(1_300_000).markerPct).toBeCloseTo(50, 9);
    expect(priceBand(9_000_000).markerPct).toBe(100);
    const segs = priceBand(1_000_000).segments;
    expect(segs.reduce((s, x) => s + x.width, 0)).toBeCloseTo(100, 9);
  });
});

describe("cash you need", () => {
  it("is the agreed deposit plus the R15 000 recordal fee, not the seller's equity", () => {
    const c = cashYouNeed(deal({ depositMode: "rand", depositValue: 25_000 }), 800_000);
    expect(c.deposit).toBe(25_000);
    expect(c.recordalFee).toBe(RECORDAL_FEE);
    expect(c.total).toBe(40_000);
    expect(c.balance).toBe(775_000);
  });
  it("aims at a R0 deposit: cash you need is then the recordal fee alone", () => {
    const c = cashYouNeed(deal(), 800_000);
    expect(c.deposit).toBe(0);
    expect(c.total).toBe(RECORDAL_FEE);
    expect(c.balance).toBe(800_000);
  });
  it("a % deposit is converted with market value", () => {
    const c = cashYouNeed(deal({ depositMode: "pct", depositValue: 2 }), 800_000);
    expect(c.deposit).toBe(20_000);
    expect(c.balance).toBe(780_000);
  });
  it("lists bond balance and each arrears type separately against the price", () => {
    const c = cashYouNeed(deal({ ratesArrears: 5_000, leviesArrears: 3_000, bondArrears: 12_000 }), 800_000);
    expect(c).toMatchObject({ bondBalance: 600_000, bondArrears: 12_000, ratesArrears: 5_000, leviesArrears: 3_000 });
    expect(c.owed).toBe(620_000);
    expect(c.equity).toBe(180_000);
    expect(c.shortfall).toBe(0);
  });
  it("arrears don't change the cash you need", () => {
    const c = cashYouNeed(deal({ bondArrears: 50_000, depositValue: 10_000 }), 800_000);
    expect(c.total).toBe(10_000 + RECORDAL_FEE);
  });
  it("shows a shortfall when the price is below bond + all arrears", () => {
    const c = cashYouNeed(deal({ bondBalance: 790_000, bondArrears: 10_000, ratesArrears: 15_000, leviesArrears: 5_000 }), 800_000);
    expect(c.equity).toBe(-20_000);
    expect(c.sellerEquity).toBe(0);
    expect(c.shortfall).toBe(20_000);
    expect(c.total).toBe(RECORDAL_FEE);
  });
  it("reads an old single arrears as rates arrears", () => {
    const c = cashYouNeed(deal({ arrears: 20_000 }), 800_000);
    expect(c.ratesArrears).toBe(20_000);
    expect(c.sellerEquity).toBe(180_000);
  });
  it("no shortfall at exactly bond + arrears", () => {
    expect(cashYouNeed(deal({ bondBalance: 800_000 }), 800_000)).toMatchObject({ equity: 0, shortfall: 0 });
  });
  it("is worked out at the offer", () => {
    const r = analyseBondTakeover(deal({ askingPrice: 950_000, bondBalance: 0, depositValue: 30_000 }));
    expect(r.offer).toBe(900_000);
    expect(r.cash.total).toBe(45_000);
    expect(r.cash.balance).toBe(870_000);
  });
  it("the recordal fee doesn't change the maximum or the Yes/No", () => {
    const r = analyseBondTakeover(deal({ askingPrice: 900_000 }));
    expect(r.maximumOffer).toBe(900_000);
    expect(r.verdict).toBe("yes");
  });
  it("the tab shows the deposit, the balance and each arrears line, with a yellow shortfall", () => {
    const d = deal({ bondBalance: 790_000, bondArrears: 10_000, ratesArrears: 15_000, leviesArrears: 5_000, depositValue: 12_000 });
    const html = renderToStaticMarkup(createElement(BondTakeoverTab, { deal: d }));
    expect(html).toContain("Aim for R0; covers arrears, moving costs or other debt as agreed");
    expect(html).toContain("Balance paid by instalments");
    expect(html).toContain(rand(788_000));
    expect(html).toContain(rand(27_000));
    for (const label of ["Bond arrears", "Rates arrears", "Levies arrears"]) expect(html).toContain(label);
    expect(html).toContain("nsb-short-box");
    expect(html).toContain(`Shortfall of ${rand(20_000)}`);
    expect(html).not.toContain("Seller&#x27;s equity");
  });
  it("a shortfall doesn't change the verdict", () => {
    const r = analyseBondTakeover(deal({ bondBalance: 850_000 }));
    expect(r.cash.shortfall).toBe(50_000);
    expect(r.verdict).toBe("yes");
  });
});

describe("verdict", () => {
  it("Yes with headroom in rand and % of the seller's price", () => {
    const r = analyseBondTakeover(deal());
    expect(r.verdict).toBe("yes");
    expect(r.headline).toBe(`Yes – ${rand(100_000)} headroom`);
    expect(r.headroom).toMatchObject({ ask: 800_000, max: 900_000, amount: 100_000, askLabel: "Seller asks" });
    expect(r.headroom.pct).toBeCloseTo(12.5, 9);
  });
  it("area 1 is a hard No", () => {
    const r = analyseBondTakeover(deal({ areaScore: 1 }));
    expect(r.verdict).toBe("no");
    expect(r.headline).toMatch(/^No – area 1/);
  });
  it("occupancy 1 is a hard No, even with inputs missing", () => {
    const r = analyseBondTakeover({ occupancyScore: 1 });
    expect(r.verdict).toBe("no");
    expect(r.headline).toMatch(/^No – occupancy 1/);
  });
  it("a never-buy property type is a hard No, named, even with inputs missing", () => {
    expect(analyseBondTakeover(deal({ neverBuyCondition: "unfinished" })).headline).toBe("No – unfinished house – never buy");
    const r = analyseBondTakeover({ neverBuyCondition: "vacantLand" });
    expect(r.verdict).toBe("no");
    expect(r.headline).toBe("No – vacant land – never buy");
  });
  it("is incomplete until the essentials are entered", () => {
    const r = analyseBondTakeover({});
    expect(r.verdict).toBe("incomplete");
    expect(r.headline).toBe(
      "Can't assess yet – enter market value, the asking price, the bond instalment and the rent range",
    );
    expect(r.headroom).toBeNull();
  });
  it("names only what is missing", () => {
    const r = analyseBondTakeover(deal({ bondInstalment: 0 }));
    expect(r.verdict).toBe("incomplete");
    expect(r.missing).toEqual(["the bond instalment"]);
  });
  it("any red is a No; amber only stays a Yes", () => {
    const amber = analyseBondTakeover(deal({ bondInstalment: 11_000, marketValue: 3_000_000, askingPrice: 1_600_000 }));
    expect(amber.verdict).toBe("yes");
    expect(amber.rules.filter((x) => x.warn).map((x) => x.id)).toEqual(["instalment", "priceBand"]);
    const red = analyseBondTakeover(deal({ bondInstalment: 13_000, askingPrice: 950_000 }));
    expect(red.verdict).toBe("no");
    expect(red.rules.filter((x) => !x.ok).map((x) => x.id)).toEqual(["instalment", "priceVsMarket"]);
  });
  it("survives blank and junk input", () => {
    expect(() => analyseBondTakeover(null)).not.toThrow();
    expect(analyseBondTakeover({ marketValue: "abc" }).verdict).toBe("incomplete");
  });
});
