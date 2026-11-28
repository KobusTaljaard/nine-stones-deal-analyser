import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Verdict, { formatPct } from "./Verdict.jsx";
import OnSaleTab from "./OnSaleTab.jsx";
import { rand } from "../num.js";

const html = (result) => renderToStaticMarkup(createElement(Verdict, { result }));

describe("Verdict frame", () => {
  it("Yes shows the headline and the gap in R and %", () => {
    const out = html({
      verdict: "yes",
      headline: "Yes – R80 000 headroom",
      rules: [{ id: "a", label: "Rule", ok: true, reason: "fine" }],
      headroom: { askLabel: "Seller asks", ask: 400000, maxLabel: "Maximum offer", max: 480000, amount: 80000, pct: 20 },
    });
    expect(out).toContain("nsa-vd-yes");
    expect(out).toContain("Yes – R80 000 headroom");
    expect(out).toContain(rand(80000));
    expect(out).toContain("20%");
    expect(out).not.toContain("nsa-vd-broken");
  });
  it("No shows each broken rule with its reason, in red", () => {
    const out = html({
      verdict: "no",
      headline: "No – instalment 28% above rent",
      rules: [
        { id: "a", label: "Instalment", ok: false, reason: "28% above the rent midpoint" },
        { id: "b", label: "Price cap", ok: false, reason: "above R2m" },
        { id: "c", label: "Area", ok: true, reason: "ok" },
      ],
    });
    expect(out).toContain("nsa-vd-no");
    expect((out.match(/nsa-vd-broken/g) || []).length).toBe(2);
    expect(out).toContain("28% above the rent midpoint");
    expect(out).toContain("above R2m");
    expect(out).not.toContain(">ok<");
  });
  it("shows amber warnings on a Yes", () => {
    const out = html({ verdict: "yes", headline: "Yes", rules: [{ id: "w", label: "Instalment", ok: true, warn: true, reason: "close to rent" }] });
    expect(out).toContain("nsa-vd-warn");
  });
  it("incomplete is muted, not a No", () => {
    const out = html({ verdict: "incomplete", headline: "Can't assess yet – enter ARV", rules: [] });
    expect(out).toContain("nsa-vd-incomplete");
    expect(out).not.toContain("nsa-vd-no\"");
  });
  it("formats percentages", () => {
    expect(formatPct(12.345)).toBe("12.3%");
    expect(formatPct(NaN)).toBe("0%");
  });
});

describe("On-sale tab", () => {
  const deal = {
    marketValue: 900000, arv: 1400000, rentLow: 8000, rentHigh: 10000,
    address: "12 Oak St, Durbanville 7550", askingPrice: 300000, areaScore: 4, occupancyScore: 5,
    propertyType: "freestanding", sizeM2: 150, repairs: { kitchen: true }, bondBalance: 100000,
  };
  const render = (d) => renderToStaticMarkup(createElement(OnSaleTab, { deal: d }));
  it("renders verdict, offers, three exits, costs at the offer and the seller net", () => {
    const out = render(deal);
    expect(out).toContain("nsa-vd-yes");
    expect(out).toContain("Exit A – Retail buyer");
    expect(out).toContain("Exit B – Landlord-investor");
    expect(out).toContain("Exit C – Fix-and-flipper");
    expect(out).toContain("Maximum offer");
    expect(out).toContain(`At your offer of ${rand(300000)}`);
    expect(out).toContain("What the seller nets at your offer");
    expect(out).not.toContain("NaN");
  });
  it("a No still shows every figure", () => {
    const out = render({ ...deal, askingPrice: 2000000 });
    expect(out).toContain("nsa-vd-no");
    expect(out).toContain("nsa-vd-broken");
    expect(out).toContain("Exit C – Fix-and-flipper");
    expect(out).toContain("Your acquisition costs");
  });
  it("a blank deal shows Can't assess yet, without NaN", () => {
    const out = render({});
    expect(out).toContain("Can&#x27;t assess yet");
    expect(out).not.toContain("NaN");
  });
});
