// Test fixture shared by documents.test.js and pdf.test.js.
import { defaultDeal } from "../model/index.js";

export const owner = (name, idNumber = "", maritalStatus = "") => ({ name, idNumber, maritalStatus });

// A deal that every product can price: market value R1m, ARV R1.4m, asking R800k.
export function sampleDeal(over = {}) {
  return {
    ...defaultDeal(),
    marketValue: 1_000_000,
    arv: 1_400_000,
    askingPrice: 800_000,
    rentLow: 9_000,
    rentHigh: 11_000,
    bondBalance: 500_000,
    arrears: 20_000,
    bondInstalment: 6_500,
    depositMode: "rand",
    depositValue: 50_000,
    selectedProducts: ["onSale", "bondTakeover", "partnership"],
    agreedPrices: { onSale: 0, bondTakeover: 750_000, partnership: 800_000 },
    leadSellerName: "Maria van Wyk",
    owners: [owner("Jan van Wyk", "7001015800081", "Married in community of property"),
      owner("Maria van Wyk", "7202020800082", "Married in community of property")],
    seller_cell: "082 000 0000",
    seller_email: "maria@example.com",
    ls_erf: "1252",
    ls_township: "Trim Park",
    ls_street_no: "8",
    ls_street_name: "Totius Street",
    ls_suburb: "Trim Park",
    ls_city: "Mokopane",
    ls_title_deed_no: "T12345/2015",
    ls_extent_m2: "595",
    sign_place: "Somerset West",
    sign_date: "2026-12-01",
    ...over,
  };
}
