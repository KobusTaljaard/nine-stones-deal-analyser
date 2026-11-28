import { todayPlus, fridayOnOrAfter } from "../contract/format.js";

// Contract section (SPEC §9; DECISIONS "Inputs", round 4). Entered on the Contracts tab.
// The property report (Lightstone, sometimes Loom or WinDeed) is the source of truth for
// legal names; there is no live link, so everything here is typed in from the PDF.
//
// Keys reuse the old document generator's keys (the old docFields.js, now removed) wherever one exists,
// so they line up with the AcroForm field names in deed.pdf / addA.pdf / addB.pdf:
//   ls_* = property legal description, buyer_* = buyer (Nine Stones), attorney_*, dates and terms.
// New keys with no docFields equivalent: leadSellerName, owners, ls_township,
// ls_title_deed_no, ls_extent_m2, seller_address / seller_email / seller_cell (the lead
// seller's contact details), bank_interest_rate, bank_remaining_months, bond_interest_rate,
// bond_term_months (bond takeover Addendum B), agreed_settlement_date (any Addendum B).
//   owners[i].name / .idNumber / .maritalStatus → seller_name_{i+1} / seller_id_{i+1} / seller_marital_{i+1}
// How each key lands on the templates: contract/documents.js.

export const SECTIONAL_OPTIONS = [
  { value: "No", label: "No – freehold (erf)" },
  { value: "Yes", label: "Yes – sectional title (unit in a scheme)" },
];

// Nine Stones' own details and the standing contract defaults (the old DOC_SEED,
// moved here so the analyser doesn't depend on src/lib). All editable per deal.
export const NINE_STONES = {
  buyer_name_1: "Nine Stones Capital (Pty) Ltd",
  buyer_id_1: "2012/084151/07",
  buyer_email_1: "kobus@webuysahomes.co.za",
  buyer_cell_1: "083 232 7597",
  buyer_address_1: "13 Mont Blanc Street, Somerset West, 7130",
  buyer_marital_1: "N/A",
  buyer_tax: "9341489178",
  buyer_signatory: "JJ Taljaard, duly authorised",
  bond_days: "14 business days",
  inspection_days: "14 business days",
};

export const BUYER_KEYS = [
  "buyer_name_1", "buyer_id_1", "buyer_marital_1", "buyer_address_1",
  "buyer_email_1", "buyer_cell_1", "buyer_tax", "buyer_signatory",
];

export const ATTORNEY_KEYS = ["attorney_firm", "attorney_phone", "attorney_email", "attorney_address"];

export function emptyOwner() {
  return { name: "", idNumber: "", maritalStatus: "" };
}

const seeded = (keys) => Object.fromEntries(keys.map((k) => [k, NINE_STONES[k] ?? ""]));

// Getters so every defaultDeal() gets its own owners array and today's dates
// (defaults are copied shallowly; Object.assign / spread read the getters).
export const defaults = {
  leadSellerName: "",                 // The seller's name as the lead gave it.
  get owners() { return [emptyOwner()]; }, // Registered owners, typed from the property report.
  ls_sectional: "No",
  ls_erf: "",
  ls_unit_no: "",
  ls_section_no: "",
  ls_ss_name: "",
  ls_ss_no: "",
  ls_township: "",
  ls_title_deed_no: "",
  ls_extent_m2: "",
  ls_street_no: "",
  ls_street_name: "",
  ls_suburb: "",
  ls_city: "",
  ls_municipality: "",
  property_address: "",                // Hand-typed description; blank = composed from the ls_* fields.
  property_excluded: "",               // Fixtures excluded from the sale.
  seller_address: "",                  // The lead seller's contact details.
  seller_email: "",
  seller_cell: "",
  ...seeded(BUYER_KEYS),               // Kobus / Nine Stones by default, editable.
  // Attorney: blank = the regional default for the deal's address (contract/attorney.js):
  // MMD in the Cape Town metro, McGarr & Co. in KZN, none elsewhere.
  ...Object.fromEntries(ATTORNEY_KEYS.map((k) => [k, ""])),
  // Dates and terms. Dates are ISO yyyy-mm-dd, as in the old generator.
  get transfer_date() { return fridayOnOrAfter(42); }, // 6 weeks from capture, then the next Friday.
  occupation_date: "On Transfer",
  occupation_rent: "",
  get offer_expiry() { return todayPlus(5); },
  inspection_days: NINE_STONES.inspection_days,
  bond_amount: "",                     // Blank: none of the products uses a bank bond.
  bond_days: NINE_STONES.bond_days,
  special_conditions: "",
  sign_place: "",                      // Buyer's place and date on the signature pages.
  sign_date: "",
  dos_date: "",                        // "Deed of Sale signed on" (addenda); blank = sign_date.
  first_instal: "",                    // First instalment due (addenda); blank = a month after transfer.
  // Agreed early settlement (any Addendum B). Blank = runs the full term. When set, the
  // addenda's balloon date is this date and the balloon amount the balance owed on it
  // (contract/settlement.js). Not a special condition.
  agreed_settlement_date: "",
  bank_interest_rate: "",              // Bond takeover: the bond's rate, % a year (bond statement).
  bank_remaining_months: "",           // Bond takeover: months left on the bond (bond statement).
  bond_interest_rate: "",              // Bond takeover Addendum B rate; blank = the bank's rate.
  bond_term_months: "",                // Bond takeover Addendum B term; blank = bank's months left + 3.
};

export function isSectional(deal) {
  return String(deal?.ls_sectional || "").toLowerCase().startsWith("y");
}

export function ownersOf(deal) {
  return Array.isArray(deal?.owners) ? deal.owners : [];
}

// Patches for `set`. Always build new arrays/objects; never mutate the deal.
export function setOwner(deal, index, patch) {
  return { owners: ownersOf(deal).map((o, i) => (i === index ? { ...emptyOwner(), ...o, ...patch } : o)) };
}

export function addOwner(deal) {
  return { owners: [...ownersOf(deal), emptyOwner()] };
}

// Keeps at least one (empty) owner row so there is always somewhere to type.
export function removeOwner(deal, index) {
  const next = ownersOf(deal).filter((_, i) => i !== index);
  return { owners: next.length ? next : [emptyOwner()] };
}
