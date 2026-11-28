import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ScoreDial, { DialRow, dialProps } from "./ScoreDial.jsx";
import OnSaleTab from "./OnSaleTab.jsx";
import { COMMENTS, UNSCORED, NEVER_BUY } from "../products/combination.js";

const dial = (props) => renderToStaticMarkup(createElement(ScoreDial, props));

describe("ScoreDial", () => {
  it("is an accessible image naming the score", () => {
    const out = dial({ label: "Area", score: 4, caption: "Established suburb" });
    expect(out).toContain('role="img"');
    expect(out).toContain('aria-label="Area: 4 out of 5. Established suburb"');
    expect(out).toContain("4/5");
    expect(out).toContain("Established suburb");
  });
  it("lights segments up to the score and draws a needle", () => {
    const out = dial({ label: "Condition", score: 3 });
    expect(out.match(/nsd-seg nsd-l\d on/g)).toHaveLength(3);
    expect(out.match(/class="nsd-seg/g)).toHaveLength(5);
    expect(out).toContain("nsd-needle");
  });
  it("null shows Not scored with no needle", () => {
    for (const score of [null, undefined, 0, 6, "3"]) {
      const out = dial({ label: "Area", score });
      expect(out).toContain("Not scored");
      expect(out).toContain('aria-label="Area: not scored"');
      expect(out).not.toContain("nsd-needle");
      expect(out).not.toContain(" on\"");
    }
  });
  it("needle points left at 1 and right at 5", () => {
    const x2 = (score) => Number(dial({ label: "A", score }).match(/x2="([\d.]+)"/)[1]);
    expect(x2(1)).toBeLessThan(40);
    expect(x2(3)).toBeCloseTo(60, 5);
    expect(x2(5)).toBeGreaterThan(80);
  });
  it("has a small size", () => {
    expect(dial({ label: "Occupancy", score: 2, size: "sm" })).toContain("nsd nsd-sm");
    expect(dial({ label: "Area", score: 2 })).toContain("nsd nsd-md");
  });
  it("DialRow wraps dials", () => {
    expect(renderToStaticMarkup(createElement(DialRow, null, "x"))).toBe('<div class="nsd-row">x</div>');
  });
  it("dialProps reads label, score and scale caption from the deal", () => {
    expect(dialProps({ areaScore: 5 }, "areaScore")).toEqual({ label: "Area", score: 5, caption: "Dense metro (e.g. Durbanville)" });
    expect(dialProps({}, "occupancyScore")).toEqual({ label: "Occupancy", score: null, caption: undefined });
  });
});

describe("On-sale tab gauges", () => {
  const render = (d) => renderToStaticMarkup(createElement(OnSaleTab, { deal: d }));
  it("shows Area, Condition and Occupancy dials right under the verdict, with the comment", () => {
    const out = render({ areaScore: 4, conditionScore: 3, occupancyScore: 5 });
    expect(out).toContain('aria-label="Area: 4 out of 5');
    expect(out).toContain('aria-label="Condition: 3 out of 5');
    expect(out).toContain('aria-label="Occupancy: 5 out of 5');
    expect(out).toContain(COMMENTS[4][3]);
    const verdictEnd = out.indexOf("</section>");
    const dials = out.indexOf("nsd-row");
    expect(dials).toBeGreaterThan(verdictEnd);
    expect(dials).toBeLessThan(out.indexOf("Your offer"));
  });
  it("asks for scores when none are set", () => {
    const out = render({});
    expect(out).toContain(UNSCORED);
    expect(out.match(/Not scored/g)).toHaveLength(3);
  });
  it("area 1 shows the never-buy line and a No", () => {
    const out = render({ areaScore: 1, conditionScore: 5 });
    expect(out).toContain(NEVER_BUY);
    expect(out).toContain("nsa-vd-no");
  });
});
