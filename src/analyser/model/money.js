import { toNum } from "../num.js";

// Money and seller section of the deal (SPEC §2, DECISIONS "Seller side").
// Monthly amounts: bondInstalment, rates, levies (incl. special levies), insurance,
// otherLoans (any other loans on the property; partnership cash flow).
// Once-off amounts: bondBalance, ratesArrears, leviesArrears, bondArrears,
// askingPrice, deposit.
// The three arrears are kept separate (Kobus, 2026-11-28): some can be caught
// up over time while another may need settling now, so they are never mixed
// into one figure on the Input tab or on the product tabs.
// Per-product agreed prices live with the products, not here.
export const DEPOSIT_MODES = ["rand", "pct"];

export const defaults = {
  bondBalance: 0,
  bondInstalment: 0,
  rates: 0,
  levies: 0,
  ratesArrears: 0,
  leviesArrears: 0,
  bondArrears: 0,
  insurance: 500,
  otherLoans: 0,
  agentInvolved: false,
  commissionPct: 7.5,
  askingPrice: 0,
  depositMode: "rand",
  depositValue: 0,
};

// Deposit as a percentage of market value. A rand deposit is converted;
// market value 0 gives 0, never NaN or Infinity.
export function depositPct(deal) {
  const value = toNum(deal.depositValue);
  if (deal.depositMode === "pct") return value;
  const mv = toNum(deal.marketValue);
  return mv > 0 ? (value / mv) * 100 : 0;
}

// Deposit in rand. A percentage deposit is converted using market value.
export function depositRand(deal) {
  const value = toNum(deal.depositValue);
  if (deal.depositMode === "pct") return (value / 100) * toNum(deal.marketValue);
  return value;
}

// Agent commission (incl. VAT) at the given price; 0 when no agent is involved.
export function commissionRand(deal, price) {
  if (!deal.agentInvolved) return 0;
  return (toNum(deal.commissionPct) / 100) * toNum(price);
}

// ─── Arrears ────────────────────────────────────────────────────────────────

export const ARREARS_KEYS = ["ratesArrears", "leviesArrears", "bondArrears"];

// Deals saved before the split had one `arrears` field (labelled "rates and
// levies"). normaliseDeal (model/index.js) passes the raw saved object through
// here before the defaults fill in the new fields: the old amount becomes
// ratesArrears, but only when the deal has none of the three new fields. The
// old field is then dropped so it can never be counted twice.
export function migrate(raw) {
  if (!raw || typeof raw !== "object" || !("arrears" in raw)) return raw;
  const { arrears, ...rest } = raw;
  const hasNew = ARREARS_KEYS.some((k) => k in raw);
  return hasNew ? rest : { ...rest, ratesArrears: Math.max(0, toNum(arrears)) };
}

// The three arrears of a deal, each at least 0, plus their totals. Blank is 0.
// A deal that was never normalised (e.g. a fixture spread over defaultDeal())
// may still carry the old `arrears`: it counts as rates arrears when none of
// the three new fields holds an amount.
export function arrearsOf(deal) {
  const d = deal || {};
  const pos = (v) => Math.max(0, toNum(v));
  let rates = pos(d.ratesArrears);
  const levies = pos(d.leviesArrears);
  const bond = pos(d.bondArrears);
  if (rates + levies + bond === 0 && pos(d.arrears) > 0) rates = pos(d.arrears);
  return { rates, levies, bond, ratesAndLevies: rates + levies, total: rates + levies + bond };
}
