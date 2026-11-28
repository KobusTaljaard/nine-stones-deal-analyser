import { describe, it, expect } from "vitest";
import { cleanTyped, groupTyped, parseTyped, caretAfterGrouping } from "./num.js";

describe("thousand separators while typing", () => {
  it("groups in threes with spaces", () => {
    expect(groupTyped("1000000")).toBe("1 000 000");
    expect(groupTyped("950000")).toBe("950 000");
    expect(groupTyped("1 2 3 4")).toBe("1 234");
    expect(groupTyped("999")).toBe("999");
    expect(groupTyped("")).toBe("");
  });
  it("keeps decimals and accepts a decimal comma", () => {
    expect(groupTyped("11.25")).toBe("11.25");
    expect(groupTyped("11,25")).toBe("11.25");
    expect(groupTyped("1234567.")).toBe("1 234 567.");
    expect(groupTyped(".5")).toBe("0.5");
  });
  it("drops junk, extra points and leading zeros", () => {
    expect(cleanTyped("R 1,2.3.4x")).toBe("1.234");
    expect(groupTyped("007500")).toBe("7 500");
  });
  it("parses back to the number", () => {
    expect(parseTyped("1 000 000")).toBe(1_000_000);
    expect(parseTyped("7,5")).toBe(7.5);
    expect(parseTyped("")).toBe(0);
  });
  it("keeps the caret after the same digit", () => {
    // typed a 0 at the end of "100 000" → raw "100 0000", caret at the end
    expect(caretAfterGrouping("100 0000", 8, "1 000 000")).toBe(9);
    // inserted a 5 after the first digit of "1 000" → raw "15 000", caret 2
    expect(caretAfterGrouping("15 000", 2, "15 000")).toBe(2);
    expect(caretAfterGrouping("1500", 1, "1 500")).toBe(1);
  });
});
