import { describe, it, expect } from "vitest";
import { amortisedInstalment, balanceAfter, instalmentsPaidBy } from "./settlement.js";

// Kobus's "Repayment Calculators" sheet, tab "Seller Finance" (2026-11-28):
// price R1 000 000, deposit 5% (R50 000), 7% a year fixed, 20 years,
// settlement after month 90. The sheet shows the instalment and the balance
// due on settlement; our maths must match to the cent.
describe("matches Kobus's Excel seller-finance sheet", () => {
  const financed = 950_000;
  it("scheduled monthly payment", () => {
    expect(amortisedInstalment(financed, 7, 240)).toBeCloseTo(7365.339888379309, 6);
  });
  it("settlement amount after 90 instalments", () => {
    expect(balanceAfter(financed, 7, 240, 90)).toBeCloseTo(734947.5595630168, 4);
  });
  it("a settlement date on the 90th instalment's due date counts 90 instalments", () => {
    expect(instalmentsPaidBy("2027-01-01", "2034-06-01")).toBe(90);
  });
});
