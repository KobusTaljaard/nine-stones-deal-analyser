import { describe, it, expect } from "vitest";
import { defaults, depositPct, depositRand, commissionRand, ARREARS_KEYS, migrate, arrearsOf } from "./money.js";
import { defaultDeal, normaliseDeal } from "./index.js";

describe("money defaults", () => {
  it("insurance R500, commission 7.5%, no agent, rand deposit", () => {
    const d = defaultDeal();
    expect(d.insurance).toBe(500);
    expect(d.commissionPct).toBe(7.5);
    expect(d.agentInvolved).toBe(false);
    expect(d.depositMode).toBe("rand");
    expect(d.depositValue).toBe(0);
  });
  it("every money field survives a save/reload round trip", () => {
    const saved = { ...defaultDeal(), bondBalance: 600000, bondInstalment: 7000, rates: 900, levies: 1200,
      ratesArrears: 15000, leviesArrears: 4000, bondArrears: 22000, insurance: 650, agentInvolved: true,
      commissionPct: 6, askingPrice: 1100000, depositMode: "pct", depositValue: 10 };
    const reloaded = normaliseDeal(JSON.parse(JSON.stringify(saved)));
    for (const k of Object.keys(defaults)) expect(reloaded[k]).toEqual(saved[k]);
  });
  it("does not carry an agreed price (that belongs to products)", () => {
    expect("agreedPrice" in defaults).toBe(false);
  });
  it("has three separate arrears fields and no single arrears", () => {
    expect(ARREARS_KEYS).toEqual(["ratesArrears", "leviesArrears", "bondArrears"]);
    for (const k of ARREARS_KEYS) expect(defaults[k]).toBe(0);
    expect("arrears" in defaults).toBe(false);
  });
});

describe("old single arrears", () => {
  it("is read as rates arrears when none of the new fields is saved", () => {
    const d = normaliseDeal({ bondBalance: 500000, arrears: 20000 });
    expect(d.ratesArrears).toBe(20000);
    expect(d.leviesArrears).toBe(0);
    expect(d.bondArrears).toBe(0);
    expect("arrears" in d).toBe(false);
  });
  it("is ignored (and dropped) when any new field is saved", () => {
    const d = normaliseDeal({ arrears: 20000, leviesArrears: 3000 });
    expect(d.ratesArrears).toBe(0);
    expect(d.leviesArrears).toBe(3000);
    expect("arrears" in d).toBe(false);
  });
  it("migrate leaves deals without the old field untouched", () => {
    const raw = { ratesArrears: 1 };
    expect(migrate(raw)).toBe(raw);
    expect(migrate(null)).toBe(null);
  });
});

describe("arrearsOf", () => {
  it("returns each type, rates + levies, and the total", () => {
    expect(arrearsOf({ ratesArrears: 1000, leviesArrears: 2000, bondArrears: 4000 }))
      .toEqual({ rates: 1000, levies: 2000, bond: 4000, ratesAndLevies: 3000, total: 7000 });
  });
  it("blank, negative or junk is 0", () => {
    expect(arrearsOf({ ratesArrears: "", leviesArrears: -5, bondArrears: "x" }).total).toBe(0);
    expect(arrearsOf(null).total).toBe(0);
  });
  it("falls back to an old arrears value only when the new fields hold nothing", () => {
    expect(arrearsOf({ ratesArrears: 0, leviesArrears: 0, bondArrears: 0, arrears: 9000 }).rates).toBe(9000);
    expect(arrearsOf({ bondArrears: 100, arrears: 9000 })).toMatchObject({ rates: 0, bond: 100 });
  });
});

describe("deposit conversion", () => {
  it("rand deposit → % of market value", () => {
    const d = { marketValue: 1000000, depositMode: "rand", depositValue: 50000 };
    expect(depositPct(d)).toBe(5);
    expect(depositRand(d)).toBe(50000);
  });
  it("% deposit → rand on market value", () => {
    const d = { marketValue: 800000, depositMode: "pct", depositValue: 10 };
    expect(depositRand(d)).toBe(80000);
    expect(depositPct(d)).toBe(10);
  });
  it("market value 0 gives 0, never NaN or Infinity", () => {
    expect(depositPct({ marketValue: 0, depositMode: "rand", depositValue: 50000 })).toBe(0);
    expect(depositRand({ marketValue: 0, depositMode: "pct", depositValue: 10 })).toBe(0);
    expect(depositPct({ marketValue: "", depositMode: "rand", depositValue: 50000 })).toBe(0);
  });
  it("blank deposit is 0", () => {
    for (const mode of ["rand", "pct"]) {
      const d = { marketValue: 1000000, depositMode: mode, depositValue: "" };
      expect(depositPct(d)).toBe(0);
      expect(depositRand(d)).toBe(0);
    }
    expect(depositPct({})).toBe(0);
    expect(depositRand({})).toBe(0);
  });
});

describe("commission", () => {
  it("is 0 when no agent is involved", () => {
    expect(commissionRand({ agentInvolved: false, commissionPct: 7.5 }, 1000000)).toBe(0);
  });
  it("is % incl. VAT of the price when an agent is ticked", () => {
    expect(commissionRand({ agentInvolved: true, commissionPct: 7.5 }, 1000000)).toBe(75000);
  });
  it("treats blank % or price as 0", () => {
    expect(commissionRand({ agentInvolved: true, commissionPct: "" }, 1000000)).toBe(0);
    expect(commissionRand({ agentInvolved: true, commissionPct: 7.5 }, "")).toBe(0);
    expect(Number.isNaN(commissionRand({ agentInvolved: true }, undefined))).toBe(false);
  });
});
