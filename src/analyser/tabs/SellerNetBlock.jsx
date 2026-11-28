import { rand } from "../num.js";
import { sellerNet } from "../costs/sellerNet.js";
import Explainer from "../explainers/Explainer.jsx";
import "./sellerNet.css";

// What the seller nets at Kobus's price. These are the seller's costs;
// they never reduce Kobus's price. A shortfall shows as a yellow warning: the seller can choose to pay in.
export default function SellerNetBlock({ deal, price, title = "What the seller nets" }) {
  const s = sellerNet(deal, price);
  const short = s.net < 0;
  const rows = [
    ["Price", s.price, true, "neverAboveAsk"],
    ["Bond balance", -s.bondBalance, s.bondBalance > 0, null],
    ["Bond arrears", -s.bondArrears, s.bondArrears > 0, "sellerNet.bondArrears"],
    ["Bond cancellation", -s.cancellation, s.cancellation > 0, "sellerNet.bondCancellation"],
    ["Agent commission", -s.commission, s.commission > 0, "sellerNet.commission"],
    ["Rates arrears", -s.ratesArrears, s.ratesArrears > 0, "sellerNet.ratesArrears"],
    ["Levies arrears", -s.leviesArrears, s.leviesArrears > 0, "sellerNet.leviesArrears"],
  ].filter((r) => r[2]);
  return (
    <section className={"nsa-sn" + (short ? " nsa-sn-bad" : "")} aria-label={title}>
      <h3 className="nsa-sn-title">{title}<Explainer id="sellerNet" /></h3>
      <dl className="nsa-sn-rows">
        {rows.map(([label, value, , explainerId]) => (
          <div className="nsa-sn-row" key={label}>
            <dt>{label}{explainerId ? <Explainer id={explainerId} /> : null}</dt>
            <dd>{rand(value)}</dd>
          </div>
        ))}
        <div className="nsa-sn-row nsa-sn-net">
          <dt>Seller nets</dt>
          <dd>{rand(s.net)}</dd>
        </div>
      </dl>
      {short && (
        <p className="nsa-sn-short" role="note">
          Shortfall of {rand(s.shortfall)}: the seller must bring this in to cancel the bond and pay costs.
        </p>
      )}
    </section>
  );
}
