import { Section, MoneyField, NumberField, TextField, SelectField, ReadOut } from "../fields.jsx";
import { PROPERTY_TYPES, rentMidpoint } from "../model/property.js";
import { rand } from "../num.js";

export default function PropertySection({ deal, set }) {
  return (
    <>
      <Section title="Property">
        <TextField label="Address" value={deal.address} onChange={(v) => set({ address: v })}
          placeholder="Street, suburb, town, postal code" />
        <SelectField label="Property type" value={deal.propertyType} options={PROPERTY_TYPES}
          onChange={(v) => set({ propertyType: v })} />
        <NumberField label="Size" suffix="m²" value={deal.sizeM2} onChange={(v) => set({ sizeM2: v })} />
        <NumberField label="Doors" min={1} value={deal.doors} onChange={(v) => set({ doors: Math.max(1, Math.round(v)) })}
          hint="A separate property. House + flat = 1; two semis = 2; each flat in a block = 1." />
      </Section>
      <Section title="Value and rent">
        <MoneyField label="Market (as-is) value" value={deal.marketValue} onChange={(v) => set({ marketValue: v })} />
        <MoneyField label="ARV (after repairs)" value={deal.arv} onChange={(v) => set({ arv: v })} />
        <MoneyField label="Rent – low" value={deal.rentLow} onChange={(v) => set({ rentLow: v })} />
        <MoneyField label="Rent – high" value={deal.rentHigh} onChange={(v) => set({ rentHigh: v })} />
        <ReadOut label="Rent – average (midpoint)" value={rand(rentMidpoint(deal))} />
      </Section>
    </>
  );
}
