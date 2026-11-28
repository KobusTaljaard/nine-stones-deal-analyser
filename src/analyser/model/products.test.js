import { describe, it, expect } from "vitest";
import { defaultDeal, normaliseDeal, isConfirmed } from "./index.js";
import {
  defaults, agreedPrice, selectedProducts, toggleProduct, setAgreedPrice, confirmPatch, unconfirmPatch, dealName,
} from "./products.js";
import { visibleProductTabs, PRODUCT_TABS } from "../tabs/index.js";

describe("products defaults", () => {
  it("starts unconfirmed with no products and no agreed prices", () => {
    const d = defaultDeal();
    expect(d.confirmed).toBe(false);
    expect(d.confirmedAt).toBe(null);
    expect(d.selectedProducts).toEqual([]);
    expect(d.agreedPrices).toEqual({ onSale: 0, bondTakeover: 0, partnership: 0 });
    expect(isConfirmed(d)).toBe(false);
  });
  it("defaults are not shared between deals", () => {
    const a = defaultDeal();
    a.selectedProducts.push("onSale");
    expect(defaults.selectedProducts).toEqual([]);
  });
});

describe("visibleProductTabs", () => {
  it("hides every product tab until one is selected", () => {
    expect(visibleProductTabs(defaultDeal())).toEqual([]);
    expect(visibleProductTabs({})).toEqual([]);
    expect(visibleProductTabs(null)).toEqual([]);
  });
  it("shows only selected products, in tab order", () => {
    const keys = visibleProductTabs({ selectedProducts: ["partnership", "onSale"] }).map((t) => t.key);
    expect(keys).toEqual(["onSale", "partnership"]);
  });
  it("shows all three when all are selected", () => {
    const d = { selectedProducts: ["bondTakeover", "partnership", "onSale"] };
    expect(visibleProductTabs(d)).toEqual(PRODUCT_TABS);
  });
  it("ignores unknown keys", () => {
    expect(visibleProductTabs({ selectedProducts: ["cashOffer", "bondTakeover"] }).map((t) => t.key)).toEqual(["bondTakeover"]);
  });
});

describe("agreedPrice", () => {
  it("is 0 when none agreed or missing", () => {
    expect(agreedPrice(defaultDeal(), "onSale")).toBe(0);
    expect(agreedPrice({}, "onSale")).toBe(0);
    expect(agreedPrice(normaliseDeal({ agreedPrices: { onSale: 1 } }), "partnership")).toBe(0);
  });
  it("reads each product's own price", () => {
    const d = { agreedPrices: { onSale: 650000, bondTakeover: "800000", partnership: "" } };
    expect(agreedPrice(d, "onSale")).toBe(650000);
    expect(agreedPrice(d, "bondTakeover")).toBe(800000);
    expect(agreedPrice(d, "partnership")).toBe(0);
  });
  it("setAgreedPrice changes one product only", () => {
    const d = { agreedPrices: { onSale: 1 } };
    expect(setAgreedPrice(d, "partnership", 900000).agreedPrices).toEqual({ onSale: 1, bondTakeover: 0, partnership: 900000 });
  });
});

describe("product selection", () => {
  it("toggles on and off, keeping tab order", () => {
    let d = defaultDeal();
    d = { ...d, ...toggleProduct(d, "partnership") };
    d = { ...d, ...toggleProduct(d, "onSale") };
    expect(d.selectedProducts).toEqual(["onSale", "partnership"]);
    d = { ...d, ...toggleProduct(d, "onSale") };
    expect(selectedProducts(d)).toEqual(["partnership"]);
  });
  it("keeps an agreed price when a product is deselected", () => {
    const d = { selectedProducts: ["onSale"], agreedPrices: { onSale: 5 } };
    expect(agreedPrice({ ...d, ...toggleProduct(d, "onSale") }, "onSale")).toBe(5);
  });
});

describe("confirm", () => {
  it("confirming approves with a timestamp; un-confirming clears both", () => {
    const now = new Date("2026-11-28T10:00:00Z");
    const c = { ...defaultDeal(), ...confirmPatch(now) };
    expect(isConfirmed(c)).toBe(true);
    expect(c.confirmedAt).toBe("2026-11-28T10:00:00.000Z");
    const u = { ...c, ...unconfirmPatch() };
    expect(isConfirmed(u)).toBe(false);
    expect(u.confirmedAt).toBe(null);
  });
});

describe("dealName", () => {
  it("names the deal by number and address", () => {
    expect(dealName(47, "12 Oak St")).toBe("Deal 47 – 12 Oak St");
    expect(dealName(47, "")).toBe("Deal 47");
    expect(dealName(null, "")).toBe("Deal —");
  });
});
