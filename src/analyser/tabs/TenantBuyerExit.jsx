import { rand } from "../num.js";
import { analyseTenantBuyer } from "../products/tenantBuyer.js";
import Explainer from "../explainers/Explainer.jsx";
import "./tenantBuyer.css";

// "Exit – tenant buyer" section of the Bond takeover tab (#13). Read-only.
const pct = (f) => `${(f * 100).toLocaleString("en-ZA", { maximumFractionDigits: 1 })}%`;

function joinMissing(list) {
  if (list.length <= 1) return list.join("");
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

export default function TenantBuyerExit({ deal }) {
  const r = analyseTenantBuyer(deal);
  return (
    <section className="nsa-section nst-exit">
      <h3 className="nsa-section-title">Exit – tenant buyer</h3>
      {r.missing.length > 0 && (
        <p className="nso-empty nst-missing">Enter the {joinMissing(r.missing)} to see the full exit.</p>
      )}

      {r.price !== null && (
        <>
          <table className="nso-costs">
            <tbody>
              <tr className="total">
                <th scope="row">Tenant-buyer price<Explainer id="tenantBuyer.price" /><small>Market value, fixed for the lease</small></th>
                <td>{rand(r.price)}</td>
              </tr>
            </tbody>
          </table>

          <h4 className="nst-sub">Option fee by term<Explainer id="tenantBuyer.optionFee" /></h4>
          <div className="nst-scroll">
            <table className="nst-grid">
              <thead>
                <tr><th scope="col">Term</th><th scope="col">Option fee</th><th scope="col">Amount</th><th scope="col">Balance on purchase</th></tr>
              </thead>
              <tbody>
                {r.optionFees.map((f) => (
                  <tr key={f.term}>
                    <th scope="row">{f.term} {f.term === 1 ? "year" : "years"}</th>
                    <td>{pct(f.pct)}</td>
                    <td>{rand(f.fee)}</td>
                    <td>{rand(f.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <small className="nsb-note">Not refundable. Comes off the price when the tenant-buyer buys.</small>
        </>
      )}

      {r.years && (
        <>
          <h4 className="nst-sub">Your monthly cash flow<Explainer id="tenantBuyer.cashFlow" /></h4>
          <div className="nst-scroll">
            <table className="nst-grid">
              <thead>
                <tr>
                  <th scope="col">Per month</th>
                  {r.years.map((y) => <th scope="col" key={y.year}>Year {y.year}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Tenant-buyer rent<Explainer id="tenantBuyer.rent" /></th>{r.years.map((y) => <td key={y.year}>{rand(y.rent)}</td>)}</tr>
                <tr><th scope="row">Bond instalment</th>{r.years.map((y) => <td key={y.year}>{rand(-y.instalment)}</td>)}</tr>
                <tr><th scope="row">Maintenance 5%</th>{r.years.map((y) => <td key={y.year}>{rand(-y.maintenance)}</td>)}</tr>
                <tr><th scope="row">Vacancy 5%</th>{r.years.map((y) => <td key={y.year}>{rand(-y.vacancy)}</td>)}</tr>
                <tr className="total">
                  <th scope="row">Cash flow</th>
                  {r.years.map((y) => <td key={y.year} className={y.negative ? "nso-bad" : ""}>{rand(y.cashFlow)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <small className="nsb-note">
            Tenant-buyer rent starts halfway between the rent midpoint and the top of the range and rises 7% a year.
            Maintenance and vacancy are 5% each of the tenant-buyer rent. The tenant-buyer pays rates, levies and insurance.
          </small>
        </>
      )}
    </section>
  );
}
