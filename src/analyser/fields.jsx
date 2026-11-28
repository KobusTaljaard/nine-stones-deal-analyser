// Input controls for the analyser. Only the Input tab uses these.
import { toNum } from "./num.js";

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

export function NumberField({ label, hint, value, onChange, prefix, suffix, min = 0 }) {
  return (
    <Field label={label} hint={hint}>
      <span className="nsa-input-wrap">
        {prefix && <span className="nsa-affix">{prefix}</span>}
        <input className="nsa-input" type="number" inputMode="decimal" min={min}
          value={value === 0 ? "" : value} placeholder="0"
          onChange={(e) => onChange(e.target.value === "" ? 0 : toNum(e.target.value))} />
        {suffix && <span className="nsa-affix">{suffix}</span>}
      </span>
    </Field>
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
