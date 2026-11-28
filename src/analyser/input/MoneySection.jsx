import { Section, MoneyField, NumberField } from "../fields.jsx";
import { depositPct, depositRand } from "../model/money.js";
import { rand, toNum } from "../num.js";
import "./money.css";

function pct(n) {
  return `${(Math.round(toNum(n) * 100) / 100).toLocaleString("en-ZA")}%`;
}

function CheckField({ label, checked, onChange }) {
  return (
    <div className="nsa-field">
      <label className="nsa-check">
        <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
    </div>
  );
}

// Deposit requested, typed as R or % of market value; the other form shows beside it.
function DepositField({ deal, set }) {
  const isPct = deal.depositMode === "pct";
  const hasMv = toNum(deal.marketValue) > 0;

  function switchMode(mode) {
    if (mode === deal.depositMode) return;
    // Keep the same deposit when switching, if market value lets us convert.
    const value = !hasMv ? 0
      : mode === "pct" ? Math.round(depositPct(deal) * 100) / 100
      : Math.round(depositRand(deal));
    set({ depositMode: mode, depositValue: value });
  }

  const other = isPct ? rand(depositRand(deal)) : pct(depositPct(deal));
  return (
    <>
      <div className="nsa-field">
        <span className="nsa-label">Deposit requested in</span>
        <span className="nsa-mode" role="group" aria-label="Deposit entered as">
          <button type="button" className={isPct ? "" : "on"} onClick={() => switchMode("rand")}>R</button>
          <button type="button" className={isPct ? "on" : ""} onClick={() => switchMode("pct")}>%</button>
        </span>
      </div>
      <NumberField label="Deposit requested" prefix={isPct ? undefined : "R"} suffix={isPct ? "%" : undefined}
        value={deal.depositValue} onChange={(v) => set({ depositValue: v })}
        hint={hasMv
          ? <span className="nsa-deposit-other">= <strong>{other}</strong> {isPct ? "" : "of market value"}</span>
          : "Enter the market value to see the other form."} />
    </>
  );
}

export default function MoneySection({ deal, set }) {
  return (
    <>
      <Section title="Bond and running costs">
        <MoneyField label="Bond balance" value={deal.bondBalance} onChange={(v) => set({ bondBalance: v })} />
        <MoneyField label="Bond instalment (monthly)" value={deal.bondInstalment} onChange={(v) => set({ bondInstalment: v })} />
        <MoneyField label="Rates (monthly)" value={deal.rates} onChange={(v) => set({ rates: v })} />
        <MoneyField label="Levies incl. special levies (monthly)" value={deal.levies} onChange={(v) => set({ levies: v })} />
        <MoneyField label="Insurance (monthly)" value={deal.insurance} onChange={(v) => set({ insurance: v })}
          hint="Default R500 a month." />
        <MoneyField label="Other loans (monthly)" value={deal.otherLoans} onChange={(v) => set({ otherLoans: v })}
          hint="Any other loans on the property. Used in the partnership cash flow." />
      </Section>
      <Section title="Arrears">
        <p className="nsa-hint nsa-arrears-note">
          Kept separate: some arrears can be caught up over time, others may need settling now. Enter the full outstanding amount of each.
        </p>
        <MoneyField label="Rates arrears" value={deal.ratesArrears} onChange={(v) => set({ ratesArrears: v })}
          hint="The seller's cost: comes out of what the seller nets." />
        <MoneyField label="Levies arrears" value={deal.leviesArrears} onChange={(v) => set({ leviesArrears: v })}
          hint="The seller's cost: comes out of what the seller nets." />
        <MoneyField label="Bond arrears" value={deal.bondArrears} onChange={(v) => set({ bondArrears: v })}
          hint="Missed bond instalments, on top of the bond balance." />
      </Section>
      <Section title="Seller">
        <MoneyField label="Seller's asking price" value={deal.askingPrice} onChange={(v) => set({ askingPrice: v })} />
        <DepositField deal={deal} set={set} />
        <CheckField label="Agent involved" checked={deal.agentInvolved} onChange={(v) => set({ agentInvolved: v })} />
        {deal.agentInvolved && (
          <NumberField label="Agent commission" suffix="% incl. VAT" value={deal.commissionPct}
            onChange={(v) => set({ commissionPct: v })} hint="Paid by the seller. Default 7.5%." />
        )}
      </Section>
    </>
  );
}
