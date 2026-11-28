import { toNum, rand } from "../num.js";
import { rentMidpoint } from "../model/property.js";
import { scoreOf, isNeverBuy, SCALES } from "../model/scores.js";
import { repairsTotal } from "../model/repairs.js";
import { agreedPrice } from "../model/products.js";
import { regionFromAddress, REGION_YIELD } from "../region.js";
import { acquisitionCosts, maxPriceWithinBudget } from "../costs/acquisition.js";
import { roundDown5k } from "../costs/rounding.js";

// On-sale maths (SPEC §4, §7; DECISIONS round 1 "On-sale", round 2 "Repairs on
// on-sale exits", round 4 "Rounding"). Pure: deal in, structured result out.
//
// The result shape is shared by every product tab, so the Verdict frame can
// render any of them:
//   { verdict: "yes" | "no" | "incomplete", headline, rules, missing, headroom, ... }

export const FEE_THRESHOLD = 1_000_000;
export const FEE_FLAT = 100_000;
export const FEE_PCT = 0.10;
export const BASE_ARV_PCT = 0.70;
export const RETAIL_PCT = 0.90;
export const FLIPPER_PCT = 0.70;
export const FLIPPER_PCT_AREA5 = 0.80;

// R100 000 when market (as-is) value is below R1m, otherwise 10% of market
// value. Never ARV, never the purchase price. At exactly R1m both give R100 000.
export function onSaleFee(deal) {
  const mv = toNum(deal?.marketValue);
  return mv < FEE_THRESHOLD ? FEE_FLAT : FEE_PCT * mv;
}

// The price the seller wants: the agreed on-sale price when one is entered,
// otherwise the asking price.
export function sellerPrice(deal) {
  const agreed = agreedPrice(deal, "onSale");
  if (agreed > 0) return { price: agreed, source: "agreed", label: "agreed price" };
  return { price: toNum(deal?.askingPrice), source: "asking", label: "asking price" };
}

export function landlordYield(deal) {
  const r = regionFromAddress(deal?.address);
  return { ...r, yield: REGION_YIELD[r.region] };
}

// The three exits, each with its own price. A price is null when the inputs it
// needs aren't entered; an unavailable exit never counts as the best one.
export function onSaleExits(deal) {
  const mv = toNum(deal?.marketValue);
  const arv = toNum(deal?.arv);
  const repairs = repairsTotal(deal);
  const rent = rentMidpoint(deal);
  const region = landlordYield(deal);
  const area5 = scoreOf(deal, "areaScore") === 5;
  const flipPct = area5 ? FLIPPER_PCT_AREA5 : FLIPPER_PCT;
  return [
    {
      id: "retail",
      label: "Exit A – Retail buyer",
      price: mv > 0 ? RETAIL_PCT * mv : null,
      note: "90% of as-is value, no repairs deducted",
      needs: mv > 0 ? null : "market value",
    },
    {
      id: "landlord",
      label: "Exit B – Landlord-investor",
      price: rent > 0 ? (rent * 12) / region.yield - repairs : null,
      note: `Midpoint rent × 12 ÷ ${Math.round(region.yield * 100)}% yield (${region.label}) − repairs`,
      needs: rent > 0 ? null : "the rent range",
      region,
    },
    {
      id: "flipper",
      label: "Exit C – Fix-and-flipper",
      price: arv > 0 ? flipPct * arv - repairs : null,
      note: `${Math.round(flipPct * 100)}% of ARV − repairs${area5 ? " (area 5)" : ""}`,
      needs: arv > 0 ? null : "ARV",
    },
  ];
}

// Kobus's costs depend on his price, so each budget is solved for the highest
// price p with p + costs(p) ≤ budget. The maximum offer is the lower of the
// two, rounded down to R5 000. A null budget (inputs missing) gives nulls.
//
// Note: with an ARV entered, the flipper exit less the fee is never below the
// base budget (both are 70% ARV − repairs − fee, or 80% on area 5), so the
// base normally binds. The exit cap is kept because DECISIONS asks for it.
export function maximumOfferFrom(baseBudget, exitBudget, costFn = acquisitionCosts) {
  const maxFromBase = baseBudget === null ? null : maxPriceWithinBudget(baseBudget, costFn);
  const maxFromExit = exitBudget === null ? null : maxPriceWithinBudget(exitBudget, costFn);
  if (maxFromBase === null || maxFromExit === null) {
    return { maxFromBase, maxFromExit, binding: null, maximumOffer: null };
  }
  return {
    maxFromBase,
    maxFromExit,
    binding: maxFromBase <= maxFromExit ? "base" : "exit",
    maximumOffer: roundDown5k(Math.min(maxFromBase, maxFromExit)),
  };
}

function pctOf(part, whole) {
  return whole > 0 ? (part / whole) * 100 : 0;
}

function joinAnd(items) {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

function neverBuyReason(deal) {
  const bits = [];
  if (scoreOf(deal, "areaScore") === 1) bits.push("area 1: " + SCALES.areaScore.levels[1].text.toLowerCase());
  if (scoreOf(deal, "occupancyScore") === 1) bits.push("occupancy 1: " + SCALES.occupancyScore.levels[1].text.toLowerCase());
  return bits.join("; ");
}

export function analyseOnSale(deal) {
  const d = deal || {};
  const mv = toNum(d.marketValue);
  const arv = toNum(d.arv);
  const repairs = repairsTotal(d);
  const fee = onSaleFee(d);
  const seller = sellerPrice(d);
  // Deeds Office band is set by the greater of the price and the fair value;
  // market value is the fair value.
  const costFn = (p) => acquisitionCosts(p, { fairValue: mv });

  const missing = [];
  if (arv <= 0) missing.push("ARV");
  if (mv <= 0) missing.push("market value");
  if (seller.price <= 0) missing.push("the asking price");

  const exits = onSaleExits(d);
  const available = exits.filter((e) => e.price !== null);
  const bestExit = available.length
    ? available.reduce((best, e) => (e.price > best.price ? e : best))
    : null;

  const baseBudget = arv > 0 ? BASE_ARV_PCT * arv - fee - repairs : null;
  const exitBudget = bestExit ? bestExit.price - fee : null;
  const { maxFromBase, maxFromExit, binding, maximumOffer } = maximumOfferFrom(baseBudget, exitBudget, costFn);

  const offer = maximumOffer === null
    ? null
    : seller.price > 0 ? Math.min(seller.price, maximumOffer) : maximumOffer;
  const costsAtOffer = offer > 0 ? costFn(offer) : null;

  // Rules, in the order they show.
  const rules = [];
  const neverBuy = isNeverBuy(d);
  rules.push({
    id: "neverBuy",
    label: "Area and occupancy",
    ok: !neverBuy,
    reason: neverBuy ? neverBuyReason(d) : "Neither area nor occupancy is 1",
    value: null,
  });

  const assessable = missing.length === 0;
  if (assessable) {
    const over = seller.price - maximumOffer;
    rules.push({
      id: "withinMaximum",
      label: "Seller's price within maximum offer",
      ok: over <= 0,
      reason: over <= 0
        ? `The ${seller.label} of ${rand(seller.price)} is at or below the maximum offer of ${rand(maximumOffer)}`
        : maximumOffer <= 0
          ? "There is no room for an offer: the exits and costs leave nothing"
          : `The ${seller.label} is ${rand(over)} above the maximum offer of ${rand(maximumOffer)}`,
      value: over,
    });
  }

  const broken = rules.filter((r) => !r.ok);
  let verdict;
  let headline;
  let headroom = null;
  if (neverBuy) {
    verdict = "no";
    headline = `No – ${neverBuyReason(d)}`;
  } else if (!assessable) {
    verdict = "incomplete";
    headline = `Can't assess yet – enter ${joinAnd(missing)}`;
  } else if (broken.length) {
    verdict = "no";
    const over = seller.price - maximumOffer;
    headline = maximumOffer <= 0
      ? "No – no room for an offer"
      : `No – ${seller.label} ${rand(over)} above the maximum`;
  } else {
    verdict = "yes";
    const amount = maximumOffer - seller.price;
    headroom = {
      askLabel: seller.source === "agreed" ? "Agreed price" : "Seller asks",
      ask: seller.price,
      maxLabel: "Maximum offer",
      max: maximumOffer,
      amount,
      pct: pctOf(amount, seller.price),
    };
    headline = `Yes – ${rand(amount)} headroom`;
  }

  return {
    verdict,
    headline,
    rules,
    missing,
    headroom,
    fee,
    repairs,
    marketValue: mv,
    arv,
    seller,
    base: { budget: baseBudget, price: maxFromBase },
    exits,
    bestExit,
    exitBudget,
    maxFromBase,
    maxFromExit,
    binding,
    maximumOffer,
    offer,
    costsAtOffer,
  };
}
