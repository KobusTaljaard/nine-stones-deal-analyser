import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BOND_CANCELLATION, BOND_CANCELLATION_LSSA, BOND_CANCELLATION_DEEDS, VAT_RATE,
  bondCancellationCost, sellerNet,
} from "./sellerNet.js";
import SellerNetBlock from "../tabs/SellerNetBlock.jsx";
import { rand } from "../num.js";

describe("bond cancellation", () => {
  it("is R3 375 + 15% VAT + R178 = R4 059.25", () => {
    expect(BOND_CANCELLATION_LSSA).toBe(3375);
    expect(VAT_RATE).toBe(0.15);
    expect(BOND_CANCELLATION_DEEDS).toBe(178);
    expect(BOND_CANCELLATION).toBeCloseTo(4059.25, 2);
  });
  it("applies only when there is a bond", () => {
    expect(bondCancellationCost({ bondBalance: 500000 })).toBeCloseTo(4059.25, 2);
    expect(bondCancellationCost({ bondBalance: 0 })).toBe(0);
    expect(bondCancellationCost({ bondBalance: "" })).toBe(0);
    expect(bondCancellationCost({})).toBe(0);
  });
});

describe("sellerNet", () => {
  it("no bond, no agent: seller nets the price", () => {
    const r = sellerNet({ bondBalance: 0, agentInvolved: false, ratesArrears: 0 }, 900000);
    expect(r).toEqual({ price: 900000, bondBalance: 0, bondArrears: 0, cancellation: 0, commission: 0,
      ratesArrears: 0, leviesArrears: 0, arrears: 0, net: 900000, shortfall: 0 });
  });
  it("with bond: balance and cancellation come off", () => {
    const r = sellerNet({ bondBalance: 600000 }, 900000);
    expect(r.cancellation).toBeCloseTo(4059.25, 2);
    expect(r.net).toBeCloseTo(900000 - 600000 - 4059.25, 2);
    expect(r.shortfall).toBe(0);
  });
  it("with agent: commission % incl. VAT of the price comes off", () => {
    const r = sellerNet({ agentInvolved: true, commissionPct: 7.5 }, 1000000);
    expect(r.commission).toBeCloseTo(75000, 2);
    expect(r.net).toBeCloseTo(925000, 2);
  });
  it("without agent: commission % is ignored", () => {
    expect(sellerNet({ agentInvolved: false, commissionPct: 7.5 }, 1000000).commission).toBe(0);
  });
  it("rates, levies and bond arrears each come off, kept separate", () => {
    const r = sellerNet({ ratesArrears: 10000, leviesArrears: 7000, bondArrears: 8000 }, 500000);
    expect(r.ratesArrears).toBe(10000);
    expect(r.leviesArrears).toBe(7000);
    expect(r.bondArrears).toBe(8000);
    expect(r.arrears).toBe(25000);
    expect(r.net).toBe(475000);
  });
  it("an old single arrears reads as rates arrears when the new fields are empty", () => {
    const r = sellerNet({ arrears: 25000 }, 500000);
    expect(r.ratesArrears).toBe(25000);
    expect(r.net).toBe(475000);
    expect(sellerNet({ arrears: 25000, leviesArrears: 1000 }, 500000).net).toBe(499000);
  });
  it("shortfall when costs exceed the price", () => {
    const deal = { bondBalance: 950000, agentInvolved: true, commissionPct: 5, ratesArrears: 4000, leviesArrears: 6000 };
    const r = sellerNet(deal, 900000);
    const expected = 900000 - 950000 - 4059.25 - 45000 - 10000;
    expect(r.net).toBeCloseTo(expected, 2);
    expect(r.shortfall).toBeCloseTo(-expected, 2);
  });
  it("never reduces the price itself", () => {
    expect(sellerNet({ bondBalance: 1, agentInvolved: true, commissionPct: 7.5, bondArrears: 9 }, 800000).price).toBe(800000);
  });
  it("blank or junk inputs never give NaN", () => {
    const deals = [{}, null, undefined,
      { bondBalance: "", ratesArrears: "", leviesArrears: "", bondArrears: "", commissionPct: "", agentInvolved: true },
      { bondBalance: "abc", ratesArrears: null, bondArrears: "x", arrears: "y" }];
    for (const deal of deals) {
      for (const price of ["", undefined, null, "x", 0]) {
        const r = sellerNet(deal, price);
        for (const v of Object.values(r)) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });
});

describe("SellerNetBlock", () => {
  const render = (props) => renderToStaticMarkup(createElement(SellerNetBlock, props));
  it("renders rows and the net, no shortfall when positive", () => {
    const html = render({ deal: { bondBalance: 600000 }, price: 900000 });
    expect(html).toContain("Bond cancellation");
    expect(html).toContain(rand(295941));
    expect(html).not.toContain("Shortfall");
    expect(html).not.toContain("NaN");
  });
  it("hides cancellation and commission rows when they do not apply", () => {
    const html = render({ deal: {}, price: 500000 });
    expect(html).not.toContain("Bond cancellation");
    expect(html).not.toContain("commission");
  });
  it("shows a red shortfall when net is negative", () => {
    const html = render({ deal: { bondBalance: 1000000 }, price: 900000, title: "Seller at this price" });
    expect(html).toContain("Seller at this price");
    expect(html).toContain("Shortfall");
    expect(html).toContain("nsa-sn-bad");
  });
  it("shows each arrears type on its own line", () => {
    const html = render({ deal: { bondBalance: 500000, ratesArrears: 3000, leviesArrears: 2000, bondArrears: 9000 }, price: 900000 });
    expect(html).toContain("Rates arrears");
    expect(html).toContain("Levies arrears");
    expect(html).toContain("Bond arrears");
    expect(html).toContain(rand(-9000));
    expect(html).not.toMatch(/>Arrears</);
  });
  it("hides arrears lines that are zero", () => {
    const html = render({ deal: { leviesArrears: 2000 }, price: 900000 });
    expect(html).toContain("Levies arrears");
    expect(html).not.toContain("Rates arrears");
    expect(html).not.toContain("Bond arrears");
  });
  it("blank deal renders without NaN", () => {
    expect(render({ deal: {}, price: "" })).not.toContain("NaN");
  });
});
