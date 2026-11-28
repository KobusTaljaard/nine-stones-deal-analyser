import { toNum } from "../num.js";

// Property section of the deal: the physical facts and the valuation.
export const PROPERTY_TYPES = [
  { value: "freestanding", label: "Freestanding / freehold" },
  { value: "townhouse", label: "Townhouse" },
  { value: "apartment", label: "Apartment" },
];

export const defaults = {
  propertyType: "freestanding",
  sizeM2: 0,
  doors: 1,
  address: "",
  marketValue: 0,
  arv: 0,
  rentLow: 0,
  rentHigh: 0,
};

export function rentMidpoint(deal) {
  return (toNum(deal.rentLow) + toNum(deal.rentHigh)) / 2;
}
