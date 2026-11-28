import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  SCALES, SCORE_KEYS, LEVELS, defaults, isNeverBuy, scoreOf, NEVER_BUY_CONDITIONS, neverBuyConditionOf,
} from "./scores.js";
import { defaultDeal, normaliseDeal } from "./index.js";
import ScoresSection from "../input/ScoresSection.jsx";

describe("score defaults", () => {
  it("a new deal is not scored yet", () => {
    const d = defaultDeal();
    for (const key of SCORE_KEYS) expect(d[key]).toBeNull();
    expect(Object.keys(defaults).sort()).toEqual([...SCORE_KEYS, "neverBuyCondition"].sort());
    expect(d.neverBuyCondition).toBe("");
  });
  it("a saved never-buy property type survives normalising", () => {
    expect(normaliseDeal({ neverBuyCondition: "vacantLand" }).neverBuyCondition).toBe("vacantLand");
  });
  it("saved scores survive normalising", () => {
    const d = normaliseDeal({ areaScore: 4, conditionScore: 2, occupancyScore: 5 });
    expect([d.areaScore, d.conditionScore, d.occupancyScore]).toEqual([4, 2, 5]);
  });
});

describe("SCALES", () => {
  it("has a label and wording for every level 1–5 of every score", () => {
    expect(Object.keys(SCALES).sort()).toEqual([...SCORE_KEYS].sort());
    for (const key of SCORE_KEYS) {
      expect(SCALES[key].label).toBeTruthy();
      expect(Object.keys(SCALES[key].levels).map(Number).sort()).toEqual([...LEVELS].sort());
      for (const n of LEVELS) expect(SCALES[key].levels[n].text.trim().length).toBeGreaterThan(0);
    }
  });
  it("carries the spec's fixed wording", () => {
    expect(SCALES.areaScore.levels[5].text).toMatch(/Durbanville/);
    expect(SCALES.areaScore.levels[2].text).toMatch(/Kuruman/);
    expect(SCALES.areaScore.levels[1].text).toMatch(/township/i);
    expect(SCALES.conditionScore.levels[5].text).toMatch(/perfect/i);
    expect(SCALES.conditionScore.levels[1].text).toMatch(/makeover/i);
    expect(SCALES.conditionScore.note).toMatch(/dilapidated.*unfinished.*vacant land/i);
    expect(SCALES.occupancyScore.levels[5].text).toMatch(/vacant/i);
    expect(SCALES.occupancyScore.levels[1].text).toMatch(/eviction/i);
  });
  it("only Area 1 and Occupancy 1 are never-buy", () => {
    const flagged = SCORE_KEYS.flatMap((k) => LEVELS.filter((n) => SCALES[k].levels[n].neverBuy).map((n) => `${k}:${n}`));
    expect(flagged.sort()).toEqual(["areaScore:1", "occupancyScore:1"]);
  });
});

describe("isNeverBuy", () => {
  const deal = (o) => ({ areaScore: 3, conditionScore: 3, occupancyScore: 3, ...o });
  it("is true for area 1 or occupancy 1", () => {
    expect(isNeverBuy(deal({ areaScore: 1 }))).toBe(true);
    expect(isNeverBuy(deal({ occupancyScore: 1 }))).toBe(true);
  });
  it("is false for condition 1 and other scores", () => {
    expect(isNeverBuy(deal({ conditionScore: 1 }))).toBe(false);
    expect(isNeverBuy(deal({ areaScore: 2, occupancyScore: 2 }))).toBe(false);
  });
  it("is true for a dilapidated house, unfinished house or vacant land, whatever the scores", () => {
    expect(Object.keys(NEVER_BUY_CONDITIONS)).toEqual(["dilapidated", "unfinished", "vacantLand"]);
    for (const neverBuyCondition of Object.keys(NEVER_BUY_CONDITIONS)) {
      expect(isNeverBuy(deal({ areaScore: 5, conditionScore: 5, occupancyScore: 5, neverBuyCondition }))).toBe(true);
      expect(isNeverBuy({ neverBuyCondition })).toBe(true);
    }
  });
  it("ignores a blank or unknown never-buy property value", () => {
    for (const v of ["", null, undefined, "other", "toString"]) {
      expect(isNeverBuy(deal({ neverBuyCondition: v }))).toBe(false);
      expect(neverBuyConditionOf({ neverBuyCondition: v })).toBeNull();
    }
  });
  it("is false when unscored or the deal is missing", () => {
    expect(isNeverBuy(defaultDeal())).toBe(false);
    expect(isNeverBuy(undefined)).toBe(false);
    expect(isNeverBuy({ areaScore: "1", occupancyScore: 0 })).toBe(false);
  });
});

describe("scoreOf", () => {
  it("returns only integers 1–5", () => {
    expect(scoreOf({ areaScore: 4 }, "areaScore")).toBe(4);
    for (const v of [null, undefined, "", 0, 6, 2.5, "3"]) expect(scoreOf({ areaScore: v }, "areaScore")).toBeNull();
  });
});

describe("ScoresSection", () => {
  const render = (d) => renderToStaticMarkup(createElement(ScoresSection, { deal: d, set: () => {} }));
  it("shows every scale line from SCALES", () => {
    const html = render(defaultDeal());
    for (const key of SCORE_KEYS) for (const n of LEVELS) {
      expect(html).toContain(SCALES[key].levels[n].text.replace(/&/g, "&amp;"));
    }
    expect(html).not.toContain("nsa-score-banner");
  });
  it("marks never-buy when area 1 is picked", () => {
    const html = render({ ...defaultDeal(), areaScore: 1 });
    expect(html).toContain("nsa-score-banner");
    expect(html).toContain("nsa-score never");
  });
  it("has a never-buy property choice, blank by default", () => {
    const html = render(defaultDeal());
    expect(html).toContain("Never-buy property: dilapidated, unfinished house or vacant land");
    expect(html).toContain('<option value="" selected="">No – none of these</option>');
    expect(html).toContain('value="vacantLand"');
  });
  it("names the never-buy property in the banner", () => {
    const html = render({ ...defaultDeal(), neverBuyCondition: "unfinished" });
    expect(html).toContain("nsa-score-banner");
    expect(html).toContain("unfinished house – never buy");
    expect(html).toContain("nsa-neverbuy never");
  });
});
