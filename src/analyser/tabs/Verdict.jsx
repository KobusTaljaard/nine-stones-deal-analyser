import { rand } from "../num.js";
import Explainer from "../explainers/Explainer.jsx";
import "./verdict.css";

// The verdict frame every product tab puts on top (SPEC §7). It knows nothing
// about a product: it renders the shared result shape
//   { verdict: "yes" | "no" | "incomplete", headline,
//     rules: [{ id, label, ok, reason, value?, warn? }],
//     headroom?: { askLabel, ask, maxLabel, max, amount, pct } }
// On a No every broken rule shows in bright red with its reason; the tab still
// shows all its figures below. On a Yes the gap between the ask and the
// maximum shows in rand and %. A rule with ok and warn shows as an amber line.
//
// Optional explainers (SPEC §8): `explainer` is the explainer id for the
// headline (how this product's Yes/No is decided); `rules` maps rule id →
// explainer id, and each rule line shown gets a light-bulb.
export default function Verdict({ result, explainer = null, rules: ruleExplainers = null }) {
  const { verdict = "incomplete", headline = "", rules = [], headroom = null } = result || {};
  const broken = rules.filter((r) => !r.ok);
  const warnings = rules.filter((r) => r.ok && r.warn);
  return (
    <section className={`nsa-vd nsa-vd-${verdict}`} aria-live="polite">
      <h2 className="nsa-vd-headline">{headline}{explainer ? <Explainer id={explainer} /> : null}</h2>
      {verdict === "yes" && headroom && <Headroom h={headroom} />}
      {verdict === "no" && broken.length > 0 && (
        <ul className="nsa-vd-rules">
          {broken.map((r) => (
            <li key={r.id} className="nsa-vd-broken">
              <strong>{r.label}<RuleBulb map={ruleExplainers} id={r.id} /></strong>
              <span>{r.reason}</span>
            </li>
          ))}
        </ul>
      )}
      {verdict === "incomplete" && (
        <p className="nsa-vd-note">Fill in the Input tab to get a Yes or No. Figures below use what is entered so far.</p>
      )}
      {warnings.length > 0 && (
        <ul className="nsa-vd-rules">
          {warnings.map((r) => (
            <li key={r.id} className="nsa-vd-warn">
              <strong>{r.label}<RuleBulb map={ruleExplainers} id={r.id} /></strong>
              <span>{r.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RuleBulb({ map, id }) {
  const explainerId = map ? map[id] : null;
  return explainerId ? <Explainer id={explainerId} /> : null;
}

function Headroom({ h }) {
  return (
    <dl className="nsa-vd-gap">
      <div><dt>{h.askLabel}</dt><dd>{rand(h.ask)}</dd></div>
      <div><dt>{h.maxLabel}</dt><dd>{rand(h.max)}</dd></div>
      <div className="nsa-vd-gap-total">
        <dt>Headroom</dt>
        <dd>{rand(h.amount)} <small>({formatPct(h.pct)})</small></dd>
      </div>
    </dl>
  );
}

export function formatPct(p) {
  const v = Number.isFinite(p) ? p : 0;
  return `${Math.round(v * 10) / 10}%`;
}
