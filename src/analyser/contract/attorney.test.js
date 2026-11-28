import { describe, it, expect } from "vitest";
import { defaultDeal, normaliseDeal } from "../model/index.js";
import { effectiveAttorney, attorneyRegion, attorneyNote, REGIONAL_ATTORNEYS, LEGACY_STBB } from "./attorney.js";
import { deedFields } from "./documents.js";
import { sampleDeal } from "./sampleDeal.fixture.js";

const deal = (address, over = {}) => ({ ...defaultDeal(), address, ...over });

describe("attorney by region", () => {
  it("Cape Town metro → MMD Attorneys", () => {
    const a = effectiveAttorney(deal("12 Main Rd, Durbanville, 7550"));
    expect(a).toMatchObject({
      source: "regional", region: "capeTown",
      attorney_firm: "MMD Attorneys – Anneme van Berge",
      attorney_email: "anneme@mmdlaw.co.za",
      attorney_phone: "021 204 3379 (office) / 082 851 7903 (cell)",
      attorney_address: "1 Lourensford Road, Somerset West, 7129",
    });
    expect(attorneyNote(deal("Sea Point, Cape Town"))).toBe("Default for Cape Town");
  });
  it("KwaZulu-Natal → McGarr & Co., no email", () => {
    const a = effectiveAttorney(deal("5 Marine Drive, Margate, 4275"));
    expect(a).toMatchObject({
      source: "regional", region: "kzn",
      attorney_firm: "McGarr & Co. – Elsabé Els",
      attorney_phone: "039 312 2662 (office) / 082 257 5684 (cell)",
      attorney_email: "",
      attorney_address: "41 Boyes Lane, Margate, 4275",
    });
    expect(attorneyRegion(deal("Umhlanga Rocks, Durban"))).toBe("kzn");
    expect(attorneyNote(deal("Pietermaritzburg"))).toBe("Default for KZN");
  });
  it("elsewhere → blank", () => {
    for (const address of ["5 Rivonia Rd, Sandton, 2196", "Stellenbosch 7600", "Somewhere unknown", ""]) {
      const a = effectiveAttorney(deal(address));
      expect(a.source).toBe("none");
      expect(a.attorney_firm).toBe("");
      expect(a.attorney_address).toBe("");
    }
    expect(attorneyNote(deal("Polokwane"))).toBe("No default attorney for this region");
  });
  it("falls back to the property's street fields when the Input address is blank", () => {
    expect(attorneyRegion(deal("", { ls_street_name: "Marine Drive", ls_city: "Margate" }))).toBe("kzn");
  });
  it("a typed attorney wins", () => {
    const a = effectiveAttorney(deal("Durbanville 7550", { attorney_firm: "Other Inc", attorney_phone: "", attorney_email: "", attorney_address: "" }));
    expect(a).toMatchObject({ source: "typed", attorney_firm: "Other Inc", attorney_email: "" });
  });
  it("the old STBB default saved on older deals counts as not typed", () => {
    const a = effectiveAttorney(deal("Margate 4275", LEGACY_STBB));
    expect(a.source).toBe("regional");
    expect(a.attorney_firm).toBe(REGIONAL_ATTORNEYS.kzn.attorney_firm);
    const edited = effectiveAttorney(deal("Margate 4275", { ...LEGACY_STBB, attorney_phone: "021 000 0000" }));
    expect(edited.source).toBe("typed");
  });
  it("imported deals (no attorney fields) pick up the regional default", () => {
    const imported = normaliseDeal({ address: "8 Beach Rd, Strand, 7140" });
    expect(effectiveAttorney(imported).attorney_firm).toBe(REGIONAL_ATTORNEYS.capeTown.attorney_firm);
  });
  it("goes on the deed", () => {
    expect(deedFields(sampleDeal({ address: "Ballito 4420", ls_street_no: "", ls_street_name: "", ls_suburb: "", ls_city: "" }), "onSale").attorney_firm)
      .toBe(REGIONAL_ATTORNEYS.kzn.attorney_firm);
  });
});
