import { Section, MoneyField, NumberField, TextField, SelectField, ReadOut } from "../fields.jsx";
import { PROPERTY_TYPES, rentMidpoint } from "../model/property.js";
import { rand } from "../num.js";
import { regionFromAddress, REGION_YIELD, REGION_LABEL } from "../region.js";

const pct = (f) => `${Math.round(f * 100)}%`;

// Region is read from the address, never picked (DECISIONS round 2).
function RegionReadOut({ address }) {
  if (!String(address || "").trim()) {
    return <ReadOut label="Region" value={`Enter an address · ${REGION_LABEL.rest} (${pct(REGION_YIELD.rest)}) until then`} />;
  }
  const r = regionFromAddress(address);
  if (!r.recognised) {
    return <ReadOut label="Region" tone="bad"
      value={`Region not recognised · ${REGION_LABEL.rest} (${pct(REGION_YIELD.rest)}) used`} />;
  }
  return <ReadOut label="Region" value={`${r.label} · ${pct(REGION_YIELD[r.region])} yield`} />;
}

export default function PropertySection({ deal, set }) {
  return (
    <>
      <Section title="Property">
        <TextField label="Address" value={deal.address} onChange={(v) => set({ address: v })}
          placeholder="Street, suburb, town, postal code" />
        <RegionReadOut address={deal.address} />
        <SelectField label="Property type" value={deal.propertyType} options={PROPERTY_TYPES}
          onChange={(v) => set({ propertyType: v })} />
        <NumberField label="Size" suffix="m²" value={deal.sizeM2} onChange={(v) => set({ sizeM2: v })} />
        <NumberField label="Doors" min={1} value={deal.doors} onChange={(v) => set({ doors: Math.max(1, Math.round(v)) })}
          hint="A separate property. House + flat = 1; two semis = 2; each flat in a block = 1." />
      </Section>
      <Section title="Value and rent">
        <MoneyField label="Market (as-is) value" value={deal.marketValue} onChange={(v) => set({ marketValue: v })}
          hint="Your value after the comps. Start from the Lightstone average price." />
        <MoneyField label="ARV (after repairs)" value={deal.arv} onChange={(v) => set({ arv: v })} />
        <MoneyField label="Rent – low" value={deal.rentLow} onChange={(v) => set({ rentLow: v })} />
        <MoneyField label="Rent – high" value={deal.rentHigh} onChange={(v) => set({ rentHigh: v })} />
        <ReadOut label="Rent – average (midpoint)" value={rand(rentMidpoint(deal))} />
      </Section>
    </>
  );
}
