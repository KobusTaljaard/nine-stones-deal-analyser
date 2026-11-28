import { toNum } from "../num.js";

// Money and seller section of the deal (SPEC §2, DECISIONS "Seller side").
// Monthly amounts: bondInstalment, rates, levies (incl. special levies), insurance,
// otherLoans (any other loans on the property; partnership cash flow).
// Once-off amounts: bondBalance, arrears, askingPrice, deposit.
// Per-product agreed prices live with the products, not here.
export const DEPOSIT_MODES = ["rand", "pct"];

export const defaults = {
  bondBalance: 0,
  bondInstalment: 0,
  rates: 0,
  levies: 0,
  arrears: 0,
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
