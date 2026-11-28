// Input controls for the analyser. Only the Input tab uses these.
import { useLayoutEffect, useRef, useState } from "react";
import { toNum, groupTyped, parseTyped, caretAfterGrouping } from "./num.js";

export function Section({ title, children }) {
  return (
    <section className="nsa-section">
      {title && <h2 className="nsa-section-title">{title}</h2>}
      <div className="nsa-fields">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="nsa-field">
      <span className="nsa-label">{label}</span>
      {children}
      {hint && <span className="nsa-hint">{hint}</span>}
    </label>
  );
}

export function NumberField({ label, hint, value, onChange, prefix, suffix }) {
  return (
    <Field label={label} hint={hint}>
      <span className="nsa-input-wrap">
        {prefix && <span className="nsa-affix">{prefix}</span>}
        <GroupedNumberInput value={value} onChange={onChange} />
        {suffix && <span className="nsa-affix">{suffix}</span>}
      </span>
    </Field>
  );
}

// A text box that shows numbers with thousand separators ("1 000 000") while
// typing. It keeps its own text while focused, so "12." or "0.0" isn't lost
// mid-typing, and puts the caret back after the same digit after regrouping.
function GroupedNumberInput({ value, onChange }) {
  const ref = useRef(null);
  const caret = useRef(null);
  const [text, setText] = useState(null); // null = not editing; show the value
  const shown = text !== null ? text : (toNum(value) === 0 ? "" : groupTyped(String(toNum(value))));

  useLayoutEffect(() => {
    if (caret.current !== null && ref.current) {
      ref.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  });

  return (
    <input ref={ref} className="nsa-input" type="text" inputMode="decimal" autoComplete="off"
      value={shown} placeholder="0"
      onFocus={() => setText(shown)}
      onBlur={() => setText(null)}
      onChange={(e) => {
        const raw = e.target.value;
        const formatted = groupTyped(raw);
        caret.current = caretAfterGrouping(raw, e.target.selectionStart ?? raw.length, formatted);
        setText(formatted);
        onChange(parseTyped(formatted));
      }} />
  );
}

export function MoneyField(props) {
  return <NumberField prefix="R" {...props} />;
}

export function TextField({ label, hint, value, onChange, placeholder }) {
  return (
    <Field label={label} hint={hint}>
      <input className="nsa-input" type="text" value={value || ""} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function SelectField({ label, hint, value, onChange, options }) {
  return (
    <Field label={label} hint={hint}>
      <select className="nsa-input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

export function ReadOut({ label, value, tone }) {
  return (
    <div className="nsa-field">
      <span className="nsa-label">{label}</span>
      <span className={`nsa-readout${tone ? ` ${tone}` : ""}`}>{value}</span>
    </div>
  );
}
