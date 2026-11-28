import { describe, it, expect } from "vitest";
import { defaultDeal } from "../model/index.js";
import {
  documentsFor, contractSellers, composePropertyDescription, propertyDescription, productTerms,
  deedFields, addendumFields, contractFilename, contractWarnings, streetAddress,
} from "./documents.js";
import { monthlyInstalment } from "../products/partnership.js";
import { pdfRand, randWords, monthsWords, pctWords, fridayOnOrAfter } from "./format.js";
import { sampleDeal, owner } from "./sampleDeal.fixture.js";
import { amortisedInstalment, balanceAfter } from "./settlement.js";

describe("documentsFor", () => {
  it("lists each product's documents in merge order", () => {
    expect(documentsFor("onSale")).toEqual(["deed"]);
    expect(documentsFor("bondTakeover")).toEqual(["deed", "addB"]);
    expect(documentsFor("partnership")).toEqual(["deed", "addA", "addB"]);
  });
  it("hands out a copy and rejects unknown products", () => {
    documentsFor("onSale").push("addA");
    expect(documentsFor("onSale")).toEqual(["deed"]);
    expect(() => documentsFor("nope")).toThrow();
  });
});

describe("sellers", () => {
  it("fills two slots from the owners, contact details on the owner the lead named", () => {
    const { sellers, overflow } = contractSellers(sampleDeal());
    expect(sellers.map((s) => s.name)).toEqual(["Jan van Wyk", "Maria van Wyk"]);
    expect(sellers[0].cell).toBe("");
    expect(sellers[1].cell).toBe("082 000 0000");
    expect(overflow).toEqual([]);
  });
  it("contact details go on seller 1 when the lead's name matches nobody", () => {
    const { sellers } = contractSellers(sampleDeal({ leadSellerName: "Someone Else" }));
    expect(sellers[0].email).toBe("maria@example.com");
  });
  it("skips empty owner rows", () => {
    const { sellers } = contractSellers(sampleDeal({ owners: [owner(""), owner("Jan van Wyk")] }));
    expect(sellers.map((s) => s.name)).toEqual(["Jan van Wyk"]);
  });
  it("a third owner overflows with a red warning, the first two are filled", () => {
    const d = sampleDeal({ owners: [owner("A One"), owner("B Two"), owner("C Three")], leadSellerName: "A One" });
    const { sellers, overflow } = contractSellers(d);
    expect(sellers.map((s) => s.name)).toEqual(["A One", "B Two"]);
    expect(overflow.map((o) => o.name)).toEqual(["C Three"]);
    const w = contractWarnings(d, "onSale").find((x) => x.id === "tooManyOwners");
    expect(w.text).toMatch(/only has room for 2 sellers – add the rest by hand: C Three/);
    expect(deedFields(d, "onSale").seller_name_2).toBe("B Two");
  });
});

describe("property description", () => {
  it("composes a freehold description with township, title deed and extent", () => {
    expect(composePropertyDescription(sampleDeal())).toBe(
      "Erf 1252, Trim Park, situated at 8 Totius Street, Trim Park, Mokopane, held under Title Deed No. T12345/2015, extent 595 m²",
    );
  });
  it("composes a sectional title description", () => {
    const d = sampleDeal({ ls_sectional: "Yes", ls_unit_no: "4", ls_section_no: "4", ls_ss_name: "De Beer Court", ls_ss_no: "123/1998", ls_township: "Wonderboom South" });
    expect(composePropertyDescription(d)).toMatch(/^Unit 4 \(Section 4\) in the scheme De Beer Court No\. 123\/1998, Wonderboom South, situated at 8 Totius Street/);
  });
  it("falls back to the Input tab address when no street fields are filled", () => {
    const d = sampleDeal({ ls_street_no: "", ls_street_name: "", ls_suburb: "", ls_city: "", address: "8 Totius St, Mokopane" });
    expect(streetAddress(d)).toBe("8 Totius St, Mokopane");
  });
  it("a hand-typed description wins", () => {
    expect(propertyDescription(sampleDeal({ property_address: "Portion 3 of Farm X" }))).toBe("Portion 3 of Farm X");
  });
});

describe("product terms", () => {
  it("on-sale: contract price only, no deposit or finance", () => {
    const t = productTerms(sampleDeal(), "onSale");
    expect(t.price).toBe(t.contract.maximum);
    expect(t.deposit).toBeNull();
    expect(t.balance).toBeNull();
  });
  it("bond takeover: deposit = the Input tab deposit, balance = price − deposit, amortised instalment", () => {
    const d = sampleDeal({ bond_interest_rate: "11.75", bond_term_months: "240" });
    const t = productTerms(d, "bondTakeover");
    expect(t.price).toBe(750_000);
    expect(t.deposit).toBe(50_000);
    expect(t.balance).toBe(700_000);
    expect(t.instalment).toBeCloseTo(amortisedInstalment(700_000, 11.75, 240), 6);
    expect(t.interestPct).toBe(11.75);
    expect(t.months).toBe(240);
  });
  it("bond takeover: a zero deposit finances the whole price", () => {
    const t = productTerms(sampleDeal({ depositValue: 0, bond_interest_rate: "11", bond_term_months: "120" }), "bondTakeover");
    expect(t.deposit).toBe(0);
    expect(t.balance).toBe(750_000);
    expect(deedFields(sampleDeal({ depositValue: 0 }), "bondTakeover").deposit_amount).toBe("");
  });
  it("bond takeover: rate and term blank until the bank's or the contract's are typed", () => {
    const t = productTerms(sampleDeal(), "bondTakeover");
    expect(t.interestPct).toBeNull();
    expect(t.months).toBeNull();
    expect(t.instalment).toBeNull();
  });
  it("bond takeover: rate defaults to the bank's, term to the bank's months left + 3", () => {
    const t = productTerms(sampleDeal({ bank_interest_rate: "11.5", bank_remaining_months: "200" }), "bondTakeover");
    expect(t.interestPct).toBe(11.5);
    expect(t.months).toBe(203);
    const typed = productTerms(sampleDeal({ bank_interest_rate: "11.5", bank_remaining_months: "200",
      bond_interest_rate: "12", bond_term_months: "202" }), "bondTakeover");
    expect(typed.interestPct).toBe(12);
    expect(typed.months).toBe(202);
  });
  it("partnership: deposit from the Input tab, 7% over 360 months", () => {
    const t = productTerms(sampleDeal(), "partnership");
    expect(t.price).toBe(800_000);
    expect(t.deposit).toBe(50_000);
    expect(t.balance).toBe(750_000);
    expect(t.interestPct).toBe(7);
    expect(t.months).toBe(360);
    expect(t.instalment).toBeCloseTo(monthlyInstalment(750_000), 6);
  });
});

describe("deed fields", () => {
  it("fill parties, property, price, attorney and dates", () => {
    const d = sampleDeal();
    const f = deedFields(d, "bondTakeover");
    expect(f.seller_name_1).toBe("Jan van Wyk");
    expect(f.seller_id_1).toBe("7001015800081");
    expect(f.seller_marital_2).toBe("Married in community of property");
    expect(f.seller1_name).toBe("Jan van Wyk");
    expect(f.seller2_name).toBe("Maria van Wyk");
    expect(f.buyer_name_1).toBe("Nine Stones Capital (Pty) Ltd");
    expect(f.buyer1_name).toBe("JJ Taljaard, duly authorised");
    expect(f.buyer_marital_1).toBe("N/A");
    expect(f.buyer_sign_place).toBe("Somerset West");
    expect(f.price_amount).toBe("R 750 000");
    expect(f.price_words).toBe("Seven Hundred and Fifty Thousand Rand");
    expect(f.deposit_amount).toBe("R 50 000");
    expect(f.deposit_words).toBe("Fifty Thousand Rand");
    expect(f.attorney_firm).toBe(""); // Mokopane: no regional attorney
    expect(f.transfer_date).toBe(fridayOnOrAfter(42));
    expect(f.occupation_date).toBe("On Transfer");
    expect(f.inspection_days).toBe("14 business days");
    expect(f.bond_amount).toBe("");
    expect(f.property_address).toBe(propertyDescription(d));
  });
  it("on-sale has no deposit", () => {
    const f = deedFields(sampleDeal(), "onSale");
    expect(f.deposit_amount).toBe("");
    expect(f.price_amount).toMatch(/^R \d/);
  });
  it("still fills when the agreed price is above the maximum", () => {
    const d = sampleDeal({ agreedPrices: { onSale: 0, bondTakeover: 2_000_000, partnership: 0 } });
    expect(deedFields(d, "bondTakeover").price_amount).toBe("R 2 000 000");
    expect(contractWarnings(d, "bondTakeover").map((w) => w.id)).toContain("aboveMaximum");
  });
  it("price is blank when there is nothing to price from", () => {
    const d = { ...defaultDeal(), selectedProducts: ["onSale"] };
    expect(deedFields(d, "onSale").price_amount).toBe("");
    expect(contractWarnings(d, "onSale").map((w) => w.id)).toContain("noPrice");
  });
});

describe("addendum fields", () => {
  it("partnership: balance, 7%, 360 months and the amortised instalment", () => {
    const f = addendumFields(sampleDeal(), "partnership");
    expect(f.seller_name).toBe("Jan van Wyk and Maria van Wyk");
    expect(f.buyer_name).toBe("Nine Stones Capital (Pty) Ltd");
    expect(f.loan_amount).toBe("R 750 000");
    expect(f.amount_words).toBe(randWords(750_000));
    expect(f.interest_rate).toBe(pctWords(7));
    expect(f.loan_period).toBe("360 months (30 years)");
    expect(f.instalment).toBe(pdfRand(monthlyInstalment(750_000)));
    expect(f.dos_date).toBe("2026-12-01");
    expect(f.balloon_amt).toBe("");
  });
  it("bond takeover: price − deposit at the contract rate and term", () => {
    const f = addendumFields(sampleDeal({ bond_interest_rate: "11.75", bond_term_months: "240", dos_date: "2026-12-02" }), "bondTakeover");
    expect(f.loan_amount).toBe("R 700 000");
    expect(f.interest_rate).toBe("11.75% per year");
    expect(f.loan_period).toBe(monthsWords(240));
    expect(f.instalment).toBe(pdfRand(amortisedInstalment(700_000, 11.75, 240)));
    expect(f.dos_date).toBe("2026-12-02");
    expect(f.balloon_amt).toBe("");
    expect(f.balloon_date).toBe("");
  });
  it("an agreed settlement date fills the balloon date and the balance owed on it", () => {
    const d = sampleDeal({ transfer_date: "2027-01-29", agreed_settlement_date: "2042-02-01" });
    const f = addendumFields(d, "partnership");
    expect(f.balloon_date).toBe("2042-02-01");
    // First instalment 2027-02-28 (a month after transfer); 180 due by 2042-02-01.
    expect(f.balloon_amt).toBe(pdfRand(balanceAfter(750_000, 7, 360, 180)));
    const typed = addendumFields({ ...d, first_instal: "2027-03-01" }, "partnership");
    expect(typed.balloon_amt).toBe(pdfRand(balanceAfter(750_000, 7, 360, 180))); // 2027-03-01 … 2042-02-01
    const bt = addendumFields({ ...d, bank_interest_rate: "11", bank_remaining_months: "177" }, "bondTakeover");
    expect(bt.balloon_amt).toBe("R 0"); // 180-month term paid off by then
  });
});

describe("filename and warnings", () => {
  it("names the file after seller, street and product", () => {
    expect(contractFilename(sampleDeal(), "partnership")).toBe("OTP-Maria van Wyk - 8 Totius Street, Trim Park - Property partnership.pdf");
    expect(contractFilename(sampleDeal({ leadSellerName: "A/B" }), "onSale")).toBe("OTP-AB - 8 Totius Street, Trim Park - On-sale.pdf");
  });
  it("flags a seller name that doesn't match the owners, without blocking", () => {
    const ids = contractWarnings(sampleDeal({ leadSellerName: "Koos" }), "onSale").map((w) => w.id);
    expect(ids).toContain("sellerMismatch");
    expect(contractWarnings(sampleDeal(), "partnership")).toEqual([]);
  });
});

describe("contract warnings (yellow)", () => {
  const ids = (d, p) => contractWarnings(d, p).filter((w) => w.level === "warn").map((w) => w.id);
  const bank = { bank_interest_rate: "11.5", bank_remaining_months: "200" };
  it("bond takeover defaults raise no rate or term warning", () => {
    expect(ids(sampleDeal({ ...bank, bondInstalment: 0 }), "bondTakeover")).toEqual([]);
  });
  it("rate below the bank's, term too short or too long", () => {
    expect(ids(sampleDeal({ ...bank, bond_interest_rate: "11", bondInstalment: 0 }), "bondTakeover")).toEqual(["rateBelowBank"]);
    expect(ids(sampleDeal({ ...bank, bond_term_months: "199", bondInstalment: 0 }), "bondTakeover")).toContain("termShort");
    expect(ids(sampleDeal({ ...bank, bond_term_months: "204", bondInstalment: 0 }), "bondTakeover")).toEqual(["termLong"]);
    expect(ids(sampleDeal({ ...bank, bond_term_months: "202", bondInstalment: 0 }), "bondTakeover")).toEqual([]);
  });
  it("instalment below the bank instalment doesn't cover the seller's bond payment", () => {
    const d = sampleDeal({ ...bank, bondInstalment: 9_000 });
    const w = contractWarnings(d, "bondTakeover").find((x) => x.id === "instalmentBelowBank");
    expect(w.level).toBe("warn");
    expect(w.text).toMatch(/doesn't cover the seller's bond payment/);
    expect(ids(sampleDeal({ ...bank, bondInstalment: 5_000 }), "bondTakeover")).toEqual([]);
  });
  it("partnership: settlement before the earliest allowed", () => {
    const base = { transfer_date: "2027-01-29" };
    // 5% deposit → 15 years
    expect(ids(sampleDeal({ ...base, agreed_settlement_date: "2042-01-28" }), "partnership")).toEqual(["settlementTooEarly"]);
    expect(ids(sampleDeal({ ...base, agreed_settlement_date: "2042-01-29" }), "partnership")).toEqual([]);
    // 10% deposit → 10 years
    expect(ids(sampleDeal({ ...base, depositValue: 100_000, agreed_settlement_date: "2037-01-29" }), "partnership")).toEqual([]);
    expect(ids(sampleDeal({ ...base, depositValue: 100_000, agreed_settlement_date: "2037-01-28" }), "partnership")).toEqual(["settlementTooEarly"]);
    // 0% → no early settlement, 20-year minimum
    const zero = contractWarnings(sampleDeal({ ...base, depositValue: 0, agreed_settlement_date: "2046-12-01" }), "partnership");
    expect(zero.find((w) => w.id === "settlementTooEarly").text).toMatch(/no early settlement, minimum term 20 years/);
  });
  it("no agreed date, no settlement warnings; a bad date is flagged", () => {
    expect(ids(sampleDeal(), "partnership")).toEqual([]);
    expect(ids(sampleDeal({ agreed_settlement_date: "1 March 2040" }), "partnership")).toEqual(["settlementDate"]);
  });
  it("contract flags are yellow warnings, never a No", () => {
    expect(contractWarnings(sampleDeal({ leadSellerName: "Koos" }), "onSale")[0].level).toBe("warn");
  });
});
