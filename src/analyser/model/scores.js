// Scores section of the deal: Area, Condition and Occupancy, each set by hand 1–5
// (SPEC §2, DECISIONS "Scores").
//
// Defaults are null = "not scored yet", so a new lead is never silently scored.
// Anything that reads a score must treat null as unknown, not as a number.

export const SCORE_KEYS = ["areaScore", "conditionScore", "occupancyScore"];
export const LEVELS = [5, 4, 3, 2, 1];

export const defaults = {
  areaScore: null,
  conditionScore: null,
  occupancyScore: null,
};

// The single source of truth for the scale text shown beside each picker.
// `confirm: true` marks wording that is not in the spec yet and needs Kobus to confirm.
// `neverBuy: true` marks a level that is a hard No on every product.
export const SCALES = {
  areaScore: {
    label: "Area",
    levels: {
      5: { text: "Dense metro (e.g. Durbanville)" },
      4: { text: "Established suburb or large town, steady demand", confirm: true },
      3: { text: "Smaller town or outer suburb, moderate demand", confirm: true },
      2: { text: "Slow rural town (e.g. Kuruman)" },
      1: { text: "Rural township – never buy", neverBuy: true },
    },
  },
  conditionScore: {
    label: "Condition",
    note: "Never: dilapidated, unfinished houses, vacant land.",
    levels: {
      5: { text: "Perfect" },
      4: { text: "Cosmetic only – paint and minor fixes", confirm: true },
      3: { text: "Some rooms need replacing (e.g. kitchen or bathroom)", confirm: true },
      2: { text: "Major work – several rooms plus roof, plumbing or electrics", confirm: true },
      1: { text: "Complete makeover" },
    },
  },
  occupancyScore: {
    label: "Occupancy",
    levels: {
      5: { text: "Vacant, or the owner is leaving willingly" },
      4: { text: "Cooperative tenant, short notice" },
      3: { text: "Tenant on a long lease" },
      2: { text: "Difficult occupant" },
      1: { text: "Eviction needed – never buy", neverBuy: true },
    },
  },
};

// A valid score is an integer 1–5; anything else (null, "", 0, 7) is unscored.
export function scoreOf(deal, key) {
  const v = deal ? deal[key] : null;
  return Number.isInteger(v) && v >= 1 && v <= 5 ? v : null;
}

// Area 1 or Occupancy 1 is a hard No on every product (DECISIONS "Scores").
export function isNeverBuy(deal) {
  return SCORE_KEYS.some((key) => {
    const s = scoreOf(deal, key);
    return s !== null && !!SCALES[key].levels[s].neverBuy;
  });
}
