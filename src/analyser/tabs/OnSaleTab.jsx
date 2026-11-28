import { rand } from "../num.js";
import { analyseOnSale } from "../products/onSale.js";
import Verdict from "./Verdict.jsx";
import SellerNetBlock from "./SellerNetBlock.jsx";
import ScoreDial, { DialRow, dialProps } from "./ScoreDial.jsx";
import { commentFor } from "../products/combination.js";
import Explainer from "../explainers/Explainer.jsx";
import { RULE_EXPLAINERS } from "../explainers/text.js";
import "./onSale.css";

// On-sale tab (SPEC §4, §7). Calculated only; nothing here is editable.
// Verdict on top, then the score gauges, then every figure, whatever the verdict.
export default function OnSaleTab({ deal }) {
  const r = analyseOnSale(deal || {});
  return (
    <div className="nsa-stack">
      <Verdict result={r} explainer="onSale.verdict" rules={RULE_EXPLAINERS.onSale} />
      <Gauges deal={deal || {}} />
      <Offers r={r} />
      <Exits r={r} />
      <AcquisitionCosts r={r} />
      {r.offer > 0
        ? <SellerNetBlock deal={deal} price={r.offer} title="What the seller nets at your offer" />
        : null}
    </div>
  );
}

// Area and Condition side by side, Occupancy smaller, and the one-line comment
// on the combination. The gauges don't disqualify (only area/occupancy 1 do,
// via the verdict); they show how low to go.
function Gauges({ deal }) {
  return (
    <section className="nsa-section" aria-label="Scores">
      <DialRow>
        <ScoreDial {...dialProps(deal, "areaScore")} explainer="scores.area" />
        <ScoreDial {...dialProps(deal, "conditionScore")} explainer="scores.condition" />
        <ScoreDial {...dialProps(deal, "occupancyScore")} size="sm" explainer="scores.occupancy" />
      </DialRow>
      <p className="nso-combo">{commentFor(deal)}<Explainer id="onSale.combination" /></p>
    </section>
  );
}

const show = (n) => (n === null || n === undefined ? "—" : rand(n));

function Offers({ r }) {
  const rows = [
    ["Fee", r.marketValue < 1_000_000 ? "R100 000 below R1m market value" : "10% of market value", r.fee, "onSale.fee"],
    ["Repairs", "Ticked items on the Input tab", r.repairs, "repairs"],
    ["Base offer", "70% ARV − fee − repairs − your acquisition costs", r.maxFromBase, "onSale.baseOffer"],
    ["Best exit less fee and costs", r.bestExit ? `${r.bestExit.label.split(" – ")[0]} − fee − your acquisition costs` : "No exit priced yet", r.maxFromExit, "onSale.exitCap"],
  ];
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Your offer</h3>
      <table className="nso-costs">
        <tbody>
          {rows.map(([label, note, amount, explainerId]) => (
            <tr key={label}>
              <th scope="row">{label}<Explainer id={explainerId} /><small>{note}</small></th>
              <td>{show(amount)}</td>
            </tr>
          ))}
          <tr className="total">
            <th scope="row">Maximum offer<Explainer id="onSale.maximumOffer" /><small>Lower of the two, rounded down to R5 000<Explainer id="rounding5k" /></small></th>
            <td>{show(r.maximumOffer)}</td>
          </tr>
          {r.seller.price > 0 && (
            <tr>
              <th scope="row">Seller's {r.seller.label}<Explainer id="sellerPrice" /></th>
              <td>{rand(r.seller.price)}</td>
            </tr>
          )}
          {r.offer !== null && r.seller.price > 0 && (
            <tr className="total">
              <th scope="row">Offer<Explainer id="neverAboveAsk" /><small>Never more than the seller asks</small></th>
              <td>{rand(r.offer)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function Exits({ r }) {
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Exits</h3>
      <ul className="nso-exits">
        {r.exits.map((e) => (
          <li key={e.id} className={r.bestExit && r.bestExit.id === e.id ? "best" : ""}>
            <div className="nso-exit-head">
              <span className="nso-exit-label">{e.label}<Explainer id={EXIT_EXPLAINERS[e.id]} /></span>
              <span className="nso-exit-price">{e.price === null ? "—" : rand(e.price)}</span>
            </div>
            <small>
              {e.price === null ? `Enter ${e.needs} to price this exit.` : e.note}
              {r.bestExit && r.bestExit.id === e.id ? " · best exit" : ""}
            </small>
            {e.region && !e.region.recognised && e.price !== null && (
              <small className="nso-bad">Region not recognised – Rest of SA yield used.<Explainer id="region" /></small>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const EXIT_EXPLAINERS = {
  retail: "onSale.exitRetail",
  landlord: "onSale.exitLandlord",
  flipper: "onSale.exitFlipper",
};

// Kobus's own transfer costs (seller → Kobus) at his offer price.
function AcquisitionCosts({ r }) {
  const c = r.costsAtOffer;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Your acquisition costs<Explainer id="costs.acquisition" /></h3>
      {c ? <CostTable price={r.offer} c={c} /> : <p className="nso-empty">Shown once there is an offer price.</p>}
    </section>
  );
}

function CostTable({ price, c }) {
  const rows = [
    ["Transfer duty", "SARS table", c.duty, "costs.transferDuty"],
    ["Conveyancing fee", "LSSA guideline, excl. VAT", c.lssa, "costs.conveyancing"],
    ["VAT on conveyancing", "15%", c.vat, "costs.vat"],
    ["Deeds Office fee", "Transfer fee", c.deeds, "costs.deedsOffice"],
    ["Lodgement", "Deeds Office, per deed", c.lodgement, "costs.lodgement"],
  ];
  return (
    <>
      <p className="nso-at">At your offer of {rand(price)}</p>
      <table className="nso-costs">
        <tbody>
          {rows.map(([label, note, amount, explainerId]) => (
            <tr key={label}>
              <th scope="row">{label}<Explainer id={explainerId} /><small>{note}</small></th>
              <td>{rand(amount)}</td>
            </tr>
          ))}
          <tr className="total">
            <th scope="row">Total</th>
            <td>{rand(c.total)}</td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
