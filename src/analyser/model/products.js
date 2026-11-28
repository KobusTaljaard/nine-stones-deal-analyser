import { toNum } from "../num.js";

// Products section: confirmation (= approval) and the product selector.
// Product keys match PRODUCT_TABS in tabs/index.js.
export const PRODUCT_KEYS = ["onSale", "bondTakeover", "partnership"];

// Getters so every defaultDeal() gets its own array/object (it copies defaults shallowly).
export const defaults = {
  confirmed: false,       // "Confirm details are correct" = approval; the kanban reads this.
  confirmedAt: null,      // ISO timestamp of the last confirm, null when not confirmed.
  get selectedProducts() { return []; },  // Product keys picked in the selector, none until chosen.
  get agreedPrices() { return { onSale: 0, bondTakeover: 0, partnership: 0 }; }, // 0 = no price agreed yet.
};

export function isProductSelected(deal, key) {
  return Array.isArray(deal?.selectedProducts) && deal.selectedProducts.includes(key);
}

// Selected products in display order, ignoring unknown keys and duplicates.
export function selectedProducts(deal) {
  return PRODUCT_KEYS.filter((k) => isProductSelected(deal, k));
}

// The price agreed for one product; 0 when none has been agreed yet.
export function agreedPrice(deal, key) {
  return toNum(deal?.agreedPrices?.[key]);
}

// Patches for `set` — kept here so the component stays thin and they can be tested.
export function toggleProduct(deal, key) {
  const on = isProductSelected(deal, key);
  const next = on ? selectedProducts(deal).filter((k) => k !== key) : [...selectedProducts(deal), key];
  return { selectedProducts: PRODUCT_KEYS.filter((k) => next.includes(k)) };
}

export function setAgreedPrice(deal, key, value) {
  return { agreedPrices: { ...defaults.agreedPrices, ...(deal?.agreedPrices || {}), [key]: toNum(value) } };
}

export function confirmPatch(now = new Date()) {
  return { confirmed: true, confirmedAt: now.toISOString() };
}

export function unconfirmPatch() {
  return { confirmed: false, confirmedAt: null };
}

// How the delete confirmation names a deal, e.g. "Deal 47 – 12 Oak St".
export function dealName(dealNumber, address) {
  const no = `Deal ${dealNumber ?? "—"}`;
  return address ? `${no} – ${address}` : no;
}
