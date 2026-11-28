import { toNum } from "../num.js";
import { rentMidpoint } from "../model/property.js";

// Bond takeover exit: selling to a tenant-buyer (SPEC §5; DECISIONS "Lease to
// Buy SA terms" for the option-fee table only, round 1 "Bond takeover",
// round 2 exit cash flow, round 3 "Tenant-buyer rent" and "Bond takeover cash
// flow"). Pure: deal in, structured result out. Read-only figures.
//
// - Tenant-buyer price = market value. No markup: the Lease to Buy SA site's
//   "+20% on market value" and "+20% on top rent" are wrong (round 1).
// - Option fee = % of the tenant-buyer price by term, non-refundable, and it
//   comes off the price when the tenant-buyer buys.
// - Tenant-buyer rent, year 1 = (rent midpoint + rent top) ÷ 2, rising 7% a
//   year: year n = year 1 × 1.07^(n − 1).
// - Kobus's monthly cash flow, each of years 1–5 = tenant-buyer rent − bond
//   instalment − 5% maintenance − 5% vacancy. The tenant-buyer pays rates,
//   levies and insurance, so they are not in it. Maintenance and vacancy are
//   5% of that year's tenant-buyer rent (the rent Kobus actually receives),
//   not of the market rent midpoint.
// - The bond instalment is taken over as is and held flat across the years.
//
// Amounts are left unrounded; the tab rounds for display.

// The one source for the option fee, as a fraction of the tenant-buyer price.
export const OPTION_FEE_BY_TERM = Object.freeze({ 1: 0.025, 2: 0.03, 3: 0.05, 4: 0.075, 5: 0.10 });
export const TERMS = [1, 2, 3, 4, 5];
export const RENT_GROWTH = 0.07;
export const MAINTENANCE_PCT = 0.05;
export const VACANCY_PCT = 0.05;

// Tenant-buyer price: market value, nothing more. null when not entered.
export function tenantBuyerPrice(deal) {
  const mv = toNum(deal?.marketValue);
  return mv > 0 ? mv : null;
}

// Option fee in rand for each term 1–5 at the tenant-buyer price, with the
// balance the tenant-buyer still pays on purchase. null without a price.
export function optionFees(deal) {
  const price = tenantBuyerPrice(deal);
  if (price === null) return null;
  return TERMS.map((term) => {
    const pct = OPTION_FEE_BY_TERM[term];
    const fee = pct * price;
    return { term, pct, fee, balance: price - fee };
  });
}

// Year-1 tenant-buyer rent: halfway between the rent midpoint and the top of
// the rent range. null until both ends of the range are entered.
export function tenantBuyerRentYear1(deal) {
  const low = toNum(deal?.rentLow);
  const high = toNum(deal?.rentHigh);
  if (low <= 0 || high <= 0) return null;
  return (rentMidpoint(deal) + high) / 2;
}

// Tenant-buyer rent in year n (1-based), rising 7% a year.
export function tenantBuyerRent(deal, year) {
  const y1 = tenantBuyerRentYear1(deal);
  if (y1 === null) return null;
  return y1 * Math.pow(1 + RENT_GROWTH, year - 1);
}

// Kobus's monthly cash flow for years 1–5. null until the rent range and the
// bond instalment are entered.
export function cashFlowByYear(deal) {
  const instalment = toNum(deal?.bondInstalment);
  if (instalment <= 0 || tenantBuyerRentYear1(deal) === null) return null;
  return TERMS.map((year) => {
    const rent = tenantBuyerRent(deal, year);
    const maintenance = MAINTENANCE_PCT * rent;
    const vacancy = VACANCY_PCT * rent;
    const cashFlow = rent - instalment - maintenance - vacancy;
    return { year, rent, instalment, maintenance, vacancy, cashFlow, negative: cashFlow < 0 };
  });
}

// Everything the exit section shows, plus what is still missing.
export function analyseTenantBuyer(deal) {
  const d = deal || {};
  const missing = [];
  if (tenantBuyerPrice(d) === null) missing.push("market value");
  if (tenantBuyerRentYear1(d) === null) missing.push("rent range");
  if (toNum(d.bondInstalment) <= 0) missing.push("bond instalment");
  return {
    price: tenantBuyerPrice(d),
    optionFees: optionFees(d),
    rentYear1: tenantBuyerRentYear1(d),
    years: cashFlowByYear(d),
    missing,
  };
}
