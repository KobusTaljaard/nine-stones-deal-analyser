import { describe, it, expect } from "vitest";
import { comment, commentFor, COMMENTS, UNSCORED, NEVER_BUY } from "./combination.js";

describe("area × condition comment", () => {
  it("has its own short line for every pairing 2–5 × 1–5", () => {
    const seen = new Set();
    for (const a of [2, 3, 4, 5]) {
      for (const c of [1, 2, 3, 4, 5]) {
        const line = comment(a, c);
        expect(typeof line).toBe("string");
        expect(line.length).toBeGreaterThan(10);
        expect(line.length).toBeLessThanOrEqual(80);
        expect(line).toBe(COMMENTS[a][c]);
        seen.add(line);
      }
    }
    expect(seen.size).toBe(20);
  });
  it("uses the spec's example for good property in a weak area", () => {
    expect(comment(2, 5)).toBe("Good property, weak area – you'll need a partner or agent to sell");
  });
  it("area 1 is the never-buy line whatever the condition", () => {
    for (const c of [null, 1, 2, 3, 4, 5]) expect(comment(1, c)).toBe(NEVER_BUY);
    expect(NEVER_BUY).toMatch(/never buy/);
  });
  it("asks for scores when either is missing or invalid", () => {
    expect(comment(null, null)).toBe(UNSCORED);
    expect(comment(3, null)).toBe(UNSCORED);
    expect(comment(null, 3)).toBe(UNSCORED);
    expect(comment(0, 3)).toBe(UNSCORED);
    expect(comment(3, 6)).toBe(UNSCORED);
    expect(comment("3", 3)).toBe(UNSCORED);
    expect(UNSCORED).toBe("Score area and condition on the Input tab");
  });
  it("lower scores never read as disqualifying (only area 1 does)", () => {
    for (const a of [2, 3, 4, 5]) {
      for (const c of [1, 2, 3, 4, 5]) expect(comment(a, c)).not.toMatch(/never buy/i);
    }
  });
  it("commentFor reads the deal", () => {
    expect(commentFor({ areaScore: 5, conditionScore: 5 })).toBe(COMMENTS[5][5]);
    expect(commentFor({})).toBe(UNSCORED);
    expect(commentFor(null)).toBe(UNSCORED);
  });
});
