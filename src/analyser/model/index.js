// The rebuild's deal data model. One flat object stored in deals.inputs,
// tagged with v: 2 so it can never be confused with the old app's inputs.
// Each section owns its own file so tickets can change one without the others.
import * as property from "./property.js";
import * as scores from "./scores.js";
import * as money from "./money.js";
import * as repairs from "./repairs.js";
import * as products from "./products.js";
import * as contract from "./contract.js";

export const MODEL_VERSION = 2;
const SECTIONS = [property, scores, money, repairs, products, contract];

export function defaultDeal() {
  return Object.assign({ v: MODEL_VERSION }, ...SECTIONS.map((s) => s.defaults));
}

// Fill in any fields a saved deal is missing (e.g. added after it was saved).
// money.migrate first maps an old single `arrears` onto ratesArrears.
export function normaliseDeal(raw) {
  return { ...defaultDeal(), ...money.migrate(raw || {}), v: MODEL_VERSION };
}

export function isNewModel(inputs) {
  return !!inputs && inputs.v === MODEL_VERSION;
}

export function isConfirmed(inputs) {
  return !!(inputs && inputs.confirmed);
}
