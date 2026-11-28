import { toNum } from "../num.js";

// Repairs section of the deal (SPEC §3): a replacement-only tick-list with an
// automatic estimate. Real quotes come later, in the inspection period.
// Roof and garden are deliberately excluded.
//
// deal.repairs is a map of item key -> ticked (true/false).
export const defaults = { repairs: {} };

const HOUSES = ["freestanding", "townhouse"];
const APARTMENTS = ["apartment"];
const ALL = [...HOUSES, ...APARTMENTS];

// Painting in + out, houses and townhouses: a straight line through the two
// anchors in the SPEC.
//   ~R60 000 for a 3–4 bed, taken as 175 m² (the middle of 150–200 m²)
//   ~R70 000 for 300 m²
// Slope = R10 000 / 125 m² = R80/m²; intercept = R60 000 − 175 × R80 = R46 000.
// So: painting = R46 000 + R80 × m². The R46 000 base (scaffolding, set-up,
// exterior trim) is the floor: a small house never comes out cheaper.
export const HOUSE_PAINT_BASE = 46000;
export const HOUSE_PAINT_PER_M2 = 80;

// Painting inside only, flats: ~R15 000 for a small 2-bed, taken as 60 m²,
// so R250/m², with a floor of R8 000 for very small units (bachelor flats).
export const FLAT_PAINT_PER_M2 = 250;
export const FLAT_PAINT_MIN = 8000;

export const FLOORING_PER_M2 = { house: 500, apartment: 300 };

function size(deal) {
  return Math.max(0, toNum(deal && deal.sizeM2));
}

function isApartment(deal) {
  return deal && deal.propertyType === "apartment";
}

// The one estimate table. `types` lists the property types the item applies to;
// `bySize` items need the size and count 0 until it is entered.
export const REPAIR_ITEMS = [
  { key: "kitchen", label: "Kitchen", types: ALL, estimate: () => 250000 },
  { key: "mainBathroom", label: "Main bathroom", types: ALL, estimate: () => 125000 },
  { key: "ensuite", label: "En-suite (shower)", types: ALL, estimate: () => 75000 },
  {
    key: "painting", label: "Painting, inside and out", types: HOUSES, bySize: true,
    estimate: (deal) => HOUSE_PAINT_BASE + HOUSE_PAINT_PER_M2 * size(deal),
  },
  {
    key: "paintingFlat", label: "Painting, inside only", types: APARTMENTS, bySize: true,
    estimate: (deal) => Math.max(FLAT_PAINT_MIN, FLAT_PAINT_PER_M2 * size(deal)),
  },
  {
    key: "flooring", label: "Flooring", types: ALL, bySize: true,
    estimate: (deal) => (isApartment(deal) ? FLOORING_PER_M2.apartment : FLOORING_PER_M2.house) * size(deal),
  },
];

export const EXCLUDED_NOTE = "Roof and garden are not included. Real quotes come in the inspection period.";

const BY_KEY = Object.fromEntries(REPAIR_ITEMS.map((i) => [i.key, i]));

function propertyType(deal) {
  return (deal && deal.propertyType) || "freestanding";
}

// The items that apply to this deal's property type, in display order.
export function repairItemsFor(deal) {
  const t = propertyType(deal);
  return REPAIR_ITEMS.filter((i) => i.types.includes(t));
}

// True when the item is priced by size and the size hasn't been entered.
export function needsSize(itemKey, deal) {
  const item = BY_KEY[itemKey];
  return !!item && !!item.bySize && size(deal) <= 0;
}

// Estimate for one item, whether ticked or not. 0 when the item doesn't apply
// to the property type, or it is priced by size and the size is 0.
export function repairEstimate(itemKey, deal) {
  const item = BY_KEY[itemKey];
  if (!item || !item.types.includes(propertyType(deal))) return 0;
  if (needsSize(itemKey, deal)) return 0;
  return Math.round(item.estimate(deal));
}

export function isTicked(itemKey, deal) {
  const r = deal && deal.repairs;
  return !!(r && typeof r === "object" && r[itemKey]);
}

// Sum of the ticked items that apply to the property type. Used to reduce the
// maximum offers.
export function repairsTotal(deal) {
  return repairItemsFor(deal)
    .filter((i) => isTicked(i.key, deal))
    .reduce((sum, i) => sum + repairEstimate(i.key, deal), 0);
}
