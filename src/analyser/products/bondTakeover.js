import { toNum, rand } from "../num.js";
import { rentMidpoint } from "../model/property.js";
import { repairsTotal } from "../model/repairs.js";
import { agreedPrice } from "../model/products.js";
import { roundDown5k } from "../costs/rounding.js";
import { neverBuyRule } from "./hardNo.js";
import { arrearsOf, depositRand } from "../model/money.js";

// Bond takeover maths (SPEC §5, §7; DECISIONS round 1 "Bond takeover", round 2
// bond takeover bullets and "Transfer costs on bond takeover and partnership",
// round 3 recordal fee, round 4 repairs / seller's equity / rounding).
// Pure: deal in, structured result out, in the shape every product tab shares
// (see onSale.js):
//   { verdict: "yes" | "no" | "incomplete", headline, rules, missing, headroom, ... }
//
// The tenant-buyer exit (option fee, tenant-buyer rent, monthly cash flow)
// lives in tenantBuyer.js.

export const MAX_MV_PCT = 0.90;
export const INSTALMENT_AMBER_PCT = 0.20;
export const RECORDAL_FEE = 15_000;
export const PRICE_CAP = 2_000_000;

// The purchase price band (SPEC §5). Each zone runs from `from` (inclusive) to
// the next zone's `from` (exclusive), except "over", which starts just above
// R2m: the red zone includes R2m itself. `tone` is what the UI paints:
//   yellow, lime (yellow shading into green), green, red. Colours mean the same
//   on every tab: green fine, yellow a warning, red a No (Kobus, 2026-11-28).
// `warn` zones give a Yes with a warning line; "over" is a hard No.
export const PRICE_BAND = [
  { id: "below", from: 0, tone: "yellow", label: "Below the R500k–R2m target band", warn: true },
  { id: "low", from: 500_000, tone: "yellow", label: "Low end of the band" },
  { id: "rising", from: 600_000, tone: "lime", label: "Approaching the ideal ~R750k" },
  { id: "ideal", from: 750_000, tone: "green", label: "Ideal range" },
  { id: "high", from: 1_500_000, tone: "yellow", label: "High end of the band", warn: true },
  { id: "top", from: 1_800_000, tone: "yellow", label: "Top of the band (R1.8m–R2m)", warn: true },
  { id: "over", from: PRICE_CAP, tone: "red", label: "Above R2m – hard No", no: true },
];

// The band bar's scale: where the left and right ends of the bar sit.
export const BAND_SCALE = { min: 300_000, max: 2_300_000 };

export function bandZone(price) {
  const p = toNum(price);
  if (p > PRICE_CAP) return PRICE_BAND[PRICE_BAND.length - 1];
  let zone = PRICE_BAND[0];
  for (const z of PRICE_BAND) if (z.id !== "over" && p >= z.from) zone = z;
  return zone;
}

// Price, zone, and the marker position on the bar (0–100, clamped), plus the
// segments to draw (each with its left/width in % of the bar).
export function priceBand(price) {
  const p = toNum(price);
  const { min, max } = BAND_SCALE;
  const at = (v) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  const edges = PRICE_BAND.map((z) => Math.max(min, z.from));
  const segments = PRICE_BAND.map((z, i) => {
    const left = at(edges[i]);
    const right = i + 1 < edges.length ? at(edges[i + 1]) : 100;
    return { id: z.id, tone: z.tone, label: z.label, left, width: right - left };
  });
  return { price: p, zone: bandZone(p), markerPct: at(p), segments };
}

// The price the seller wants: the agreed bond takeover price when one is
// entered, otherwise the asking price.
export function sellerPrice(deal) {
  const agreed = agreedPrice(deal, "bondTakeover");
  if (agreed > 0) return { price: agreed, source: "agreed", label: "agreed price" };
  return { price: toNum(deal?.askingPrice), source: "asking", label: "asking price" };
}

// Maximum offer = 90% of market value − ticked repairs, rounded down to R5 000.
export function maximumOffer(deal) {
  return roundDown5k(MAX_MV_PCT * toNum(deal?.marketValue) - repairsTotal(deal));
}

// Bond instalment against the rent midpoint. Green at or below the midpoint,
// yellow (tone "amber", the shared warning colour) up to 20% above it, red beyond. Price plays no part: a lower price
// doesn't change the instalment being taken over. null until both are entered.
export function instalmentCheck(deal) {
  const instalment = toNum(deal?.bondInstalment);
  const midpoint = rentMidpoint(deal || {});
  if (instalment <= 0 || midpoint <= 0) return null;
  const over = instalment - midpoint;
  const tone = over <= 0 ? "green" : over <= INSTALMENT_AMBER_PCT * midpoint ? "amber" : "red";
  return { instalment, midpoint, over, pct: (over / midpoint) * 100, tone };
}

// Cash you need = the agreed deposit + the recordal fee (Kobus, 2026-11-28,
// replacing "seller's equity at signing"). A bond can't really be taken over:
// Kobus buys on an instalment sale and keeps paying the bond. The deposit is
// an agreed amount, aimed at R0, that may go to arrears (or enough of them to
// get out of the red), moving costs or other debt; it's the Input tab deposit.
// The balance, price − deposit, is paid by instalments.
//
// Separately, the price is checked against what is owed on the property: bond
// balance + bond arrears + rates arrears + levies arrears, each kept on its own
// line. A price below that is the seller's shortfall: a yellow warning, not a
// No. None of this changes the maximum offer or the Yes/No.
//
// `sellerEquity` (price − everything owed, at least 0) is still returned for
// callers that read it; it is no longer cash paid at signing.
export function cashYouNeed(deal, price) {
  const p = toNum(price);
  const bondBalance = Math.max(0, toNum(deal?.bondBalance));
  const a = arrearsOf(deal);
  const owed = bondBalance + a.total;
  const equity = p - owed;
  const deposit = Math.max(0, depositRand(deal || {}));
  return {
    price: p,
    deposit,
    recordalFee: RECORDAL_FEE,
    total: deposit + RECORDAL_FEE,
    balance: p - deposit,
    bondBalance,
    bondArrears: a.bond,
    ratesArrears: a.rates,
    leviesArrears: a.levies,
    arrears: a.total,
    owed,
    equity,
    sellerEquity: Math.max(0, equity),
    shortfall: Math.max(0, -equity),
  };
}

function pctOf(part, whole) {
  return whole > 0 ? (part / whole) * 100 : 0;
}

const pct1 = (p) => `${Math.round(Math.abs(p) * 10) / 10}%`;

function joinAnd(items) {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

function instalmentRule(c) {
  const where = c.over <= 0
    ? `${pct1(c.pct)} ${c.over === 0 ? "at" : "below"} the rent midpoint`
    : `${pct1(c.pct)} above the rent midpoint`;
  const body = `Instalment ${rand(c.instalment)} vs rent midpoint ${rand(c.midpoint)}: ${where}`;
  return {
    id: "instalment",
    label: "Instalment vs rent",
    ok: c.tone !== "red",
    warn: c.tone === "amber",
    tone: c.tone,
    reason: c.tone === "red"
      ? `${body} (red beyond 20%). A lower price doesn't fix this.`
      : c.tone === "amber"
        ? `${body} (yellow up to 20%): an ordinary tenant wouldn't cover it if the tenant-buyer leaves`
        : body,
    value: c.pct,
  };
}

export function analyseBondTakeover(deal) {
  const d = deal || {};
  const mv = toNum(d.marketValue);
  const repairs = repairsTotal(d);
  const seller = sellerPrice(d);
  const instalment = toNum(d.bondInstalment);
  const midpoint = rentMidpoint(d);

  const missing = [];
  if (mv <= 0) missing.push("market value");
  if (seller.price <= 0) missing.push("the asking price");
  if (instalment <= 0) missing.push("the bond instalment");
  if (midpoint <= 0) missing.push("the rent range");

  const max = mv > 0 ? maximumOffer(d) : null;
  const mvCap = mv > 0 ? MAX_MV_PCT * mv : null;
  const offer = max === null
    ? null
    : seller.price > 0 ? Math.min(seller.price, max) : max;

  const instalmentC = instalmentCheck(d);
  const band = offer > 0 ? priceBand(offer) : null;
  const priceVsMv = mv > 0 && seller.price > 0
    ? { price: seller.price, marketValue: mv, cap: mvCap, pct: pctOf(seller.price, mv), ok: seller.price <= mvCap }
    : null;
  const cash = offer > 0 ? cashYouNeed(d, offer) : null;

  // Rules, in the order they show.
  const rules = [];
  const hardNo = neverBuyRule(d);
  const neverBuy = !hardNo.ok;
  rules.push(hardNo);

  const assessable = missing.length === 0;
  if (assessable) {
    rules.push(instalmentRule(instalmentC));

    rules.push({
      id: "priceVsMarket",
      label: "Price vs market value",
      ok: priceVsMv.ok,
      reason: priceVsMv.ok
        ? `The ${seller.label} is ${pct1(priceVsMv.pct)} of market value (90% at most)`
        : `The ${seller.label} of ${rand(seller.price)} is ${pct1(priceVsMv.pct)} of market value: above the 90% cap of ${rand(mvCap)}`,
      value: priceVsMv.pct,
    });

    // Repairs and the R5 000 rounding can pull the maximum below 90% of
    // market value. Only shown when the 90% rule itself passes, so one
    // over-priced deal doesn't show two red lines for the same thing.
    if (priceVsMv.ok) {
      const over = seller.price - max;
      rules.push({
        id: "withinMaximum",
        label: "Seller's price within maximum offer",
        ok: over <= 0,
        reason: over <= 0
          ? `The ${seller.label} of ${rand(seller.price)} is at or below the maximum offer of ${rand(max)}`
          : max <= 0
            ? "There is no room for an offer: repairs take up 90% of market value"
            : `The ${seller.label} is ${rand(over)} above the maximum offer of ${rand(max)} (90% of market value − repairs)`,
        value: over,
      });
    }

    const z = band.zone;
    rules.push({
      id: "priceBand",
      label: "Price band",
      ok: !z.no,
      warn: !!z.warn,
      tone: z.tone,
      reason: z.no
        ? `Your price of ${rand(offer)} is above R2m`
        : `Your price of ${rand(offer)}: ${z.label.charAt(0).toLowerCase()}${z.label.slice(1)}`,
      value: offer,
    });
  }

  const broken = rules.filter((r) => !r.ok);
  let verdict;
  let headline;
  let headroom = null;
  if (neverBuy) {
    verdict = "no";
    headline = `No – ${hardNo.reason}`;
  } else if (!assessable) {
    verdict = "incomplete";
    headline = `Can't assess yet – enter ${joinAnd(missing)}`;
  } else if (broken.length) {
    verdict = "no";
    headline = noHeadline(broken[0], { seller, offer, instalmentC, priceVsMv, max });
  } else {
    verdict = "yes";
    const amount = max - seller.price;
    headroom = {
      askLabel: seller.source === "agreed" ? "Agreed price" : "Seller asks",
      ask: seller.price,
      maxLabel: "Maximum offer",
      max,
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
    marketValue: mv,
    repairs,
    seller,
    mvCap,
    maximumOffer: max,
    offer,
    instalment: instalmentC,
    priceVsMarket: priceVsMv,
    band,
    cash,
  };
}

function noHeadline(rule, { seller, offer, instalmentC, priceVsMv, max }) {
  switch (rule.id) {
    case "instalment":
      return `No – instalment ${pct1(instalmentC.pct)} above rent`;
    case "priceVsMarket":
      return `No – ${seller.label} is ${pct1(priceVsMv.pct)} of market value`;
    case "withinMaximum":
      return max <= 0 ? "No – no room for an offer" : `No – ${seller.label} ${rand(seller.price - max)} above the maximum`;
    case "priceBand":
      return `No – price ${rand(offer)} is above R2m`;
    default:
      return `No – ${rule.reason}`;
  }
}
