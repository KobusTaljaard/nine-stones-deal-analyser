import { toNum } from "../num.js";

// Every maximum offer rounds DOWN to the nearest R5 000 (DECISIONS, round 4).
// Zero, negative or junk input gives 0: an offer is never negative.
export function roundDown5k(n) {
  const v = toNum(n);
  if (v <= 0) return 0;
  return Math.floor(v / 5000) * 5000;
}
