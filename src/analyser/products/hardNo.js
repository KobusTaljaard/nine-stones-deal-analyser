import { scoreOf, SCALES } from "../model/scores.js";

// The hard No shared by every product tab (DECISIONS "Scores"): area 1 or
// occupancy 1 rules the deal out, whatever the figures say. The other gauges
// never disqualify; they only show how low to go.
//
// neverBuyRule returns a rule in the shape the Verdict frame renders:
//   { id: "neverBuy", label, ok, reason, value: null }
// A tab puts it first in its rules and, when !ok, gives a "No – <reason>"
// headline before anything else (even before "Can't assess yet").

export const NEVER_BUY_KEYS = ["areaScore", "occupancyScore"];

// "area 1: rural township – never buy; occupancy 1: eviction needed – never buy",
// or "" when neither applies.
export function neverBuyReason(deal) {
  return NEVER_BUY_KEYS
    .filter((key) => scoreOf(deal, key) === 1)
    .map((key) => `${SCALES[key].label.toLowerCase()} 1: ${SCALES[key].levels[1].text.toLowerCase()}`)
    .join("; ");
}

export function neverBuyRule(deal) {
  const reason = neverBuyReason(deal);
  return {
    id: "neverBuy",
    label: "Area and occupancy",
    ok: reason === "",
    reason: reason || "Neither area nor occupancy is 1",
    value: null,
  };
}
