import { toNum } from "../num.js";
import { commissionRand } from "../model/money.js";

// Seller side (DECISIONS "Seller side", "Bond cancellation", "Deeds Office fees").
// The seller pays all of these out of Kobus's price; none of them reduce that price.

export const BOND_CANCELLATION_LSSA = 3375; // LSSA guideline, excl. VAT
export const VAT_RATE = 0.15;
export const BOND_CANCELLATION_DEEDS = 178; // Deeds Office bond cancellation fee
export const BOND_CANCELLATION =
  Math.round((BOND_CANCELLATION_LSSA * (1 + VAT_RATE) + BOND_CANCELLATION_DEEDS) * 100) / 100; // 4059.25

// Bond cancellation only applies when there is a bond to cancel.
export function bondCancellationCost(deal) {
  return toNum(deal?.bondBalance) > 0 ? BOND_CANCELLATION : 0;
}

// What the seller nets at the given price. Blank input counts as 0, never NaN.
export function sellerNet(deal, price) {
  const d = deal || {};
  const p = toNum(price);
  const bondBalance = Math.max(0, toNum(d.bondBalance));
  const cancellation = bondCancellationCost(d);
  const commission = commissionRand(d, p);
  const arrears = Math.max(0, toNum(d.arrears));
  const net = p - bondBalance - cancellation - commission - arrears;
  return { price: p, bondBalance, cancellation, commission, arrears, net, shortfall: Math.max(0, -net) };
}
