import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EXPLAINERS, RULE_EXPLAINERS, explainer } from "./text.js";
import Explainer, { ExplainerContent } from "./Explainer.jsx";
import { analyseOnSale } from "../products/onSale.js";
import { analyseBondTakeover } from "../products/bondTakeover.js";
import { analysePartnership } from "../products/partnership.js";
import OnSaleTab from "../tabs/OnSaleTab.jsx";
import BondTakeoverTab from "../tabs/BondTakeoverTab.jsx";
import PartnershipTab from "../tabs/PartnershipTab.jsx";

// ─── Sample deals: yes, each kind of no, incomplete ─────────────────────────

const base = {
  address: "12 Main Rd, Bellville 7530",
  propertyType: "freestanding",
  sizeM2: 150,
  marketValue: 1_000_000,
  arv: 1_400_000,
  rentLow: 8_000,
  rentHigh: 10_000,
  areaScore: 4,
  conditionScore: 4,
  occupancyScore: 4,
  bondBalance: 600_000,
  bondInstalment: 8_500,
  rates: 800,
  levies: 0,
  ratesArrears: 0,
  leviesArrears: 0,
  bondArrears: 0,
  repairs: {},
  depositMode: "pct",
  depositValue: 5,
};
const kitchen = { repairs: { kitchen: true } };

const DEALS = {
  onSale: [
    { ...base, askingPrice: 750_000 },                         // yes
    { ...base, askingPrice: 950_000 },                         // above the maximum
    { ...base, askingPrice: 750_000, areaScore: 1 },           // never buy
    { ...base, askingPrice: 750_000, occupancyScore: 1 },      // never buy
    { ...base, askingPrice: 750_000, neverBuyCondition: "vacantLand" }, // never buy
    { ...base, arv: 0 },                                       // incomplete
  ],
  bondTakeover: [
    { ...base, askingPrice: 850_000 },                         // yes
    { ...base, askingPrice: 850_000, bondInstalment: 10_500 }, // amber warning
    { ...base, askingPrice: 850_000, bondInstalment: 12_000 }, // instalment red
    { ...base, askingPrice: 950_000 },                         // above 90%
    { ...base, askingPrice: 850_000, ...kitchen },             // above the maximum
    { ...base, marketValue: 2_500_000, askingPrice: 2_100_000 }, // above R2m
    { ...base, askingPrice: 400_000 },                         // below the band (warning)
    { ...base, askingPrice: 850_000, areaScore: 1 },           // never buy
    { ...base, askingPrice: 850_000, neverBuyCondition: "dilapidated" }, // never buy
    { ...base, askingPrice: 850_000, bondBalance: 830_000, bondArrears: 20_000, ratesArrears: 15_000, depositValue: 2 }, // shortfall (warning)
    { ...base, bondInstalment: 0 },                            // incomplete
  ],
  partnership: [
    { ...base, askingPrice: 900_000 },                         // yes
    { ...base, askingPrice: 990_000 },                         // above the maximum
    { ...base, askingPrice: 900_000, rentLow: 4_000, rentHigh: 5_000 }, // cash flow short
    { ...base, askingPrice: 900_000, depositValue: 0 },        // zero deposit
    { ...base, askingPrice: 900_000, occupancyScore: 1 },      // never buy
    { ...base, askingPrice: 900_000, neverBuyCondition: "unfinished" }, // never buy
    { ...base, rentLow: 0, rentHigh: 0 },                      // incomplete
  ],
};

const ANALYSE = {
  onSale: analyseOnSale,
  bondTakeover: analyseBondTakeover,
  partnership: analysePartnership,
};

// The rule ids each product can produce; the sample deals must reach them all,
// so a new rule id makes this test fail until it has an explainer.
const EXPECTED_RULES = {
  onSale: ["neverBuy", "withinMaximum"],
  bondTakeover: ["neverBuy", "instalment", "priceVsMarket", "withinMaximum", "priceBand"],
  partnership: ["neverBuy", "withinMaximum", "cashFlow"],
};

function ruleIds(product) {
  const ids = new Set();
  const verdicts = new Set();
  for (const deal of DEALS[product]) {
    const r = ANALYSE[product](deal);
    verdicts.add(r.verdict);
    for (const rule of r.rules) ids.add(rule.id);
  }
  return { ids, verdicts };
}

describe("explainer text", () => {
  it("every entry has a title and a non-empty body of plain text", () => {
    const ids = Object.keys(EXPLAINERS);
    expect(ids.length).toBeGreaterThan(40);
    for (const id of ids) {
      const e = EXPLAINERS[id];
      expect(typeof e.title, id).toBe("string");
      expect(e.title.trim(), id).not.toBe("");
      expect(Array.isArray(e.body), id).toBe(true);
      expect(e.body.length, id).toBeGreaterThan(0);
      for (const block of e.body) {
        const items = Array.isArray(block) ? block : [block];
        expect(items.length, id).toBeGreaterThan(0);
        for (const t of items) {
          expect(typeof t, id).toBe("string");
          expect(t.trim(), id).not.toBe("");
          expect(t, `${id} has HTML`).not.toMatch(/<\/?[a-z][^>]*>/i);
        }
      }
    }
  });

  it("writes rand amounts R1 000 style, never R1,000", () => {
    for (const [id, e] of Object.entries(EXPLAINERS)) {
      const all = [e.title, ...e.body.flat()].join("\n");
      expect(all, id).not.toMatch(/R\d{1,3},\d{3}/);
    }
  });

  it("explainer() returns null for unknown ids", () => {
    expect(explainer("onSale.fee")).toBe(EXPLAINERS["onSale.fee"]);
    expect(explainer("nope")).toBeNull();
    expect(explainer("toString")).toBeNull();
  });
});

describe("every verdict rule has an explainer", () => {
  for (const product of Object.keys(ANALYSE)) {
    it(product, () => {
      const { ids, verdicts } = ruleIds(product);
      expect([...verdicts].sort()).toEqual(["incomplete", "no", "yes"]);
      expect([...ids].sort()).toEqual([...EXPECTED_RULES[product]].sort());
      for (const id of ids) {
        const explainerId = RULE_EXPLAINERS[product][id];
        expect(explainerId, `${product} rule ${id} has no explainer`).toBeTruthy();
        expect(EXPLAINERS[explainerId], `${product} rule ${id} → ${explainerId}`).toBeTruthy();
      }
    });
  }

  it("every RULE_EXPLAINERS target exists", () => {
    for (const map of Object.values(RULE_EXPLAINERS)) {
      for (const id of Object.values(map)) expect(EXPLAINERS[id], id).toBeTruthy();
    }
  });
});

// ─── Ids referenced from the tab sources ────────────────────────────────────

const TAB_FILES = [
  "OnSaleTab.jsx",
  "BondTakeoverTab.jsx",
  "PartnershipTab.jsx",
  "TenantBuyerExit.jsx",
  "Verdict.jsx",
  "ScoreDial.jsx",
  "SellerNetBlock.jsx",
];

function source(name) {
  return readFileSync(fileURLToPath(new URL(`../tabs/${name}`, import.meta.url)), "utf8");
}

function referencedIds(src) {
  const ids = new Set();
  // <Explainer id="…" /> and the explainer="…" prop on Verdict / ScoreDial.
  for (const m of src.matchAll(/\b(?:id|explainer)="([^"]+)"/g)) ids.add(m[1]);
  // Ids held in tables (rows, EXIT_EXPLAINERS, LINE_EXPLAINERS): any dotted
  // string literal, plus the undotted ids used as table values.
  for (const m of src.matchAll(/"([A-Za-z][A-Za-z0-9]*\.[A-Za-z][A-Za-z0-9]*)"/g)) ids.add(m[1]);
  for (const m of src.matchAll(/,\s*"([A-Za-z][A-Za-z0-9]*)"\]/g)) ids.add(m[1]);
  for (const m of src.matchAll(/:\s*"([A-Za-z][A-Za-z0-9]*)",?\n/g)) ids.add(m[1]);
  return ids;
}

describe("tab sources", () => {
  it("every explainer id referenced in a tab exists in text.js", () => {
    let total = 0;
    for (const name of TAB_FILES) {
      const ids = referencedIds(source(name));
      for (const id of ids) {
        expect(EXPLAINERS[id], `${name} refers to unknown explainer "${id}"`).toBeTruthy();
        total++;
      }
    }
    expect(total).toBeGreaterThan(40);
  });

  it("each product tab puts a light-bulb on its verdict", () => {
    expect(source("OnSaleTab.jsx")).toContain('explainer="onSale.verdict"');
    expect(source("BondTakeoverTab.jsx")).toContain('explainer="bondTakeover.verdict"');
    expect(source("PartnershipTab.jsx")).toContain('explainer="partnership.verdict"');
  });
});

// ─── Rendering ──────────────────────────────────────────────────────────────

const render = (el) => renderToStaticMarkup(el);
const bulbs = (html) => (html.match(/class="nsx-bulb"/g) || []).length;

describe("Explainer", () => {
  it("renders a closed light-bulb button labelled with the title", () => {
    const html = render(createElement(Explainer, { id: "onSale.fee" }));
    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Explain: On-sale fee"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("<svg");
    // Closed: no pop-up in the markup.
    expect(html).not.toContain("nsx-pop");
  });

  it("throws in dev for an unknown id", () => {
    expect(() => render(createElement(Explainer, { id: "no.such" }))).toThrow(/unknown id "no\.such"/);
  });

  it("content shows the title, paragraphs and list items", () => {
    const entry = EXPLAINERS["onSale.exitLandlord"];
    const html = render(createElement(ExplainerContent, { entry, titleId: "t1", onClose: () => {} }));
    expect(html).toContain('id="t1"');
    expect(html).toContain("Exit B – Landlord-investor");
    expect(html).toContain("<p>");
    expect(html).toContain("<li>Cape Town metro: 10%</li>");
    expect(html).toContain('aria-label="Close"');
  });
});

describe("product tabs render their light-bulbs", () => {
  const TABS = { onSale: OnSaleTab, bondTakeover: BondTakeoverTab, partnership: PartnershipTab };
  for (const [product, Tab] of Object.entries(TABS)) {
    it(`${product}: every sample deal renders, with bulbs on every rule shown`, () => {
      for (const deal of DEALS[product]) {
        const html = render(createElement(Tab, { deal }));
        expect(bulbs(html)).toBeGreaterThan(8);
        // Every broken or amber rule line carries a bulb.
        const lines = html.match(/<li class="nsa-vd-(?:broken|warn)">.*?<\/li>/g) || [];
        for (const li of lines) expect(li).toContain("nsx-bulb");
      }
    });
  }

  it("the yes deals have a bulb by the headline", () => {
    const html = render(createElement(OnSaleTab, { deal: DEALS.onSale[0] }));
    expect(html).toMatch(/<h2 class="nsa-vd-headline">Yes[^<]*<button[^>]*aria-label="Explain: How the On-sale Yes or No is decided"/);
  });
});
