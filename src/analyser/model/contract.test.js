import { describe, it, expect } from "vitest";
import { defaultDeal, normaliseDeal } from "./index.js";
import { setOwner, addOwner, removeOwner, isSectional, emptyOwner, NINE_STONES as DOC_SEED } from "./contract.js";
import { fridayOnOrAfter, todayPlus } from "../contract/format.js";

describe("contract defaults", () => {
  it("start with one empty owner and no lead seller name", () => {
    const d = defaultDeal();
    expect(d.leadSellerName).toBe("");
    expect(d.owners).toEqual([emptyOwner()]);
    expect(d.ls_sectional).toBe("No");
  });
  it("buyer defaults to Nine Stones / Kobus from the document seed", () => {
    const d = defaultDeal();
    expect(d.buyer_name_1).toBe(DOC_SEED.buyer_name_1);
    expect(d.buyer_id_1).toBe(DOC_SEED.buyer_id_1);
    expect(d.buyer_email_1).toBe(DOC_SEED.buyer_email_1);
    expect(d.buyer_signatory).toBe(DOC_SEED.buyer_signatory);
  });
  it("attorney is blank; dates and terms default as in the old generator", () => {
    const d = defaultDeal();
    expect(d.attorney_firm).toBe(""); // blank = the regional default (contract/attorney.js)
    expect(d.attorney_phone).toBe("");
    expect(d.attorney_email).toBe("");
    expect(d.attorney_address).toBe("");
    expect(d.agreed_settlement_date).toBe("");
    expect(d.bank_interest_rate).toBe("");
    expect(d.bank_remaining_months).toBe("");
    expect(d.transfer_date).toBe(fridayOnOrAfter(42));
    expect(new Date(d.transfer_date + "T12:00:00Z").getUTCDay()).toBe(5);
    expect(d.occupation_date).toBe("On Transfer");
    expect(d.offer_expiry).toBe(todayPlus(5));
    expect(d.inspection_days).toBe("14 business days");
    expect(d.bond_amount).toBe("");
    expect(d.property_address).toBe("");
  });
  it("are not shared between deals", () => {
    const a = defaultDeal();
    const b = defaultDeal();
    expect(a.owners).not.toBe(b.owners);
    expect(a.owners[0]).not.toBe(b.owners[0]);
    a.owners[0].name = "Changed";
    a.owners.push(emptyOwner());
    expect(b.owners).toEqual([emptyOwner()]);
    expect(defaultDeal().owners).toEqual([emptyOwner()]);
  });
  it("normalise keeps saved contract details", () => {
    const d = normaliseDeal({ owners: [{ name: "Jan", idNumber: "1", maritalStatus: "Single" }], buyer_name_1: "Someone" });
    expect(d.owners[0].name).toBe("Jan");
    expect(d.buyer_name_1).toBe("Someone");
    expect(d.buyer_id_1).toBe(DOC_SEED.buyer_id_1);
  });
});

describe("owner patches", () => {
  const deal = { owners: [{ name: "A", idNumber: "", maritalStatus: "" }] };
  it("set one owner's field without mutating the deal", () => {
    const p = setOwner(deal, 0, { idNumber: "800101" });
    expect(p.owners[0]).toEqual({ name: "A", idNumber: "800101", maritalStatus: "" });
    expect(deal.owners[0].idNumber).toBe("");
  });
  it("add and remove owners", () => {
    const two = addOwner(deal).owners;
    expect(two).toHaveLength(2);
    expect(deal.owners).toHaveLength(1);
    expect(removeOwner({ owners: two }, 0).owners).toEqual([emptyOwner()]);
  });
  it("removing the last owner leaves one empty row", () => {
    expect(removeOwner(deal, 0).owners).toEqual([emptyOwner()]);
  });
});

describe("sectional title", () => {
  it("reads Yes/No", () => {
    expect(isSectional({ ls_sectional: "Yes" })).toBe(true);
    expect(isSectional({ ls_sectional: "No" })).toBe(false);
    expect(isSectional({})).toBe(false);
  });
});
