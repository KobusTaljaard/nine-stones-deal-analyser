import { toNum, rand } from "../num.js";
import { acquisitionCosts } from "../costs/acquisition.js";
import "./onSale.css";

// On-sale tab. Calculated only; nothing here is editable.
export default function OnSaleTab({ deal }) {
  return (
    <div className="nsa-stack">
      <AcquisitionCosts price={toNum(deal.askingPrice)} />
    </div>
  );
}

// Kobus's own transfer costs (seller → Kobus) at the seller's asking price.
function AcquisitionCosts({ price }) {
  return (
    <section className="nsa-section">
      <h3 className="nsa-section-title">Your acquisition costs</h3>
      {price > 0
        ? <CostTable price={price} />
        : <p className="nso-empty">Enter the asking price on the Input tab.</p>}
    </section>
  );
}

function CostTable({ price }) {
  const c = acquisitionCosts(price);
  const rows = [
    ["Transfer duty", "SARS table", c.duty],
    ["Conveyancing fee", "LSSA guideline, excl. VAT", c.lssa],
    ["VAT on conveyancing", "15%", c.vat],
    ["Deeds Office fee", "Transfer fee", c.deeds],
    ["Lodgement", "Deeds Office, per deed", c.lodgement],
  ];
  return (
    <>
      <p className="nso-at">At the seller's asking price of {rand(price)}</p>
      <table className="nso-costs">
        <tbody>
          {rows.map(([label, note, amount]) => (
            <tr key={label}>
              <th scope="row">{label}<small>{note}</small></th>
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
