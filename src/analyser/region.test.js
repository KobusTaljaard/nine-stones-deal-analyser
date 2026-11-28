import { describe, it, expect } from "vitest";
import { regionFromAddress, REGION_YIELD } from "./region.js";

const r = (a) => regionFromAddress(a);

describe("regionFromAddress", () => {
  it("Cape Town metro by postal code", () => {
    expect(r("12 Wellington Rd, Durbanville, 7550")).toMatchObject({ region: "capeTown", recognised: true, matchedBy: "postal" });
    expect(r("3 Main Rd, Sea Point 8005").region).toBe("capeTown");
    expect(r("Somerset West 7130").region).toBe("capeTown");
  });

  it("Gauteng by postal code", () => {
    expect(r("5 Rivonia Rd, Sandton, 2196")).toMatchObject({ region: "gauteng", label: "Gauteng", recognised: true });
    expect(r("Vanderbijlpark 1911").region).toBe("gauteng");
  });

  it("Pretoria by postal code with a leading zero", () => {
    expect(r("181 Bronkhorst St, Brooklyn, 0181")).toMatchObject({ region: "gauteng", matchedBy: "postal", match: "0181" });
  });

  it("Cape Town metro and Gauteng by place name", () => {
    expect(r("12 Some St, Durbanville")).toMatchObject({ region: "capeTown", matchedBy: "place" });
    expect(r("Mitchell's Plain, Cape Town").region).toBe("capeTown");
    expect(r("Unit 4, Sandton")).toMatchObject({ region: "gauteng", recognised: true });
    expect(r("Hatfield, Pretoria").region).toBe("gauteng");
    expect(r("Somewhere, Gauteng").region).toBe("gauteng");
  });

  it("rest of SA, by postal code or place", () => {
    expect(r("1 Church St, Stellenbosch 7600")).toMatchObject({ region: "rest", label: "Rest of SA", recognised: true });
    expect(r("8 Main St, Kuruman")).toMatchObject({ region: "rest", recognised: true });
    expect(r("Florida Rd, Durban")).toMatchObject({ region: "rest", recognised: true });
    expect(r("Bloemfontein").region).toBe("rest");
    expect(r("Sasolburg 1947").region).toBe("rest");
  });

  it("Western Cape alone is not the Cape Town metro", () => {
    expect(r("Farm 12, Western Cape")).toMatchObject({ region: "rest", recognised: false });
  });

  it("unrecognised address falls back to rest", () => {
    expect(r("42 Nowhere Lane, Middle of Nowhere")).toEqual({
      region: "rest", label: "Rest of SA", recognised: false, matchedBy: null, match: null,
    });
    expect(r("").recognised).toBe(false);
    expect(r(undefined).region).toBe("rest");
  });

  it("postal code beats a conflicting place name", () => {
    expect(r("10 Main Rd, Sandton, 7550").region).toBe("capeTown");
    expect(r("Durbanville 2196").region).toBe("gauteng");
    expect(r("Kuruman 8001").region).toBe("capeTown");
  });

  it("a leading street number or unit number is not a postal code", () => {
    expect(r("7550 Long St, Sandton").region).toBe("gauteng");
    expect(r("Unit 2196, Durbanville").region).toBe("capeTown");
  });

  it("street names are not places; the town later in the address wins", () => {
    expect(r("12 Durban Rd, Bellville").region).toBe("capeTown");
    expect(r("Pretoria St, Hillbrow, Johannesburg").region).toBe("gauteng");
    expect(r("Cape Town Rd, Sandton").region).toBe("gauteng");
  });

  it("yields per region", () => {
    expect(REGION_YIELD).toEqual({ capeTown: 0.10, gauteng: 0.12, rest: 0.14 });
  });
});
