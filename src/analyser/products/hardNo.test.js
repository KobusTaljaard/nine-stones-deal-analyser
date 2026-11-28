import { describe, it, expect } from "vitest";
import { neverBuyRule, neverBuyReason } from "./hardNo.js";
import { isNeverBuy } from "../model/scores.js";

describe("neverBuyRule (area 1 / occupancy 1 hard No)", () => {
  it("passes when neither area nor occupancy is 1", () => {
    const r = neverBuyRule({ areaScore: 2, conditionScore: 1, occupancyScore: 2 });
    expect(r).toEqual({ id: "neverBuy", label: "Never-buy checks", ok: true,
      reason: "Area and occupancy aren't 1, and it isn't a dilapidated or unfinished house or vacant land", value: null });
  });
  it("fails on each never-buy property type, naming it", () => {
    expect(neverBuyRule({ neverBuyCondition: "dilapidated" })).toMatchObject({ ok: false, reason: "dilapidated house – never buy" });
    expect(neverBuyRule({ neverBuyCondition: "unfinished" })).toMatchObject({ ok: false, reason: "unfinished house – never buy" });
    expect(neverBuyRule({ neverBuyCondition: "vacantLand" })).toMatchObject({ ok: false, reason: "vacant land – never buy" });
  });
  it("passes on a blank or unknown never-buy property value", () => {
    expect(neverBuyRule({ neverBuyCondition: "" }).ok).toBe(true);
    expect(neverBuyRule({ neverBuyCondition: "toString" }).ok).toBe(true);
    expect(neverBuyRule({ neverBuyCondition: null }).ok).toBe(true);
  });
  it("names the scores and the property type together", () => {
    expect(neverBuyReason({ areaScore: 1, neverBuyCondition: "vacantLand" }))
      .toBe("area 1: rural township – never buy; vacant land – never buy");
  });
  it("agrees with isNeverBuy on the property type", () => {
    for (const neverBuyCondition of ["", "dilapidated", "unfinished", "vacantLand", "other"]) {
      const d = { areaScore: 3, occupancyScore: 3, neverBuyCondition };
      expect(neverBuyRule(d).ok).toBe(!isNeverBuy(d));
    }
  });
  it("passes on unscored deals (null is unknown, not 1)", () => {
    expect(neverBuyRule({}).ok).toBe(true);
    expect(neverBuyRule(null).ok).toBe(true);
    expect(neverBuyRule({ areaScore: null, occupancyScore: null }).ok).toBe(true);
  });
  it("condition 1 never disqualifies", () => {
    expect(neverBuyRule({ conditionScore: 1 }).ok).toBe(true);
  });
  it("fails on area 1", () => {
    const r = neverBuyRule({ areaScore: 1, occupancyScore: 5 });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("area 1: rural township – never buy");
  });
  it("fails on occupancy 1", () => {
    const r = neverBuyRule({ areaScore: 5, occupancyScore: 1 });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("occupancy 1: eviction needed – never buy");
  });
  it("names both when both are 1", () => {
    expect(neverBuyReason({ areaScore: 1, occupancyScore: 1 }))
      .toBe("area 1: rural township – never buy; occupancy 1: eviction needed – never buy");
  });
  it("ignores invalid scores", () => {
    expect(neverBuyRule({ areaScore: "1", occupancyScore: 0 }).ok).toBe(true);
  });
  it("agrees with isNeverBuy for every area × occupancy pairing", () => {
    for (const areaScore of [null, 1, 2, 3, 4, 5]) {
      for (const occupancyScore of [null, 1, 2, 3, 4, 5]) {
        const d = { areaScore, occupancyScore };
        expect(neverBuyRule(d).ok).toBe(!isNeverBuy(d));
      }
    }
  });
});
