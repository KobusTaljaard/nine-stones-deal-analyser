import { Section } from "../fields.jsx";
import {
  repairItemsFor, repairEstimate, repairsTotal, needsSize, isTicked, EXCLUDED_NOTE,
} from "../model/repairs.js";
import { rand } from "../num.js";
import "./repairs.css";

// Repair tick-list (SPEC §3): tick = replace. Each item shows its estimate.
export default function RepairsSection({ deal, set }) {
  const items = repairItemsFor(deal);
  const ticked = (deal.repairs && typeof deal.repairs === "object") ? deal.repairs : {};
  const toggle = (key) => set({ repairs: { ...ticked, [key]: !ticked[key] } });

  return (
    <Section title="Repairs (replace)">
      <div className="nsa-repairs">
        <ul className="nsa-repair-list">
          {items.map((item) => {
            const on = isTicked(item.key, deal);
            const noSize = needsSize(item.key, deal);
            return (
              <li key={item.key}>
                <label className={`nsa-repair${on ? " on" : ""}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(item.key)} />
                  <span className="nsa-repair-label">{item.label}</span>
                  <span className={`nsa-repair-amt${noSize ? " muted" : ""}`}>
                    {noSize ? "enter size" : rand(repairEstimate(item.key, deal))}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <div className="nsa-repair-total">
          <span>Repairs total</span>
          <span>{rand(repairsTotal(deal))}</span>
        </div>
        <p className="nsa-hint">{EXCLUDED_NOTE}</p>
      </div>
    </Section>
  );
}
