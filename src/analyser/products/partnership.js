import { toNum, rand } from "../num.js";
import { rentMidpoint } from "../model/property.js";
import { depositPct, depositRand, defaults as moneyDefaults } from "../model/money.js";
import { repairsTotal } from "../model/repairs.js";
import { agreedPrice } from "../model/products.js";
import { roundDown5k } from "../costs/rounding.js";
import { neverBuyRule } from "./hardNo.js";

// Property partnership maths (SPEC §6, §7; DECISIONS round 1 "Property
// partnership", round 2 "Partnership terms", "Partnership cash flow", "Doors",
// recordal fee, round 3 "Partnership net cash flow", "Below R500 a door is a
// hard No", round 4 "Repairs", "Rounding"). DECISIONS wins over SPEC: the
// 7.5-year settlement rule for a 0% deposit is dropped.
//
// Pure: deal in, the shared result shape out (see products/onSale.js):
//   { verdict: "yes" | "no" | "incomplete", headline, rules, missing, headroom, ... }

export const ZERO_DEPOSIT_MAX_PCT = 1.2;      // 120% of market value
export const INTEREST_RATE = 0.07;            // 7% a year
export const TERM_YEARS = 30;
export const MAINTENANCE_PCT = 0.05;          // of rent
export const VACANCY_PCT = 0.05;              // of rent
export const MIN_CASH_FLOW_PER_DOOR = 500;    // a month
export const RECORDAL_FEE = 15000;
export const ZERO_DEPOSIT_MIN_TERM_YEARS = 20;

// Standard monthly amortisation: P × r ÷ (1 − (1 + r)^−n), r monthly, n months.
// A zero or negative principal gives 0.
export function monthlyInstalment(principal, annualRate = INTEREST_RATE, years = TERM_YEARS) {
  const p = toNum(principal);
  if (p <= 0) return 0;
  const n = years * 12;
  const r = annualRate / 12;
  if (r === 0) return p / n;
  return (p * r) / (1 - Math.pow(1 + r, -n));
}

// Doors: a separate property each; default 1, never below 1.
export function doorsOf(deal) {
  const n = Math.round(toNum(deal?.doors));
  return n >= 1 ? n : 1;
}

// Insurance: a blank field falls back to the R500 default; an entered 0 stays 0.
function insuranceOf(deal) {
  const v = deal?.insurance;
  if (v === undefined || v === null || v === "") return moneyDefaults.insurance;
  return toNum(v);
}

// The terms set by the deposit: which maximum-price rule applies and the
// earliest settlement. Deposit % is of market value (a rand deposit converted).
export function partnershipTerms(deal) {
  const pct = depositPct(deal || {});
  if (pct > 0) {
    return {
      depositPct: pct,
      zeroDeposit: false,
      maxPct: Math.max(0, 1 - pct / 100),
      rule: `(100% − ${formatPct(pct)} deposit) × market value`,
      settlementYears: pct < 10 ? 15 : 10,
      minTermYears: null,
      settlement: pct < 10
        ? "Earliest settlement after 15 years (deposit under 10%)"
        : "Earliest settlement after 10 years (deposit 10% or more)",
    };
  }
  return {
    depositPct: 0,
    zeroDeposit: true,
    maxPct: ZERO_DEPOSIT_MAX_PCT,
    rule: "120% of market value (zero deposit, no early settlement, minimum term 20 years)",
    settlementYears: null,
    minTermYears: ZERO_DEPOSIT_MIN_TERM_YEARS,
    settlement: "No early settlement; minimum term 20 years (zero deposit)",
  };
}

// Maximum price: the deposit rule × market value, less repairs, rounded down to R5 000.
export function partnershipMaximum(deal) {
  const d = deal || {};
  const mv = toNum(d.marketValue);
  const terms = partnershipTerms(d);
  const repairs = repairsTotal(d);
  const beforeRepairs = terms.maxPct * mv;
  return {
    terms,
    repairs,
    beforeRepairs,
    maximum: mv > 0 ? roundDown5k(beforeRepairs - repairs) : null,
  };
}

// The price the seller wants: the agreed partnership price, else the asking price.
export function sellerPrice(deal) {
  const agreed = agreedPrice(deal, "partnership");
  if (agreed > 0) return { price: agreed, source: "agreed", label: "agreed price" };
  return { price: toNum(deal?.askingPrice), source: "asking", label: "asking price" };
}

// Net cash flow a month at the given price. Each line is signed (costs negative).
export function partnershipCashFlow(deal, price) {
  const d = deal || {};
  const rent = rentMidpoint(d);
  const deposit = depositRand(d);
  const principal = Math.max(0, toNum(price) - deposit);
  const instalment = monthlyInstalment(principal);
  const lines = [
    { id: "rent", label: "Rent", note: "Midpoint of the rent range", amount: rent },
    { id: "instalment", label: "Instalment", note: `7% over 30 years on ${rand(principal)} (price − deposit)`, amount: -instalment },
    { id: "rates", label: "Rates", note: "Monthly", amount: -toNum(d.rates) },
    { id: "levies", label: "Levies", note: "Including special levies", amount: -toNum(d.levies) },
    { id: "insurance", label: "Insurance", note: "Monthly", amount: -insuranceOf(d) },
    { id: "otherLoans", label: "Other loans", note: "Monthly", amount: -toNum(d.otherLoans) },
    { id: "maintenance", label: "Maintenance", note: "5% of rent", amount: -MAINTENANCE_PCT * rent },
    { id: "vacancy", label: "Vacancy", note: "5% of rent", amount: -VACANCY_PCT * rent },
  ];
  // Rounded to the cent so a deal sitting exactly on the line isn't failed by
  // floating-point dust.
  const net = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  const doors = doorsOf(d);
  const required = MIN_CASH_FLOW_PER_DOOR * doors;
  return {
    principal,
    instalment,
    lines,
    net,
    doors,
    required,
    shortfall: Math.max(0, required - net),
  };
}

function formatPct(p) {
  return `${Math.round(p * 100) / 100}%`;
}

function pctOf(part, whole) {
  return whole > 0 ? (part / whole) * 100 : 0;
}

function joinAnd(items) {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

export function analysePartnership(deal) {
  const d = deal || {};
  const mv = toNum(d.marketValue);
  const rent = rentMidpoint(d);
  const seller = sellerPrice(d);
  const { terms, repairs, beforeRepairs, maximum } = partnershipMaximum(d);
  const deposit = depositRand(d);

  const missing = [];
  if (mv <= 0) missing.push("market value");
  if (seller.price <= 0) missing.push("the asking price");
  if (rent <= 0) missing.push("the rent range");

  const offer = maximum === null
    ? null
    : seller.price > 0 ? Math.min(seller.price, maximum) : maximum;
  const cashFlow = offer !== null ? partnershipCashFlow(d, offer) : null;

  const rules = [];
  const hardNo = neverBuyRule(d);
  const neverBuy = !hardNo.ok;
  rules.push(hardNo);

  const assessable = missing.length === 0;
  let over = null;
  if (assessable) {
    over = seller.price - maximum;
    rules.push({
      id: "withinMaximum",
      label: "Seller's price within maximum price",
      ok: over <= 0,
      reason: over <= 0
        ? `The ${seller.label} of ${rand(seller.price)} is at or below the maximum price of ${rand(maximum)}`
        : maximum <= 0
          ? "There is no room for an offer: the deposit and repairs leave nothing"
          : `The ${seller.label} is ${rand(over)} above the maximum price of ${rand(maximum)}`,
      value: over,
    });
    rules.push({
      id: "cashFlow",
      label: `Net cash flow at least R500 a door (${cashFlow.doors} door${cashFlow.doors === 1 ? "" : "s"})`,
      ok: cashFlow.shortfall <= 0,
      reason: cashFlow.shortfall <= 0
        ? `Net ${rand(cashFlow.net)} a month against ${rand(cashFlow.required)} needed`
        : `Net ${rand(cashFlow.net)} a month is ${rand(cashFlow.shortfall)} short of ${rand(cashFlow.required)}`,
      value: cashFlow.net - cashFlow.required,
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
    if (over > 0) {
      headline = maximum <= 0
        ? "No – no room for an offer"
        : `No – ${seller.label} ${rand(over)} above the maximum`;
    } else {
      headline = `No – ${rand(cashFlow.shortfall)} a month short of R500 a door`;
    }
  } else {
    verdict = "yes";
    const amount = maximum - seller.price;
    headroom = {
      askLabel: seller.source === "agreed" ? "Agreed price" : "Seller asks",
      ask: seller.price,
      maxLabel: "Maximum price",
      max: maximum,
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
    seller,
    terms,
    repairs,
    beforeRepairs,
    maximum,
    offer,
    deposit,
    cashFlow,
    instalment: cashFlow ? cashFlow.instalment : null,
    cashYouNeed: { deposit, recordalFee: RECORDAL_FEE, total: deposit + RECORDAL_FEE },
  };
}
