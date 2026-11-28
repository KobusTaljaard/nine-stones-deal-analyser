import { describe, it, expect } from "vitest";
import {
  amortisedInstalment, balanceAfter, addMonths, parseIso, firstInstalmentDate, instalmentsPaidBy,
  bondTakeoverRateTerm, earliestPartnershipSettlement, agreedSettlement,
} from "./settlement.js";
import { monthlyInstalment } from "../products/partnership.js";

describe("amortisation", () => {
  it("matches the partnership instalment for 7% over 360 months", () => {
    expect(amortisedInstalment(750_000, 7, 360)).toBeCloseTo(monthlyInstalment(750_000), 6);
  });
  it("R100 000 at 12% over 12 months is R8 884.88", () => {
    expect(amortisedInstalment(100_000, 12, 12)).toBeCloseTo(8884.88, 2);
  });
  it("no term → null; zero principal → 0; zero rate → straight line", () => {
    expect(amortisedInstalment(100_000, 12, 0)).toBeNull();
    expect(amortisedInstalment(0, 12, 12)).toBe(0);
    expect(amortisedInstalment(120_000, 0, 12)).toBe(10_000);
  });
  it("balance after k instalments", () => {
    expect(balanceAfter(100_000, 12, 12, 0)).toBe(100_000);
    expect(balanceAfter(100_000, 12, 12, 12)).toBe(0);
    expect(balanceAfter(100_000, 12, 12, 13)).toBe(0);
    // After one instalment: 100 000 × 1.01 − 8 884.88
    expect(balanceAfter(100_000, 12, 12, 1)).toBeCloseTo(101_000 - amortisedInstalment(100_000, 12, 12), 6);
    expect(balanceAfter(120_000, 0, 12, 3)).toBe(90_000);
  });
});

describe("dates", () => {
  it("parses only real yyyy-mm-dd dates", () => {
    expect(parseIso("2027-02-28")).toEqual({ y: 2027, m: 2, d: 28 });
    expect(parseIso("2027-02-29")).toBeNull();
    expect(parseIso("29/02/2028")).toBeNull();
  });
  it("adds months, clamping to the month end", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2027-11-15", 2)).toBe("2028-01-15");
    expect(addMonths("2027-01-29", 180)).toBe("2042-01-29");
    expect(addMonths("", 1)).toBeNull();
  });
  it("first instalment: the typed date, else a month after transfer", () => {
    expect(firstInstalmentDate({ transfer_date: "2027-01-29" })).toBe("2027-02-28");
    expect(firstInstalmentDate({ transfer_date: "2027-01-29", first_instal: "2027-03-01" })).toBe("2027-03-01");
    expect(firstInstalmentDate({ transfer_date: "" })).toBeNull();
  });
  it("counts the instalments due on or before the settlement date", () => {
    expect(instalmentsPaidBy("2027-03-01", "2027-02-28")).toBe(0);
    expect(instalmentsPaidBy("2027-03-01", "2027-03-01")).toBe(1);
    expect(instalmentsPaidBy("2027-03-01", "2027-03-31")).toBe(1);
    expect(instalmentsPaidBy("2027-03-01", "2028-03-01")).toBe(13);
    expect(instalmentsPaidBy("2027-01-31", "2027-02-27")).toBe(1);
    expect(instalmentsPaidBy("2027-01-31", "2027-02-28")).toBe(2);
  });
});

describe("bond takeover rate and term", () => {
  it("defaults to the bank's rate and the bank's months left + 3", () => {
    expect(bondTakeoverRateTerm({ bank_interest_rate: "11.75", bank_remaining_months: "240" }))
      .toMatchObject({ rate: 11.75, months: 243, rateTyped: false, monthsTyped: false });
  });
  it("typed contract values win", () => {
    expect(bondTakeoverRateTerm({ bank_interest_rate: "11.75", bank_remaining_months: "240", bond_interest_rate: "12", bond_term_months: "242" }))
      .toMatchObject({ rate: 12, months: 242, bankRate: 11.75, bankMonths: 240 });
  });
  it("nothing typed → nothing", () => {
    expect(bondTakeoverRateTerm({})).toMatchObject({ rate: null, months: null, bankInstalment: null });
  });
});

describe("agreed settlement", () => {
  const terms = { balance: 750_000, interestPct: 7, months: 360 };
  it("blank → runs the full term", () => {
    expect(agreedSettlement({ transfer_date: "2027-01-29" }, terms)).toMatchObject({ date: "", amount: null });
  });
  it("balance owed on the agreed date", () => {
    const s = agreedSettlement({ transfer_date: "2027-01-29", agreed_settlement_date: "2042-02-01" }, terms);
    expect(s.paid).toBe(180);
    expect(s.amount).toBeCloseTo(balanceAfter(750_000, 7, 360, 180), 6);
  });
  it("partnership earliest settlement from the transfer date", () => {
    const deal = (depositValue) => ({ marketValue: 1_000_000, depositMode: "rand", depositValue, transfer_date: "2027-01-29" });
    expect(earliestPartnershipSettlement(deal(50_000))).toMatchObject({ years: 15, date: "2042-01-29" });
    expect(earliestPartnershipSettlement(deal(100_000))).toMatchObject({ years: 10, date: "2037-01-29" });
    expect(earliestPartnershipSettlement(deal(0))).toMatchObject({ years: 20, zeroDeposit: true, date: "2047-01-29" });
  });
});
