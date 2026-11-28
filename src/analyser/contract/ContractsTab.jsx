import { useState } from "react";
import { Section, TextField, SelectField, Field } from "../fields.jsx";
import { rand } from "../num.js";
import { selectedProducts, isProductSelected } from "../model/products.js";
import { PRODUCT_TABS } from "../tabs/index.js";
import { SECTIONAL_OPTIONS, isSectional, ownersOf, setOwner, addOwner, removeOwner } from "../model/contract.js";
import { sellerMatchesOwners, contractPrice } from "./checks.js";
import {
  DOCUMENTS, SELLER_SLOTS, documentsFor, contractFilename, contractWarnings, contractSellers,
  composePropertyDescription,
} from "./documents.js";
import { buildContractPdf } from "./pdf.js";
import "./contract.css";

// Contracts tab (SPEC §9; DECISIONS "Inputs", round 4). Editable: contract details are
// typed in here from the property report (Lightstone / Loom / WinDeed PDF in the lead folder).
// Deal numbers stay on the Input tab; this tab only reads them for the contract price.
// At the bottom: one merged PDF per selected product (documents.js / pdf.js).
export default function ContractsTab({ deal, set }) {
  return (
    <div className="nsa-stack">
      <ContractPrices deal={deal} />
      <Seller deal={deal} set={set} />
      <Owners deal={deal} set={set} />
      <PropertyDescription deal={deal} set={set} />
      <Buyer deal={deal} set={set} />
      <Attorney deal={deal} set={set} />
      <DatesAndTerms deal={deal} set={set} />
      <InstalmentTerms deal={deal} set={set} />
      <Generate deal={deal} />
    </div>
  );
}

function TextArea({ label, hint, value, onChange, placeholder }) {
  return (
    <Field label={label} hint={hint}>
      <textarea className="nsa-input nsc-textarea" rows={3} value={value || ""} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function ContractPrices({ deal }) {
  const labels = Object.fromEntries(PRODUCT_TABS.map((t) => [t.key, t.label]));
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Contract price</h3>
      <ul className="nsc-prices">
        {selectedProducts(deal).map((key) => {
          const c = contractPrice(deal, key);
          return (
            <li key={key} className="nsc-price">
              <div className="nsc-price-row">
                <span className="nsc-price-label">{labels[key] || key}</span>
                <span className="nsc-price-amt">{c.price === null ? "—" : rand(c.price)}</span>
              </div>
              <small className="nsc-price-src">
                {c.source === "agreed"
                  ? `Agreed price (Input tab)${c.maximum !== null ? ` · maximum offer ${rand(c.maximum)}` : ""}`
                  : c.price === null
                    ? "No agreed price and no maximum offer yet – fill in the Input tab"
                    : "No agreed price – using the maximum offer"}
              </small>
              {c.aboveMaximum && (
                <p className="nsc-flag" role="alert">
                  Agreed price is {rand(c.price - c.maximum)} above the maximum offer of {rand(c.maximum)}. The PDF can still be generated.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Seller({ deal, set }) {
  const owners = ownersOf(deal);
  const haveSeller = String(deal.leadSellerName || "").trim() !== "";
  const haveOwners = owners.some((o) => String(o?.name || "").trim() !== "");
  const ready = haveSeller && haveOwners;
  const match = ready && sellerMatchesOwners(deal.leadSellerName, owners);
  return (
    <Section title="Seller (from the lead)">
      <TextField label="Seller's name as the lead gave it" value={deal.leadSellerName}
        onChange={(v) => set({ leadSellerName: v })} placeholder="Full name and surname" />
      <TextField label="Seller's address (for notices)" value={deal.seller_address} onChange={(v) => set({ seller_address: v })} />
      <TextField label="Seller's email" value={deal.seller_email} onChange={(v) => set({ seller_email: v })} />
      <TextField label="Seller's cellphone" value={deal.seller_cell} onChange={(v) => set({ seller_cell: v })} />
      <div className="nsc-wide">
        {!ready ? (
          <p className="nsc-note">Enter the lead's seller name and the registered owners to check they match.</p>
        ) : match ? (
          <p className="nsc-ok">Seller is one of the registered owners on the property report.</p>
        ) : (
          <p className="nsc-flag" role="alert">Seller name doesn't match the registered owners on the property report.</p>
        )}
      </div>
    </Section>
  );
}

function Owners({ deal, set }) {
  const owners = ownersOf(deal);
  const { overflow } = contractSellers(deal);
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Registered owners (from the property report)</h3>
      <p className="nsc-note">Type these exactly as on the Lightstone / Loom / WinDeed report. The report is the source of truth for legal names.</p>
      <ol className="nsc-owners">
        {owners.map((o, i) => (
          <li key={i} className="nsc-owner">
            <div className="nsa-fields">
              <TextField label={`Owner ${i + 1} – full legal name`} value={o?.name}
                onChange={(v) => set(setOwner(deal, i, { name: v }))} />
              <TextField label="ID number" value={o?.idNumber}
                onChange={(v) => set(setOwner(deal, i, { idNumber: v }))} />
              <TextField label="Marital status" value={o?.maritalStatus}
                onChange={(v) => set(setOwner(deal, i, { maritalStatus: v }))}
                placeholder="e.g. Married in community of property" />
            </div>
            {owners.length > 1 && (
              <button type="button" className="nsa-btn nsc-remove" onClick={() => set(removeOwner(deal, i))}>Remove owner {i + 1}</button>
            )}
          </li>
        ))}
      </ol>
      {overflow.length > 0 && (
        <p className="nsc-flag nsc-gap" role="alert">
          The template only has room for {SELLER_SLOTS} sellers – add the rest by hand. Owners 1 and 2 go on the
          contract; {overflow.map((o) => o.name || "an unnamed owner").join(", ")} must be written in.
        </p>
      )}
      <button type="button" className="nsa-btn" onClick={() => set(addOwner(deal))}>+ Add owner</button>
    </section>
  );
}

function PropertyDescription({ deal, set }) {
  const t = (key, label, extra) => (
    <TextField key={key} label={label} value={deal[key]} onChange={(v) => set({ [key]: v })} {...extra} />
  );
  return (
    <Section title="Property legal description">
      <SelectField label="Sectional title?" value={isSectional(deal) ? "Yes" : "No"} options={SECTIONAL_OPTIONS}
        onChange={(v) => set({ ls_sectional: v })} />
      {isSectional(deal) ? (
        <>
          {t("ls_unit_no", "Unit number")}
          {t("ls_section_no", "Section number")}
          {t("ls_ss_name", "Scheme name")}
          {t("ls_ss_no", "SS / scheme number")}
        </>
      ) : t("ls_erf", "Erf number")}
      {t("ls_township", "Township")}
      {t("ls_title_deed_no", "Title deed number", { placeholder: "e.g. T12345/2015" })}
      <Field label="Extent">
        <span className="nsa-input-wrap">
          <input className="nsa-input" type="text" inputMode="decimal" value={deal.ls_extent_m2 || ""}
            onChange={(e) => set({ ls_extent_m2: e.target.value })} />
          <span className="nsa-affix">m²</span>
        </span>
      </Field>
      {t("ls_street_no", "Street number")}
      {t("ls_street_name", "Street name")}
      {t("ls_suburb", "Suburb")}
      {t("ls_city", "City / town")}
      {t("ls_municipality", "Municipality")}
      {t("property_excluded", "Fixtures excluded, if any")}
      <div className="nsc-wide">
        <TextArea label="Property description on the contract"
          hint="Leave blank to use the description composed from the fields above (shown in grey). Street fields blank = the Input tab address."
          value={deal.property_address} onChange={(v) => set({ property_address: v })}
          placeholder={composePropertyDescription(deal) || "Fill in the fields above"} />
      </div>
    </Section>
  );
}

function Attorney({ deal, set }) {
  const t = (key, label) => <TextField key={key} label={label} value={deal[key]} onChange={(v) => set({ [key]: v })} />;
  return (
    <Section title="Conveyancing attorney">
      {t("attorney_firm", "Firm and person")}
      {t("attorney_phone", "Phone")}
      {t("attorney_email", "Email")}
      {t("attorney_address", "Address")}
    </Section>
  );
}

function DatesAndTerms({ deal, set }) {
  const t = (key, label, extra) => <TextField key={key} label={label} value={deal[key]} onChange={(v) => set({ [key]: v })} {...extra} />;
  return (
    <Section title="Dates and terms (Offer to Purchase)">
      {t("transfer_date", "Transfer date", { hint: "Default: first Friday 6 weeks from capture", placeholder: "yyyy-mm-dd" })}
      {t("occupation_date", "Occupation date", { placeholder: "On Transfer" })}
      {t("occupation_rent", "Occupational rent (R a month)", { placeholder: "Blank = none" })}
      {t("offer_expiry", "Offer valid until", { hint: "Default: 5 days from capture", placeholder: "yyyy-mm-dd" })}
      {t("inspection_days", "Inspection period")}
      {t("bond_amount", "Bond amount (R)", { hint: "Blank for a cash sale", placeholder: "Blank = cash" })}
      {t("bond_days", "Bond granted within")}
      {t("sign_place", "Buyer signs at (place)")}
      {t("sign_date", "Buyer signs on (date)", { placeholder: "yyyy-mm-dd" })}
      <div className="nsc-wide">
        <TextArea label="Special conditions" value={deal.special_conditions} onChange={(v) => set({ special_conditions: v })} />
      </div>
    </Section>
  );
}

// Addenda A / B: only when a product that uses them is selected.
function InstalmentTerms({ deal, set }) {
  const bond = isProductSelected(deal, "bondTakeover");
  const partnership = isProductSelected(deal, "partnership");
  if (!bond && !partnership) return null;
  const t = (key, label, extra) => <TextField key={key} label={label} value={deal[key]} onChange={(v) => set({ [key]: v })} {...extra} />;
  return (
    <Section title="Instalment terms (Addendum A / B)">
      <p className="nsc-note nsc-wide">
        The price, deposit, balance and instalment come from the product analysis.
        {partnership && " Property partnership: 7% a year over 360 months on price − deposit."}
        {bond && " Bond takeover: the balance is price − seller's equity; type the bond's rate and months left from the bond statement."}
      </p>
      {t("dos_date", "Deed of Sale signed on", { hint: "Blank = the buyer's signing date", placeholder: "yyyy-mm-dd" })}
      {t("first_instal", "First instalment due", { placeholder: "yyyy-mm-dd" })}
      {t("balloon_amt", "Balloon / final amount (R)", { placeholder: "Blank = none" })}
      {t("balloon_date", "Balloon due (date)", { placeholder: "yyyy-mm-dd" })}
      {bond && t("bond_interest_rate", "Bond takeover: bond interest rate (% a year)", { placeholder: "e.g. 11.75" })}
      {bond && t("bond_term_months", "Bond takeover: months left on the bond", { placeholder: "e.g. 240" })}
    </Section>
  );
}

async function loadTemplate(file) {
  const res = await fetch(`${import.meta.env.BASE_URL}templates/${file}`);
  if (!res.ok) throw new Error(`Could not load the template ${file} (${res.status})`);
  return new Uint8Array(await res.arrayBuffer());
}

function saveFile(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// One merged PDF per selected product. Red flags show next to the button but never block it.
function Generate({ deal }) {
  const [busy, setBusy] = useState(null);
  const [errors, setErrors] = useState({});
  const labels = Object.fromEntries(PRODUCT_TABS.map((t) => [t.key, t.label]));

  async function generate(key) {
    setBusy(key);
    setErrors((e) => ({ ...e, [key]: null }));
    try {
      const PDFLib = await import("pdf-lib");
      const bytes = await buildContractPdf(PDFLib, loadTemplate, deal, key);
      saveFile(bytes, contractFilename(deal, key));
    } catch (err) {
      setErrors((e) => ({ ...e, [key]: `Generation failed: ${err.message}` }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Contract PDFs</h3>
      <p className="nsc-note">One PDF per selected product, with its documents merged in order.</p>
      <ul className="nsc-prices">
        {selectedProducts(deal).map((key) => {
          const warnings = contractWarnings(deal, key);
          return (
            <li key={key} className="nsc-price">
              <div className="nsc-price-row">
                <span className="nsc-price-label">{labels[key] || key}</span>
                <button type="button" className="nsa-btn primary" disabled={busy !== null} onClick={() => generate(key)}>
                  {busy === key ? "Generating…" : "Download PDF"}
                </button>
              </div>
              <small className="nsc-price-src">
                {documentsFor(key).map((d) => DOCUMENTS[d].label).join(" + ")} · {contractFilename(deal, key)}
              </small>
              {warnings.map((w) => <p key={w.id} className="nsc-flag" role="alert">{w.text}</p>)}
              {errors[key] && <p className="nsc-flag" role="alert">{errors[key]}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Buyer({ deal, set }) {
  const t = (key, label) => <TextField key={key} label={label} value={deal[key]} onChange={(v) => set({ [key]: v })} />;
  return (
    <Section title="Buyer">
      {t("buyer_name_1", "Buyer name")}
      {t("buyer_id_1", "Registration / ID number")}
      {t("buyer_marital_1", "Marital status (N/A for a company)")}
      {t("buyer_address_1", "Address")}
      {t("buyer_email_1", "Email")}
      {t("buyer_cell_1", "Cellphone")}
      {t("buyer_tax", "Tax number")}
      {t("buyer_signatory", "Signs for the buyer")}
    </Section>
  );
}
