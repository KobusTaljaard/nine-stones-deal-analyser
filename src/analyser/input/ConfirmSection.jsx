// Bottom of the Input tab: product selector, "Confirm details are correct" (= approval)
// and the Danger Zone delete-deal (SPEC §2, DECISIONS "Scope").
import { useState } from "react";
import "./confirm.css";
import { Section, MoneyField } from "../fields.jsx";
import { PRODUCT_TABS } from "../tabs/index.js";
import { deleteDeal } from "../dealStore.js";
import {
  isProductSelected, agreedPrice, dealName, toggleProduct, setAgreedPrice, confirmPatch, unconfirmPatch,
} from "../model/products.js";

function formatWhen(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" });
}

export default function ConfirmSection({ deal, set, dealId, dealNumber, onDeleted }) {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Section title="Products">
        <div className="nsa-products">
          {PRODUCT_TABS.map((p) => {
            const on = isProductSelected(deal, p.key);
            return (
              <div key={p.key} className={`nsa-product${on ? " on" : ""}`}>
                <label className="nsa-product-pick">
                  <input type="checkbox" checked={on} onChange={() => set(toggleProduct(deal, p.key))} />
                  <span>{p.label}</span>
                </label>
                {on && (
                  <MoneyField label="Agreed price" hint="Leave blank until a price is agreed."
                    value={agreedPrice(deal, p.key)}
                    onChange={(v) => set(setAgreedPrice(deal, p.key, v))} />
                )}
              </div>
            );
          })}
        </div>
        {!deal.selectedProducts?.length && (
          <p className="nsa-note">Pick one or more products. Only selected products get a tab.</p>
        )}
      </Section>

      <Section title="Confirm">
        {deal.confirmed ? (
          <div className="nsa-confirmed">
            <span className="nsa-confirmed-badge">✓ Details confirmed</span>
            {formatWhen(deal.confirmedAt) && <span className="nsa-note">on {formatWhen(deal.confirmedAt)}</span>}
            <button type="button" className="nsa-btn ghost" onClick={() => set(unconfirmPatch())}>Un-confirm</button>
          </div>
        ) : (
          <div className="nsa-confirmed">
            <button type="button" className="nsa-btn primary" onClick={() => set(confirmPatch())}>
              Confirm details are correct
            </button>
            <span className="nsa-note">Confirming approves the deal and moves its card to the approved lane.</span>
          </div>
        )}
      </Section>

      <section className="nsa-section nsa-danger">
        <h2 className="nsa-section-title">Danger zone</h2>
        <div className="nsa-confirmed">
          <button type="button" className="nsa-btn bad" onClick={() => setAsking(true)}>Delete deal</button>
          <span className="nsa-note">Removes this deal for good. This can't be undone.</span>
        </div>
      </section>

      {asking && (
        <DeleteDialog name={dealName(dealNumber, deal.address)} confirmWord={String(dealNumber ?? "DELETE")}
          onCancel={() => setAsking(false)}
          onDelete={async () => { await deleteDeal(dealId); onDeleted?.(); }} />
      )}
    </>
  );
}

function DeleteDialog({ name, confirmWord, onCancel, onDelete }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ok = typed.trim() === confirmWord && !busy;

  const go = async () => {
    if (!ok) return;
    setBusy(true); setError(null);
    try { await onDelete(); } catch (e) { setError(e?.message || "Delete failed"); setBusy(false); }
  };

  return (
    <div className="nsa-modal-back" onClick={busy ? undefined : onCancel}>
      <div className="nsa-modal" role="dialog" aria-modal="true" aria-labelledby="nsa-del-title"
        onClick={(e) => e.stopPropagation()}>
        <h3 id="nsa-del-title" className="nsa-modal-title">Delete {name}?</h3>
        <p className="nsa-modal-body">This permanently removes the deal and everything entered for it.</p>
        <label className="nsa-field">
          <span className="nsa-label">Type <b>{confirmWord}</b> to confirm</span>
          <input className="nsa-input" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") go(); if (e.key === "Escape" && !busy) onCancel(); }} />
        </label>
        {error && <p className="nsa-modal-error">{error}</p>}
        <div className="nsa-modal-actions">
          <button type="button" className="nsa-btn ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="nsa-btn bad solid" onClick={go} disabled={!ok}>
            {busy ? "Deleting…" : "Delete deal"}
          </button>
        </div>
      </div>
    </div>
  );
}
