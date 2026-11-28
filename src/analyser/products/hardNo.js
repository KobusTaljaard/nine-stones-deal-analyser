import { scoreOf, SCALES, NEVER_BUY_CONDITIONS, neverBuyConditionOf } from "../model/scores.js";

// The hard No shared by every product tab (DECISIONS "Scores", "Corrections"):
// area 1, occupancy 1, or a never-buy property (dilapidated house, unfinished
// house, vacant land) rules the deal out, whatever the figures say. The other
// gauges never disqualify; they only show how low to go.
//
// neverBuyRule returns a rule in the shape the Verdict frame renders:
//   { id: "neverBuy", label, ok, reason, value: null }
// A tab puts it first in its rules and, when !ok, gives a "No – <reason>"
// headline before anything else (even before "Can't assess yet").

export const NEVER_BUY_KEYS = ["areaScore", "occupancyScore"];

// "area 1: rural township – never buy; vacant land – never buy",
// or "" when none applies.
export function neverBuyReason(deal) {
  const reasons = NEVER_BUY_KEYS
    .filter((key) => scoreOf(deal, key) === 1)
    .map((key) => `${SCALES[key].label.toLowerCase()} 1: ${SCALES[key].levels[1].text.toLowerCase()}`);
  const condition = neverBuyConditionOf(deal);
  if (condition) reasons.push(`${NEVER_BUY_CONDITIONS[condition].toLowerCase()} – never buy`);
  return reasons.join("; ");
}

export function neverBuyRule(deal) {
  const reason = neverBuyReason(deal);
  return {
    id: "neverBuy",
    label: "Never-buy checks",
    ok: reason === "",
    reason: reason || "Area and occupancy aren't 1, and it isn't a dilapidated or unfinished house or vacant land",
    value: null,
  };
}
