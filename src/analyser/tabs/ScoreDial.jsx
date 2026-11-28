import { SCALES, scoreOf } from "../model/scores.js";
import Explainer from "../explainers/Explainer.jsx";
import "./scoreDial.css";

// Rev-counter style gauge for a 1–5 score (SPEC §4, §5). Inline SVG, no library.
// Five arc segments run from 1 (left, shading toward --a-bad) to 5 (right,
// toward --a-good); segments up to the score are lit and the needle points at
// the score. A null score shows "Not scored" and no needle.
//
// Props:
//   label    – e.g. "Area"
//   score    – 1–5, or null / anything invalid for "not scored"
//   caption  – optional line under the readout, e.g. the scale text for the score
//   size     – "md" (default) or "sm" (a smaller dial, e.g. Occupancy)
//   explainer – optional explainer id; shows a light-bulb by the label
//
// Must render inside .nsa (it uses the analyser colour tokens). Put dials in a
// <DialRow> to get two per row at phone width, with a "sm" dial below them.

const MAX = 5;
const CX = 60;
const CY = 60;
const R = 46;
const GAP = 2; // degrees between segments

const point = (deg, r = R) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};
const fmt = (n) => Math.round(n * 100) / 100;

// Level 1 spans 180°→144°, level 5 spans 36°→0°.
function segmentPath(level) {
  const span = 180 / MAX;
  const from = 180 - (level - 1) * span - GAP / 2;
  const to = 180 - level * span + GAP / 2;
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M ${fmt(x1)} ${fmt(y1)} A ${R} ${R} 0 0 1 ${fmt(x2)} ${fmt(y2)}`;
}

const valid = (v) => (Number.isInteger(v) && v >= 1 && v <= MAX ? v : null);

export default function ScoreDial({ label, score, caption, size = "md", explainer = null }) {
  const s = valid(score);
  const needleDeg = s === null ? null : 180 - (s - 0.5) * (180 / MAX);
  const [nx, ny] = needleDeg === null ? [0, 0] : point(needleDeg, R - 14);
  const aria = s === null ? `${label}: not scored` : `${label}: ${s} out of ${MAX}`;
  return (
    <figure className={`nsd nsd-${size === "sm" ? "sm" : "md"}${s === null ? " nsd-none" : ""}`} data-score={s ?? ""}>
      <svg className="nsd-svg" viewBox="0 0 120 68" role="img" aria-label={caption ? `${aria}. ${caption}` : aria}>
        {[1, 2, 3, 4, 5].map((level) => (
          <path
            key={level}
            d={segmentPath(level)}
            className={`nsd-seg nsd-l${level}${s !== null && level <= s ? " on" : ""}`}
          />
        ))}
        {s !== null && (
          <g className={`nsd-needle nsd-l${s}`}>
            <line x1={CX} y1={CY} x2={fmt(nx)} y2={fmt(ny)} />
            <circle cx={CX} cy={CY} r="5" />
          </g>
        )}
      </svg>
      <figcaption className="nsd-cap">
        <span className="nsd-label">{label}{explainer ? <Explainer id={explainer} /> : null}</span>
        <span className={`nsd-value${s === null ? "" : ` nsd-l${s}`}`}>
          {s === null ? "Not scored" : `${s}/${MAX}`}
        </span>
        {caption ? <small className="nsd-caption">{caption}</small> : null}
      </figcaption>
    </figure>
  );
}

// Lays dials out: two per row at phone width, a "sm" dial on its own row below.
export function DialRow({ children }) {
  return <div className="nsd-row">{children}</div>;
}

// Label, score and caption (the scale text for the score) for one of the
// deal's scores, ready to spread into <ScoreDial>.
export function dialProps(deal, key) {
  const scale = SCALES[key];
  const score = scoreOf(deal, key);
  return {
    label: scale.label,
    score,
    caption: score === null ? undefined : scale.levels[score].text,
  };
}
