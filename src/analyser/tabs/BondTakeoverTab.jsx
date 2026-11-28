import { rand } from "../num.js";
import { analyseBondTakeover, BAND_SCALE } from "../products/bondTakeover.js";
import Verdict, { formatPct } from "./Verdict.jsx";
import SellerNetBlock from "./SellerNetBlock.jsx";
import TenantBuyerExit from "./TenantBuyerExit.jsx";
import ScoreDial, { DialRow, dialProps } from "./ScoreDial.jsx";
import Explainer from "../explainers/Explainer.jsx";
import { RULE_EXPLAINERS } from "../explainers/text.js";
import "./onSale.css";
import "./bondTakeover.css";

// Bond takeover tab (SPEC §5, §7). Calculated only; nothing here is editable.
// Verdict on top, then the gauges, then every figure, whatever the verdict.
// No transfer costs on this tab (DECISIONS round 2): the recordal fee is
// Kobus's cost instead, under "Cash you need".
export default function BondTakeoverTab({ deal }) {
  const d = deal || {};
  const r = analyseBondTakeover(d);
  return (
    <div className="nsa-stack">
      <Verdict result={r} explainer="bondTakeover.verdict" rules={RULE_EXPLAINERS.bondTakeover} />
      <Gauges deal={d} />
      <Instalment r={r} />
      <PriceChecks r={r} />
      <MaximumOffer r={r} />
      <CashYouNeed r={r} />
      <PriceVsOwed r={r} />
      {r.offer > 0
        ? <SellerNetBlock deal={d} price={r.offer} title="What the seller nets at your offer" />
        : null}
      <TenantBuyerExit deal={d} />
    </div>
  );
}

const show = (n) => (n === null || n === undefined ? "—" : rand(n));

// Area = depth of the rental and tenant-buyer pool; Condition = how much work
// (a rent-ready budget, taken off the price as repairs).
function Gauges({ deal }) {
  const area = dialProps(deal, "areaScore");
  const condition = dialProps(deal, "conditionScore");
  return (
    <section className="nsa-section" aria-label="Scores">
      <DialRow>
        <ScoreDial {...area} caption={area.caption ? `${area.caption} · depth of the rental and tenant-buyer pool` : "Depth of the rental and tenant-buyer pool"} explainer="bondTakeover.area" />
        <ScoreDial {...condition} explainer="bondTakeover.condition" />
        <ScoreDial {...dialProps(deal, "occupancyScore")} size="sm" explainer="scores.occupancy" />
      </DialRow>
    </section>
  );
}

const TONE_WORD = { green: "Green", amber: "Yellow", red: "Red" };

function Instalment({ r }) {
  const c = r.instalment;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Instalment vs rent<Explainer id="bondTakeover.instalmentVsRent" /></h3>
      {c ? (
        <>
          <table className="nso-costs">
            <tbody>
              <tr><th scope="row">Bond instalment<small>Monthly, taken over as is</small></th><td>{rand(c.instalment)}</td></tr>
              <tr><th scope="row">Rent midpoint<Explainer id="rentMidpoint" /><small>An ordinary tenant must cover it if the tenant-buyer leaves</small></th><td>{rand(c.midpoint)}</td></tr>
            </tbody>
          </table>
          <p className={`nsb-chip nsb-tone-${c.tone}`}>
            <strong>{TONE_WORD[c.tone]}</strong>{" "}
            {c.over === 0
              ? "– instalment equals the rent midpoint"
              : `– instalment ${formatPct(Math.abs(c.pct))} ${c.over > 0 ? "above" : "below"} the rent midpoint`}
          </p>
          <small className="nsb-note">Green at or below the midpoint, yellow up to 20% above, red beyond. A lower price doesn't change this.</small>
        </>
      ) : (
        <p className="nso-empty">Enter the bond instalment and the rent range.</p>
      )}
    </section>
  );
}

function PriceChecks({ r }) {
  const p = r.priceVsMarket;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Price checks</h3>
      {p ? (
        <p className={`nsb-chip nsb-tone-${p.ok ? "green" : "red"}`}>
          <strong>{p.ok ? "Within 90%" : "Above 90%"}</strong>{" "}
          – the seller's {r.seller.label} is {formatPct(p.pct)} of market value (cap {rand(p.cap)})
          <Explainer id="bondTakeover.priceVsMarket" />
        </p>
      ) : (
        <p className="nso-empty">Enter market value and the asking price.</p>
      )}
      {r.band ? <BandBar band={r.band} /> : null}
    </section>
  );
}

// A horizontal bar of the price band, R300k to R2.3m, with a marker at
// Kobus's price (clamped to the ends).
function BandBar({ band }) {
  const z = band.zone;
  return (
    <figure className="nsb-band">
      <figcaption className="nsb-band-cap">
        Your price {rand(band.price)}: <span className={`nsb-tone-text nsb-tone-${z.tone}`}>{z.label}</span>
        <Explainer id="bondTakeover.priceBand" />
      </figcaption>
      <div className="nsb-band-bar" role="img" aria-label={`Price band: ${rand(band.price)}, ${z.label}`}>
        {band.segments.map((s) => (
          <span
            key={s.id}
            className={`nsb-band-seg nsb-bg-${s.tone}${s.id === "over" ? " nsb-band-over" : ""}${s.id === z.id ? " on" : ""}`}
            style={{ left: `${s.left}%`, width: `${s.width}%` }}
            title={s.label}
          />
        ))}
        <span className="nsb-band-marker" style={{ left: `${band.markerPct}%` }} />
      </div>
      <div className="nsb-band-ticks" aria-hidden="true">
        <span style={{ left: "0%" }}>{rand(BAND_SCALE.min / 1000)}k</span>
        <span style={{ left: `${band.segments.find((s) => s.id === "ideal").left}%` }}>R750k</span>
        <span style={{ left: `${band.segments.find((s) => s.id === "over").left}%` }}>R2m</span>
      </div>
    </figure>
  );
}

function MaximumOffer({ r }) {
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Your offer</h3>
      <table className="nso-costs">
        <tbody>
          <tr><th scope="row">90% of market value<Explainer id="bondTakeover.priceVsMarket" /></th><td>{show(r.mvCap)}</td></tr>
          <tr><th scope="row">Repairs<Explainer id="repairs" /><small>Ticked items on the Input tab</small></th><td>{r.repairs > 0 ? rand(-r.repairs) : rand(0)}</td></tr>
          <tr className="total">
            <th scope="row">Maximum offer<Explainer id="bondTakeover.maximumOffer" /><small>90% of market value − repairs, rounded down to R5 000<Explainer id="rounding5k" /></small></th>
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

// Cash you need = agreed deposit + recordal fee (Kobus, 2026-11-28). The
// balance is paid by instalments.
function CashYouNeed({ r }) {
  const c = r.cash;
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Cash you need<Explainer id="bondTakeover.cashYouNeed" /></h3>
      {c ? (
        <>
          <p className="nso-at">At your offer of {rand(c.price)}</p>
          <table className="nso-costs">
            <tbody>
              <tr>
                <th scope="row">Deposit<Explainer id="bondTakeover.deposit" /><small>Agreed with the seller (Input tab). Aim for R0; covers arrears, moving costs or other debt as agreed</small></th>
                <td>{rand(c.deposit)}</td>
              </tr>
              <tr><th scope="row">Recordal fee<Explainer id="recordalFee" /><small>Negotiated, payable within 6 months of occupation</small></th><td>{rand(c.recordalFee)}</td></tr>
              <tr className="total"><th scope="row">Cash you need</th><td>{rand(c.total)}</td></tr>
              <tr>
                <th scope="row">Balance paid by instalments<Explainer id="bondTakeover.balance" /><small>Price − deposit</small></th>
                <td>{rand(c.balance)}</td>
              </tr>
            </tbody>
          </table>
          <small className="nsb-note">No transfer costs on a bond takeover. The deposit and the recordal fee don't change the maximum offer or the Yes/No.</small>
        </>
      ) : (
        <p className="nso-empty">Shown once there is an offer price.</p>
      )}
    </section>
  );
}

// Price against everything owed on the property, each arrears type on its
// own line. A shortfall is the seller's issue: a yellow warning, not a No.
function PriceVsOwed({ r }) {
  const c = r.cash;
  if (!c) return null;
  const short = c.shortfall > 0;
  const lines = [
    ["Bond balance", c.bondBalance, true],
    ["Bond arrears", c.bondArrears, c.bondArrears > 0],
    ["Rates arrears", c.ratesArrears, c.ratesArrears > 0],
    ["Levies arrears", c.leviesArrears, c.leviesArrears > 0],
  ].filter((l) => l[2]);
  return (
    <section className={"nsa-section" + (short ? " nsb-short-box" : "")}>
      <h3 className="nsa-section-title">Price vs bond and arrears<Explainer id="bondTakeover.priceVsOwed" /></h3>
      <table className="nso-costs">
        <tbody>
          <tr><th scope="row">Your price</th><td>{rand(c.price)}</td></tr>
          {lines.map(([label, value]) => (
            <tr key={label}><th scope="row">{label}</th><td>{rand(-value)}</td></tr>
          ))}
          <tr className="total">
            <th scope="row">Price less bond and arrears</th>
            <td className={short ? "nsb-warn-text" : ""}>{rand(c.equity)}</td>
          </tr>
        </tbody>
      </table>
      {short && (
        <p className="nsb-short" role="note">
          Shortfall of {rand(c.shortfall)}: your price is below the bond balance plus arrears. This is the
          seller's issue, not a No: the seller can pay it in, or part of the arrears can be cleared from the
          agreed deposit. Don't raise your price to cover it.
        </p>
      )}
    </section>
  );
}
