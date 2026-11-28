import { describe, it, expect } from "vitest";
import {
  defaults, REPAIR_ITEMS, repairEstimate, repairsTotal, repairItemsFor, needsSize,
} from "./repairs.js";

const house = (sizeM2, repairs = {}) => ({ propertyType: "freestanding", sizeM2, repairs });
const flat = (sizeM2, repairs = {}) => ({ propertyType: "apartment", sizeM2, repairs });

describe("repairs defaults", () => {
  it("start with nothing ticked", () => {
    expect(defaults).toEqual({ repairs: {} });
    expect(repairsTotal({ ...house(200), ...defaults })).toBe(0);
  });
  it("table has unique keys", () => {
    const keys = REPAIR_ITEMS.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("fixed items", () => {
  it("kitchen R250 000", () => expect(repairEstimate("kitchen", house(0))).toBe(250000));
  it("main bathroom R125 000", () => expect(repairEstimate("mainBathroom", flat(0))).toBe(125000));
  it("en-suite R75 000", () => expect(repairEstimate("ensuite", house(150))).toBe(75000));
});

describe("painting, houses", () => {
  it("~R60 000 for a 3–4 bed (175 m²)", () => expect(repairEstimate("painting", house(175))).toBe(60000));
  it("~R70 000 for 300 m²", () => expect(repairEstimate("painting", house(300))).toBe(70000));
  it("3–4 bed range stays near R60 000", () => {
    expect(repairEstimate("painting", house(150))).toBe(58000);
    expect(repairEstimate("painting", house(200))).toBe(62000);
  });
  it("applies to townhouses too", () => {
    expect(repairEstimate("painting", { propertyType: "townhouse", sizeM2: 300 })).toBe(70000);
  });
  it("doesn't apply to apartments", () => expect(repairEstimate("painting", flat(300))).toBe(0));
});

describe("painting, flats (inside only)", () => {
  it("~R15 000 for a small 2-bed (60 m²)", () => expect(repairEstimate("paintingFlat", flat(60))).toBe(15000));
  it("scales by size", () => expect(repairEstimate("paintingFlat", flat(100))).toBe(25000));
  it("has a floor for tiny units", () => expect(repairEstimate("paintingFlat", flat(20))).toBe(8000));
  it("doesn't apply to houses", () => expect(repairEstimate("paintingFlat", house(60))).toBe(0));
});

describe("flooring", () => {
  it("R500/m² for houses", () => expect(repairEstimate("flooring", house(200))).toBe(100000));
  it("R500/m² for townhouses", () => expect(repairEstimate("flooring", { propertyType: "townhouse", sizeM2: 120 })).toBe(60000));
  it("R300/m² for apartments", () => expect(repairEstimate("flooring", flat(200))).toBe(60000));
});

describe("items shown per property type", () => {
  it("houses get inside-and-out painting", () => {
    const keys = repairItemsFor(house(100)).map((i) => i.key);
    expect(keys).toContain("painting");
    expect(keys).not.toContain("paintingFlat");
  });
  it("apartments get inside-only painting", () => {
    const keys = repairItemsFor(flat(100)).map((i) => i.key);
    expect(keys).toContain("paintingFlat");
    expect(keys).not.toContain("painting");
  });
  it("no roof or garden", () => {
    const keys = REPAIR_ITEMS.map((i) => i.key.toLowerCase());
    expect(keys.some((k) => k.includes("roof") || k.includes("garden"))).toBe(false);
  });
});

describe("size 0", () => {
  it("size-based items need size and count 0", () => {
    for (const k of ["painting", "flooring"]) {
      expect(needsSize(k, house(0))).toBe(true);
      expect(repairEstimate(k, house(0))).toBe(0);
    }
    expect(needsSize("paintingFlat", flat("")) ).toBe(true);
    expect(repairEstimate("paintingFlat", flat(""))).toBe(0);
  });
  it("fixed items don't need size", () => expect(needsSize("kitchen", house(0))).toBe(false));
  it("total ignores size-based items until size is entered", () => {
    expect(repairsTotal(house(0, { kitchen: true, painting: true, flooring: true }))).toBe(250000);
  });
});

describe("repairsTotal", () => {
  it("sums only ticked items", () => {
    const d = house(200, { kitchen: true, ensuite: true, painting: true, flooring: true, mainBathroom: false });
    expect(repairsTotal(d)).toBe(250000 + 75000 + 62000 + 100000);
  });
  it("everything ticked on a 60 m² flat", () => {
    const d = flat(60, { kitchen: true, mainBathroom: true, ensuite: true, paintingFlat: true, flooring: true });
    expect(repairsTotal(d)).toBe(250000 + 125000 + 75000 + 15000 + 18000);
  });
  it("ignores ticks for items that don't apply to the property type", () => {
    expect(repairsTotal(flat(100, { painting: true }))).toBe(0);
  });
  it("copes with a missing or junk repairs map", () => {
    expect(repairsTotal({ propertyType: "freestanding", sizeM2: 100 })).toBe(0);
    expect(repairsTotal({ propertyType: "freestanding", sizeM2: 100, repairs: null })).toBe(0);
  });
});
