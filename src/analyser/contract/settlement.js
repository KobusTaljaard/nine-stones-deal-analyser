// Instalment-sale maths for Addendum B (and A): the amortised instalment, the
// bond takeover rate / term guidance, and the agreed early settlement (DECISIONS
// "Corrections": bond takeover rate and term, settlement on the contract). Pure.
import { toNum } from "../num.js";
import { partnershipTerms } from "../products/partnership.js";

const blank = (v) => String(v ?? "").trim() === "";

// Standard amortisation: P × r ÷ (1 − (1 + r)^−n), r = annual % ÷ 12 ÷ 100, n months.
// null when it can't be worked out (no term); 0 for a zero principal.
export function amortisedInstalment(principal, annualPct, months) {
  const p = toNum(principal);
  const n = Math.round(toNum(months));
  if (!(n > 0)) return null;
  if (p <= 0) return 0;
  const r = toNum(annualPct) / 1200;
  if (r === 0) return p / n;
  return (p * r) / (1 - Math.pow(1 + r, -n));
}

// Balance still owed after `paid` whole instalments: P(1+r)^k − A((1+r)^k − 1)/r.
// Paying the full term (or more) leaves 0. No part-month interest is added.
export function balanceAfter(principal, annualPct, months, paid) {
  const p = toNum(principal);
  const n = Math.round(toNum(months));
  const k = Math.max(0, Math.round(toNum(paid)));
  if (!(n > 0)) return null;
  if (p <= 0 || k >= n) return 0;
  const a = amortisedInstalment(p, annualPct, n);
  const r = toNum(annualPct) / 1200;
  if (r === 0) return Math.max(0, p - a * k);
  const g = Math.pow(1 + r, k);
  return Math.max(0, p * g - (a * (g - 1)) / r);
}

// ---- Dates (ISO yyyy-mm-dd, as typed on the Contracts tab) ----

export function parseIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? "").trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > daysIn(y, mo)) return null;
  return { y, m: mo, d };
}

function daysIn(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

const pad = (n, w = 2) => String(n).padStart(w, "0");
const iso = ({ y, m, d }) => `${pad(y, 4)}-${pad(m)}-${pad(d)}`;

// Same day `n` months later; the 31st becomes the last day of a shorter month.
export function addMonths(isoDate, n) {
  const p = parseIso(isoDate);
  if (!p) return null;
  const total = p.y * 12 + (p.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return iso({ y, m, d: Math.min(p.d, daysIn(y, m)) });
}

// The first instalment date: first_instal when it is a date, else one month after
// the transfer (registration) date. null when neither is a date.
export function firstInstalmentDate(deal) {
  const d = deal || {};
  if (parseIso(d.first_instal)) return String(d.first_instal).trim();
  return addMonths(d.transfer_date, 1);
}

// Whole instalments due on or before `settleIso`, counting from `firstIso`
// (the first instalment is number 1). An instalment due on the settlement date
// counts as paid.
export function instalmentsPaidBy(firstIso, settleIso) {
  if (!parseIso(firstIso) || !parseIso(settleIso)) return null;
  if (settleIso < firstIso) return 0;
  const f = parseIso(firstIso), s = parseIso(settleIso);
  let k = (s.y - f.y) * 12 + (s.m - f.m); // months between, maybe one too many
  if (addMonths(firstIso, k) > settleIso) k -= 1;
  return k + 1;
}

// ---- Bond takeover rate and term (Kobus: match or sit just above the bank's
// rate; run only 2-3 months past the bank's remaining term, so the seller's bond
// payment is covered first) ----

export const BOND_EXTRA_MONTHS = 3;

export function bondTakeoverRateTerm(deal) {
  const d = deal || {};
  const bankRate = blank(d.bank_interest_rate) ? null : toNum(d.bank_interest_rate);
  const bankMonths = blank(d.bank_remaining_months) ? null : Math.round(toNum(d.bank_remaining_months));
  const rateTyped = !blank(d.bond_interest_rate);
  const monthsTyped = !blank(d.bond_term_months);
  const rate = rateTyped ? toNum(d.bond_interest_rate) : bankRate;
  const months = monthsTyped
    ? Math.round(toNum(d.bond_term_months))
    : bankMonths === null ? null : bankMonths + BOND_EXTRA_MONTHS;
  const bankInstalment = toNum(d.bondInstalment) > 0 ? toNum(d.bondInstalment) : null;
  return { bankRate, bankMonths, rate, months, rateTyped, monthsTyped, bankInstalment };
}

// Yellow warnings for the bond takeover's Addendum B. `instalment` = the contract
// instalment on price − deposit (productTerms).
export function bondTakeoverWarnings(deal, instalment) {
  const t = bondTakeoverRateTerm(deal);
  const out = [];
  if (t.rate !== null && t.bankRate !== null && t.rate < t.bankRate) {
    out.push({ id: "rateBelowBank", level: "warn",
      text: `The contract rate (${t.rate}%) is below the bank's rate (${t.bankRate}%). It should match the bank's or sit just above it.` });
  }
  if (t.months !== null && t.bankMonths !== null) {
    if (t.months < t.bankMonths) {
      out.push({ id: "termShort", level: "warn",
        text: `The contract term (${t.months} months) is shorter than the bank's remaining term (${t.bankMonths} months).` });
    } else if (t.months > t.bankMonths + BOND_EXTRA_MONTHS) {
      out.push({ id: "termLong", level: "warn",
        text: `The contract term (${t.months} months) is more than ${BOND_EXTRA_MONTHS} months longer than the bank's remaining term (${t.bankMonths} months).` });
    }
  }
  if (instalment !== null && instalment !== undefined && t.bankInstalment !== null
    && Math.round(instalment * 100) < Math.round(t.bankInstalment * 100)) {
    out.push({ id: "instalmentBelowBank", level: "warn",
      text: "The contract instalment is below the bank instalment – it doesn't cover the seller's bond payment." });
  }
  return out;
}

// ---- Agreed early settlement (balloon fields on the addenda) ----

// Partnership: the earliest settlement allowed, counted from the transfer
// (registration) date. Deposit under 10% → 15 years; 10% or more → 10 years;
// 0% → no early settlement, minimum term 20 years.
export function earliestPartnershipSettlement(deal) {
  const terms = partnershipTerms(deal || {});
  const years = terms.zeroDeposit ? terms.minTermYears : terms.settlementYears;
  return { years, zeroDeposit: terms.zeroDeposit, date: addMonths(deal?.transfer_date, years * 12), label: terms.settlement };
}

// The settlement (balloon) date and amount for one product's addenda.
// `terms` = productTerms(): balance financed, rate % and months.
//   No agreed date → both blank (the sale runs its full term).
//   amount = the balance still owed on the date, after the whole instalments due
//   on or before it (counted from firstInstalmentDate). null when it can't be worked out.
export function agreedSettlement(deal, terms) {
  const d = deal || {};
  const date = String(d.agreed_settlement_date ?? "").trim();
  if (!date) return { date: "", amount: null, paid: null, first: null };
  const first = firstInstalmentDate(d);
  const paid = instalmentsPaidBy(first, date);
  const ok = paid !== null && terms && terms.balance !== null && terms.interestPct !== null && terms.months;
  return {
    date,
    first,
    paid,
    amount: ok ? balanceAfter(terms.balance, terms.interestPct, terms.months, paid) : null,
  };
}

export function settlementWarnings(deal, productKey, terms) {
  const d = deal || {};
  const date = String(d.agreed_settlement_date ?? "").trim();
  if (!date) return [];
  const out = [];
  if (!parseIso(date)) {
    out.push({ id: "settlementDate", level: "warn", text: "The agreed settlement date isn't a yyyy-mm-dd date – the settlement amount is blank." });
    return out;
  }
  if (!firstInstalmentDate(d)) {
    out.push({ id: "settlementNoStart", level: "warn",
      text: "Enter the transfer date or the first instalment date to work out the settlement amount." });
  } else if (agreedSettlement(d, terms).amount === null) {
    out.push({ id: "settlementNoTerms", level: "warn",
      text: "The settlement amount can't be worked out yet – the rate or term is missing." });
  }
  if (productKey === "partnership") {
    const e = earliestPartnershipSettlement(d);
    if (!e.date) {
      out.push({ id: "settlementUnchecked", level: "warn",
        text: "Enter the transfer date to check the agreed settlement date against the earliest settlement allowed." });
    } else if (date < e.date) {
      out.push({ id: "settlementTooEarly", level: "warn",
        text: e.zeroDeposit
          ? `Zero deposit: no early settlement, minimum term ${e.years} years – the agreed date is before ${e.date}.`
          : `The agreed settlement date is before the earliest settlement allowed (${e.years} years from transfer: ${e.date}).` });
    }
  }
  return out;
}
