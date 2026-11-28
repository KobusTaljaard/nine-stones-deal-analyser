import { describe, it, expect } from "vitest";
import { roundDown5k } from "./rounding.js";

describe("roundDown5k", () => {
  it("leaves exact multiples alone", () => {
    expect(roundDown5k(5000)).toBe(5000);
    expect(roundDown5k(1_250_000)).toBe(1_250_000);
  });
  it("always rounds down, never to nearest", () => {
    expect(roundDown5k(4999)).toBe(0);
    expect(roundDown5k(9999.99)).toBe(5000);
    expect(roundDown5k(1_254_999)).toBe(1_250_000);
    expect(roundDown5k(1_255_001)).toBe(1_255_000);
  });
  it("gives 0 for zero, negative and junk input", () => {
    expect(roundDown5k(0)).toBe(0);
    expect(roundDown5k(-12_000)).toBe(0);
    expect(roundDown5k("")).toBe(0);
    expect(roundDown5k(undefined)).toBe(0);
    expect(roundDown5k(NaN)).toBe(0);
  });
  it("accepts typed strings", () => {
    expect(roundDown5k("R1 234 567")).toBe(1_230_000);
  });
});
