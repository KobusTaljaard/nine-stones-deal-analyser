// Contract checks (DECISIONS round 4: "Contract mismatch flag", "Contract price"). Pure.
import { agreedPrice } from "../model/products.js";
import { analyseOnSale } from "../products/onSale.js";
import { analyseBondTakeover } from "../products/bondTakeover.js";
import { analysePartnership } from "../products/partnership.js";

// How names are compared: capitals and all whitespace are ignored, so
// "Jan  van Wyk", "JAN VAN WYK" and "Smith - Jones" / "Smith-Jones" match.
// Curly apostrophes count as straight ones and en/em dashes as hyphens, so
// "O’Brien" matches "O'Brien". The punctuation itself still counts:
// "OBrien" does not match "O'Brien". No partial matches: "Jan" ≠ "Jan van Wyk".
export function normaliseName(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, "");
}

// True when the lead's seller name is one of the registered owners' names.
// False when either side is blank: there's nothing to match yet.
export function sellerMatchesOwners(sellerName, owners) {
  const seller = normaliseName(sellerName);
  if (!seller) return false;
  return (owners || []).some((o) => normaliseName(typeof o === "string" ? o : o?.name) === seller);
}

const MAXIMUM = {
  onSale: (deal) => analyseOnSale(deal).maximumOffer,
  bondTakeover: (deal) => analyseBondTakeover(deal).maximumOffer,
  partnership: (deal) => analysePartnership(deal).maximum,
};

// The price that goes on the contract for one product: the agreed price when one
// is set (> 0), otherwise that product's maximum offer. An agreed price above the
// maximum is flagged but still used; the PDF can still be generated.
// maximum (and so price, when nothing is agreed) is null when it can't be worked out yet.
export function contractPrice(deal, productKey) {
  const fn = MAXIMUM[productKey];
  if (!fn) throw new Error(`Unknown product: ${productKey}`);
  const raw = fn(deal || {});
  const maximum = raw === null || raw === undefined ? null : raw;
  const agreed = agreedPrice(deal, productKey);
  if (agreed > 0) {
    return { price: agreed, source: "agreed", aboveMaximum: maximum !== null && agreed > maximum, maximum };
  }
  return { price: maximum, source: "maximum", aboveMaximum: false, maximum };
}
