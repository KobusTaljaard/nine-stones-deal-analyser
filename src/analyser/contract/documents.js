// Which documents make up each product's contract, and what goes in every field
// of the templates (SPEC §9; DECISIONS "Scope", round 4 "Contract price"). Pure:
// deal in, field values out. contract/pdf.js does the PDF work.
//
// Templates (public/templates, AcroForm text fields, field names = the keys below):
//   deed.pdf  Offer to Purchase / Deed of Sale  (5 pages)
//   addA.pdf  Addendum A – Kustingsbrief / seller finance (2 pages)
//   addB.pdf  Addendum B – instalment sale (2 pages)
// Addenda A and B share one field layout, so they get the same values.
import { toNum } from "../num.js";
import { depositRand } from "../model/money.js";
import { isSectional, ownersOf } from "../model/contract.js";
import { monthlyInstalment, INTEREST_RATE, TERM_YEARS } from "../products/partnership.js";
import { contractPrice, sellerMatchesOwners } from "./checks.js";
import { effectiveAttorney } from "./attorney.js";
import {
  amortisedInstalment, bondTakeoverRateTerm, bondTakeoverWarnings, agreedSettlement, settlementWarnings,
} from "./settlement.js";
import { pdfRand, randWords, pctWords, monthsWords, sanitiseFilename } from "./format.js";

export const DOCUMENTS = {
  deed: { key: "deed", file: "deed.pdf", label: "Offer to Purchase" },
  addA: { key: "addA", file: "addA.pdf", label: "Addendum A (Kustingsbrief)" },
  addB: { key: "addB", file: "addB.pdf", label: "Addendum B (instalment sale)" },
};

// In merge order: the OTP first, then Addendum A, then Addendum B.
const PRODUCT_DOCUMENTS = {
  onSale: ["deed"],
  bondTakeover: ["deed", "addB"],
  partnership: ["deed", "addA", "addB"],
};

export const PRODUCT_NAMES = {
  onSale: "On-sale",
  bondTakeover: "Bond takeover",
  partnership: "Property partnership",
};

export function documentsFor(productKey) {
  const docs = PRODUCT_DOCUMENTS[productKey];
  if (!docs) throw new Error(`Unknown product: ${productKey}`);
  return [...docs];
}

// The templates have room for two sellers (seller_*_1 and seller_*_2).
export const SELLER_SLOTS = 2;

const blank = (v) => String(v ?? "").trim() === "";
const trim = (v) => String(v ?? "").trim();

// Owners with anything typed in, in the order typed (as on the property report).
// The first two go on the contract; the rest are `overflow` and must be added by hand.
// The lead's contact details (address, email, cell) go on the owner whose name matches
// the lead's seller name, or on seller 1 when no owner matches.
export function contractSellers(deal) {
  const d = deal || {};
  const owners = ownersOf(d).filter((o) => o && (!blank(o.name) || !blank(o.idNumber) || !blank(o.maritalStatus)));
  const slots = owners.slice(0, SELLER_SLOTS);
  const matched = owners.findIndex((o) => sellerMatchesOwners(d.leadSellerName, [o]));
  const contactAt = matched === -1 ? 0 : matched;
  const sellers = slots.map((o, i) => ({
    name: trim(o.name),
    idNumber: trim(o.idNumber),
    maritalStatus: trim(o.maritalStatus),
    address: i === contactAt ? trim(d.seller_address) : "",
    email: i === contactAt ? trim(d.seller_email) : "",
    cell: i === contactAt ? trim(d.seller_cell) : "",
  }));
  return { sellers, overflow: owners.slice(SELLER_SLOTS) };
}

// Street address: the street fields when any is filled, else the Input tab's address.
export function streetAddress(deal) {
  const d = deal || {};
  const street = [trim(d.ls_street_no), trim(d.ls_street_name)].filter(Boolean).join(" ");
  const parts = [street, trim(d.ls_suburb), trim(d.ls_city), trim(d.ls_municipality)].filter(Boolean);
  return parts.length ? parts.join(", ") : trim(d.address);
}

// The legal description the contract uses, e.g.
//   "Erf 1252, Trim Park, situated at 8 Totius Street, Trim Park, Mokopane,
//    held under Title Deed No. T12345/2015, extent 595 m²"
//   "Unit 4 (Section 4) in the scheme De Beer Court No. 123/1998, Wonderboom South, situated at …"
export function composePropertyDescription(deal) {
  const d = deal || {};
  let head;
  if (isSectional(d)) {
    const bits = [];
    if (trim(d.ls_unit_no)) bits.push("Unit " + trim(d.ls_unit_no));
    if (trim(d.ls_section_no)) bits.push("(Section " + trim(d.ls_section_no) + ")");
    let scheme = "";
    if (trim(d.ls_ss_name)) scheme += "in the scheme " + trim(d.ls_ss_name);
    if (trim(d.ls_ss_no)) scheme += (scheme ? " " : "in scheme ") + "No. " + trim(d.ls_ss_no);
    head = [bits.join(" "), scheme].filter(Boolean).join(" ");
  } else {
    head = trim(d.ls_erf) ? "Erf " + trim(d.ls_erf) : "";
  }
  const street = streetAddress(d);
  return [
    head,
    trim(d.ls_township),
    street ? "situated at " + street : "",
    trim(d.ls_title_deed_no) ? "held under Title Deed No. " + trim(d.ls_title_deed_no) : "",
    trim(d.ls_extent_m2) ? "extent " + trim(d.ls_extent_m2) + " m²" : "",
  ].filter(Boolean).join(", ");
}

// A hand-typed description wins; blank means composed.
export function propertyDescription(deal) {
  return trim(deal?.property_address) || composePropertyDescription(deal);
}

// The numbers for one product's contract. Money is in rand; null = leave blank.
//   price       contractPrice(): agreed price, else that product's maximum offer.
//   deposit     paid before / at signing and so not financed:
//                 on-sale: none (cash sale);
//                 bond takeover and partnership: the deposit from the Input tab (rand, or %
//                 of market value). For a bond takeover it is an agreed amount, often zero,
//                 that goes toward arrears, moving costs or other debt – not the seller's equity.
//   balance     price − deposit (at least 0): the "balance financed" on the addenda.
//   interestPct / months / instalment (addenda only):
//                 bond takeover: the contract rate and term (bondTakeoverRateTerm: default
//                   the bank's rate and the bank's months left + 3); instalment = standard
//                   amortisation of the balance at that rate over that term;
//                 partnership: 7% over 30 years (360 months); instalment = the amortised
//                   instalment on the balance, as on the Partnership tab.
export function productTerms(deal, productKey) {
  const d = deal || {};
  const cp = contractPrice(d, productKey);
  const price = cp.price === null ? null : cp.price;
  const none = { price, deposit: null, balance: null, interestPct: null, months: null, instalment: null, contract: cp };
  if (productKey === "onSale" || price === null) return none;
  const deposit = depositRand(d);
  const balance = Math.max(0, price - deposit);
  if (productKey === "bondTakeover") {
    const { rate, months } = bondTakeoverRateTerm(d);
    const instalment = rate === null || months === null ? null : amortisedInstalment(balance, rate, months);
    return { ...none, deposit, balance, interestPct: rate, months, instalment };
  }
  // partnership
  return {
    ...none,
    deposit,
    balance,
    interestPct: Math.round(INTEREST_RATE * 10000) / 100,
    months: TERM_YEARS * 12,
    instalment: monthlyInstalment(balance),
  };
}

const NINE_STONES_RE = /nine stones/i;

// Signature pages (deed and both addenda). The buyer's place and date are filled;
// the seller's place and date stay blank for the seller to complete.
function signatureFields(deal, sellers) {
  const d = deal || {};
  return {
    buyer_sign_place: trim(d.sign_place),
    buyer_sign_date: trim(d.sign_date),
    seller1_name: sellers[0]?.name || "",
    seller2_name: sellers[1]?.name || "",
    buyer1_name: trim(d.buyer_signatory) || (NINE_STONES_RE.test(d.buyer_name_1 || "") ? "JJ Taljaard, duly authorised" : trim(d.buyer_name_1)),
    buyer2_name: "",
  };
}

// deed.pdf field → value. Second buyer fields stay blank: the analyser has one buyer.
export function deedFields(deal, productKey) {
  const d = deal || {};
  const { sellers } = contractSellers(d);
  const t = productTerms(d, productKey);
  const s = (i, k) => sellers[i]?.[k] || "";
  const attorney = effectiveAttorney(d);
  return {
    ...signatureFields(d, sellers),
    seller_name_1: s(0, "name"), seller_id_1: s(0, "idNumber"), seller_marital_1: s(0, "maritalStatus"),
    seller_address_1: s(0, "address"), seller_email_1: s(0, "email"), seller_cell_1: s(0, "cell"),
    seller_name_2: s(1, "name"), seller_id_2: s(1, "idNumber"), seller_marital_2: s(1, "maritalStatus"),
    seller_address_2: s(1, "address"), seller_email_2: s(1, "email"), seller_cell_2: s(1, "cell"),
    buyer_name_1: trim(d.buyer_name_1), buyer_id_1: trim(d.buyer_id_1), buyer_address_1: trim(d.buyer_address_1),
    buyer_marital_1: blank(d.buyer_marital_1) ? (NINE_STONES_RE.test(d.buyer_name_1 || "") ? "N/A" : "") : trim(d.buyer_marital_1),
    buyer_email_1: trim(d.buyer_email_1), buyer_cell_1: trim(d.buyer_cell_1),
    buyer_name_2: "", buyer_id_2: "", buyer_address_2: "", buyer_marital_2: "", buyer_email_2: "", buyer_cell_2: "",
    property_address: propertyDescription(d),
    property_excluded: trim(d.property_excluded),
    price_amount: t.price === null ? "" : pdfRand(t.price),
    price_words: t.price === null ? "" : randWords(t.price),
    deposit_amount: t.deposit ? pdfRand(t.deposit) : "",
    deposit_words: t.deposit ? randWords(t.deposit) : "",
    attorney_firm: attorney.attorney_firm, attorney_address: attorney.attorney_address,
    attorney_phone: attorney.attorney_phone, attorney_email: attorney.attorney_email,
    bond_amount: toNum(d.bond_amount) ? pdfRand(d.bond_amount) : "",
    bond_days: trim(d.bond_days),
    transfer_date: trim(d.transfer_date), occupation_date: trim(d.occupation_date),
    occupation_rent: toNum(d.occupation_rent) ? pdfRand(d.occupation_rent) : "",
    special_conditions: String(d.special_conditions ?? ""),
    inspection_days: trim(d.inspection_days),
    offer_expiry: trim(d.offer_expiry),
  };
}

// addA.pdf / addB.pdf field → value (same layout).
// Balloon fields = the agreed early settlement (settlement.js): blank when none is
// agreed (the sale runs its full term); else the date and the balance owed on it.
export function addendumFields(deal, productKey) {
  const d = deal || {};
  const { sellers } = contractSellers(d);
  const t = productTerms(d, productKey);
  const settle = agreedSettlement(d, t);
  return {
    seller_name: sellers.map((x) => x.name).filter(Boolean).join(" and "),
    buyer_name: trim(d.buyer_name_1),
    property_desc: propertyDescription(d),
    dos_date: trim(d.dos_date) || trim(d.sign_date),
    loan_amount: t.balance === null ? "" : pdfRand(t.balance),
    amount_words: t.balance === null ? "" : randWords(t.balance),
    interest_rate: t.interestPct === null ? "" : pctWords(t.interestPct),
    loan_period: t.months === null ? "" : monthsWords(t.months),
    instalment: t.instalment === null ? "" : pdfRand(t.instalment),
    first_instal: trim(d.first_instal),
    balloon_amt: settle.amount === null ? "" : pdfRand(settle.amount),
    balloon_date: settle.date,
    ...signatureFields(d, sellers),
  };
}

export function documentFields(deal, productKey, docKey) {
  if (docKey === "deed") return deedFields(deal, productKey);
  if (docKey === "addA" || docKey === "addB") return addendumFields(deal, productKey);
  throw new Error(`Unknown document: ${docKey}`);
}

// "OTP-{seller} - {street}, {suburb} - {product}.pdf" (the old dealFilename rule plus the
// product). Seller: the lead's seller name, else seller 1. Street and suburb from the street
// fields, else the Input tab's address.
export function contractFilename(deal, productKey) {
  const d = deal || {};
  const seller = trim(d.leadSellerName) || contractSellers(d).sellers[0]?.name || "";
  const street = [trim(d.ls_street_no), trim(d.ls_street_name)].filter(Boolean).join(" ");
  const place = [street, trim(d.ls_suburb) || trim(d.ls_city)].filter(Boolean).join(", ") || trim(d.address);
  const core = [seller, place].filter(Boolean).join(" - ");
  return sanitiseFilename(`OTP-${core}${core ? " - " : ""}${PRODUCT_NAMES[productKey] || productKey}`) + ".pdf";
}

// Flags shown next to a product's download button. None of them blocks generation.
// level "bad" = red, "warn" = yellow (bond takeover rate / term / instalment, settlement).
export function contractWarnings(deal, productKey) {
  const d = deal || {};
  const out = [];
  const cp = contractPrice(d, productKey);
  if (cp.price === null) {
    out.push({ id: "noPrice", text: "No contract price yet (no agreed price or maximum offer) – the price will be blank." });
  }
  if (cp.aboveMaximum) {
    out.push({ id: "aboveMaximum", text: "The agreed price is above the maximum offer." });
  }
  const owners = ownersOf(d);
  const haveSeller = !blank(d.leadSellerName);
  const haveOwners = owners.some((o) => !blank(o?.name));
  if (haveSeller && haveOwners && !sellerMatchesOwners(d.leadSellerName, owners)) {
    out.push({ id: "sellerMismatch", text: "Seller name doesn't match the registered owners on the property report." });
  }
  const { overflow } = contractSellers(d);
  if (overflow.length) {
    const names = overflow.map((o) => trim(o.name) || "an unnamed owner").join(", ");
    out.push({
      id: "tooManyOwners",
      text: `The template only has room for ${SELLER_SLOTS} sellers – add the rest by hand: ${names}.`,
    });
  }
  if (productKey === "bondTakeover" || productKey === "partnership") {
    const t = productTerms(d, productKey);
    if (productKey === "bondTakeover") out.push(...bondTakeoverWarnings(d, t.instalment));
    out.push(...settlementWarnings(d, productKey, t));
  }
  return out.map((w) => ({ level: "warn", ...w }));
}
