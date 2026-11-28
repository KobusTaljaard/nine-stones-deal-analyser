import { DOC_SEED } from "../../lib/docFields.js";

// Contract section (SPEC §9; DECISIONS "Inputs", round 4). Entered on the Contracts tab.
// The property report (Lightstone, sometimes Loom or WinDeed) is the source of truth for
// legal names; there is no live link, so everything here is typed in from the PDF.
//
// Keys reuse the old document generator's keys (src/lib/docFields.js) wherever one exists,
// so the merged-PDF ticket can fill deed.pdf / addA.pdf / addB.pdf with little mapping:
//   ls_* = property legal description, buyer_* = buyer (Nine Stones), from DOC_SEED.
// New keys with no docFields equivalent: leadSellerName, owners, ls_township,
// ls_title_deed_no, ls_extent_m2.
//   owners[i].name / .idNumber / .maritalStatus → seller_name_{i+1} / seller_id_{i+1} / seller_marital_{i+1}

export const SECTIONAL_OPTIONS = [
  { value: "No", label: "No – freehold (erf)" },
  { value: "Yes", label: "Yes – sectional title (unit in a scheme)" },
];

export const BUYER_KEYS = [
  "buyer_name_1", "buyer_id_1", "buyer_marital_1", "buyer_address_1",
  "buyer_email_1", "buyer_cell_1", "buyer_tax", "buyer_signatory",
];

export function emptyOwner() {
  return { name: "", idNumber: "", maritalStatus: "" };
}

const buyerDefaults = Object.fromEntries(BUYER_KEYS.map((k) => [k, DOC_SEED[k] ?? ""]));

// Getters so every defaultDeal() gets its own owners array (defaults are copied shallowly).
export const defaults = {
  leadSellerName: "",                 // The seller's name as the lead gave it.
  get owners() { return [emptyOwner()]; }, // Registered owners, typed from the property report.
  ls_sectional: DOC_SEED.ls_sectional ?? "No",
  ls_erf: "",
  ls_unit_no: "",
  ls_section_no: "",
  ls_ss_name: "",
  ls_ss_no: "",
  ls_township: "",
  ls_title_deed_no: "",
  ls_extent_m2: "",
  ...buyerDefaults,                    // Kobus / Nine Stones by default, editable.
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
