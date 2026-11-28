// Area, Condition and Occupancy pickers (SPEC §2, DECISIONS "Scores").
// All scale text comes from SCALES in model/scores.js.
import { Section, SelectField } from "../fields.jsx";
import {
  SCALES, SCORE_KEYS, LEVELS, scoreOf, isNeverBuy, NEVER_BUY_CONDITIONS, neverBuyConditionOf,
} from "../model/scores.js";
import { neverBuyReason } from "../products/hardNo.js";
import "./ScoresSection.css";

const ASCENDING = [...LEVELS].reverse();

export function ScorePicker({ scoreKey, value, onChange }) {
  const scale = SCALES[scoreKey];
  const selected = value ?? null;
  const pick = (n) => onChange(n === selected ? null : n); // tap again to clear
  const neverBuy = selected !== null && scale.levels[selected].neverBuy;

  return (
    <div className={`nsa-score${neverBuy ? " never" : ""}`}>
      <div className="nsa-score-head">
        <span className="nsa-label" id={`nsa-${scoreKey}-label`}>{scale.label}</span>
        <span className="nsa-score-value">{selected === null ? "Not scored" : `${selected} / 5`}</span>
      </div>
      <div className="nsa-score-buttons" role="radiogroup" aria-labelledby={`nsa-${scoreKey}-label`}>
        {ASCENDING.map((n) => {
          const lvl = scale.levels[n];
          const cls = ["nsa-score-btn", lvl.neverBuy && "never", n === selected && "on"].filter(Boolean).join(" ");
          return (
            <button key={n} type="button" className={cls} role="radio" aria-checked={n === selected}
              title={lvl.text} onClick={() => pick(n)}>{n}</button>
          );
        })}
      </div>
      <ul className="nsa-score-scale">
        {LEVELS.map((n) => {
          const lvl = scale.levels[n];
          const cls = [lvl.neverBuy && "never", n === selected && "on"].filter(Boolean).join(" ");
          return (
            <li key={n} className={cls || undefined}>
              <span className="nsa-score-n">{n}</span>
              <span>{lvl.text}{lvl.neverBuy && <strong className="nsa-score-flag">Never buy</strong>}</span>
            </li>
          );
        })}
      </ul>
      {scale.note && <p className="nsa-hint nsa-score-note">{scale.note}</p>}
    </div>
  );
}

const CONDITION_OPTIONS = [
  { value: "", label: "No – none of these" },
  ...Object.entries(NEVER_BUY_CONDITIONS).map(([value, label]) => ({ value, label })),
];

// Dilapidated house, unfinished house or vacant land: a hard No on every
// product, like area 1 and occupancy 1 (Kobus, 2026-11-28).
export function NeverBuyConditionField({ value, onChange }) {
  const v = value ?? "";
  const on = v !== "";
  return (
    <div className={`nsa-score nsa-neverbuy${on ? " never" : ""}`}>
      <SelectField label="Never-buy property: dilapidated, unfinished house or vacant land"
        value={v} onChange={onChange} options={CONDITION_OPTIONS}
        hint="Any of these is a hard No on every product." />
    </div>
  );
}

export default function ScoresSection({ deal, set }) {
  const reason = neverBuyReason(deal);
  return (
    <Section title="Scores">
      {SCORE_KEYS.map((key) => (
        <ScorePicker key={key} scoreKey={key} value={scoreOf(deal, key)} onChange={(v) => set({ [key]: v })} />
      ))}
      <NeverBuyConditionField value={neverBuyConditionOf(deal) ?? ""}
        onChange={(v) => set({ neverBuyCondition: v })} />
      {isNeverBuy(deal) && (
        <p className="nsa-score-banner" role="alert">
          Never buy: {reason}. A hard No on every product.
        </p>
      )}
    </Section>
  );
}
