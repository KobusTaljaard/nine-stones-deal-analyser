import { scoreOf, SCALES } from "../model/scores.js";

// The one-line comment under the Area and Condition gauges (SPEC §4,
// DECISIONS "Scores"). The gauges never disqualify – except area 1, which is a
// hard No on every product – so the line says who will buy and how low to go.
// Pure: two scores in, one short line out.

export const UNSCORED = "Score area and condition on the Input tab";
export const NEVER_BUY = `Area 1 – ${SCALES.areaScore.levels[1].text.toLowerCase()}, whatever the condition`;

// COMMENTS[area][condition] for area 2–5 × condition 1–5.
export const COMMENTS = {
  5: {
    5: "Strong area, good property – easy to sell to any buyer",
    4: "Strong area, cosmetic work – retail buyers will still compete",
    3: "Strong area, some rooms to redo – flippers will want it",
    2: "Strong area, major work – a flipper's deal; price in the repairs",
    1: "Strong area, full makeover – flipper only; go as low as the work demands",
  },
  4: {
    5: "Good area, good property – sells readily to retail buyers",
    4: "Good area, cosmetic work – sells readily once priced for touch-ups",
    3: "Good area, some rooms to redo – landlords and flippers will look",
    2: "Good area, major work – flipper territory; go low enough to cover the work",
    1: "Good area, full makeover – flipper only; offer well below value",
  },
  3: {
    5: "Good property, middling area – it will sell, but give it time",
    4: "Middling area, cosmetic work – landlords more likely than retail buyers",
    3: "Middling area, some rooms to redo – fewer buyers; go lower",
    2: "Middling area, major work – go very low; few buyers will take this on",
    1: "Middling area, full makeover – hard to sell; only at a deep discount",
  },
  2: {
    5: "Good property, weak area – you'll need a partner or agent to sell",
    4: "Weak area, cosmetic work – you'll need a partner or agent; go low",
    3: "Weak area, some rooms to redo – a thin buyer pool; go very low",
    2: "Weak area, major work – go as low as you can; buyers are scarce",
    1: "Weak area, full makeover – the hardest sell; only at a rock-bottom price",
  },
};

// Same validity rule as scoreOf: an integer 1–5, anything else is unscored.
const valid = (v) => (Number.isInteger(v) && v >= 1 && v <= 5 ? v : null);

export function comment(areaScore, conditionScore) {
  const area = valid(areaScore);
  const condition = valid(conditionScore);
  if (area === 1) return NEVER_BUY;
  if (area === null || condition === null) return UNSCORED;
  return COMMENTS[area][condition];
}

export function commentFor(deal) {
  return comment(scoreOf(deal, "areaScore"), scoreOf(deal, "conditionScore"));
}
