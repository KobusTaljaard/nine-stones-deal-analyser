import { rand } from "../num.js";
import { analysePartnership } from "../products/partnership.js";
import Verdict from "./Verdict.jsx";
import SellerNetBlock from "./SellerNetBlock.jsx";
import ScoreDial, { DialRow, dialProps } from "./ScoreDial.jsx";
import "./onSale.css";
import "./partnership.css";

// Property partnership tab (SPEC §6, §7; DECISIONS rounds 1–4). Calculated
// only; nothing here is editable. Verdict on top, then the Area and Condition
// dials, then every figure, whatever the verdict.
export default function PartnershipTab({ deal }) {
  const d = deal || {};
  const r = analysePartnership(d);
  return (
    <div className="nsa-stack">
      <Verdict result={r} />
      <section className="nsa-section" aria-label="Scores">
        <DialRow>
          <ScoreDial {...dialProps(d, "areaScore")} />
          <ScoreDial {...dialProps(d, "conditionScore")} />
        </DialRow>
      </section>
      <MaximumPrice r={r} />
      <Terms r={r} />
      <CashFlow r={r} />
      <CashYouNeed r={r} />
      {r.offer > 0
        ? <SellerNetBlock deal={d} price={r.offer} title="What the seller nets at your offer" />
        : null}
    </div>
  );
}

const show = (n) => (n === null || n === undefined ? "—" : rand(n));

function MaximumPrice({ r }) {
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Maximum price</h3>
      <table className="nso-costs">
        <tbody>
          <tr>
            <th scope="row">Deposit rule<small>{r.terms.rule}</small></th>
            <td>{r.marketValue > 0 ? rand(r.beforeRepairs) : "—"}</td>
          </tr>
          <tr>
            <th scope="row">Repairs<small>Ticked items on the Input tab</small></th>
            <td>{rand(-r.repairs)}</td>
          </tr>
          <tr className="total">
            <th scope="row">Maximum price<small>Rounded down to R5 000</small></th>
            <td>{show(r.maximum)}</td>
          </tr>
          {r.seller.price > 0 && (
            <tr>
              <th scope="row">Seller's {r.seller.label}</th>
              <td>{rand(r.seller.price)}</td>
            </tr>
          )}
          {r.offer !== null && r.seller.price > 0 && (
            <tr className="total">
              <th scope="row">Offer<small>Never more than the seller asks</small></th>
              <td>{rand(r.offer)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function Terms({ r }) {
  const cf = r.cashFlow;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Instalment and settlement</h3>
      <table className="nso-costs">
        <tbody>
          <tr>
            <th scope="row">Deposit<small>{Math.round(r.terms.depositPct * 100) / 100}% of market value</small></th>
            <td>{rand(r.deposit)}</td>
          </tr>
          <tr>
            <th scope="row">Financed by the seller<small>Offer − deposit</small></th>
            <td>{cf ? rand(cf.principal) : "—"}</td>
          </tr>
          <tr className="total">
            <th scope="row">Monthly instalment<small>7% a year over 30 years</small></th>
            <td>{cf ? rand(cf.instalment) : "—"}</td>
          </tr>
        </tbody>
      </table>
      <p className="nsp-note">{r.terms.settlement}.</p>
      <p className="nsp-note">
        Once paid off, you may take transfer immediately and register a bond in the seller's favour.
      </p>
    </section>
  );
}

function CashFlow({ r }) {
  const cf = r.cashFlow;
  if (!cf) {
    return (
      <section className="nsa-section">
        <h3 className="nsa-section-title">Monthly cash flow</h3>
        <p className="nso-empty">Shown once there is a market value.</p>
      </section>
    );
  }
  const short = cf.shortfall > 0;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Monthly cash flow</h3>
      <p className="nso-at">At your offer of {rand(r.offer)}</p>
      <table className="nso-costs">
        <tbody>
          {cf.lines.map((l) => (
            <tr key={l.id}>
              <th scope="row">{l.label}<small>{l.note}</small></th>
              <td>{rand(l.amount)}</td>
            </tr>
          ))}
          <tr className={"total" + (short ? " nsp-bad" : "")}>
            <th scope="row">Net cash flow</th>
            <td>{rand(cf.net)}</td>
          </tr>
          <tr>
            <th scope="row">
              Needed<small>R500 a door × {cf.doors} door{cf.doors === 1 ? "" : "s"}</small>
            </th>
            <td>{rand(cf.required)}</td>
          </tr>
        </tbody>
      </table>
      {short && (
        <p className="nsp-short" role="alert">
          {rand(cf.shortfall)} a month short of R500 a door.
        </p>
      )}
    </section>
  );
}

function CashYouNeed({ r }) {
  const c = r.cashYouNeed;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Cash you need</h3>
      <table className="nso-costs">
        <tbody>
          <tr>
            <th scope="row">Deposit</th>
            <td>{rand(c.deposit)}</td>
          </tr>
          <tr>
            <th scope="row">Recordal fee<small>Negotiated; payable within 6 months of occupation</small></th>
            <td>{rand(c.recordalFee)}</td>
          </tr>
          <tr className="total">
            <th scope="row">Total</th>
            <td>{rand(c.total)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
