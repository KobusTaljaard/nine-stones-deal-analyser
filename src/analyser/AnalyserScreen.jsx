// The rebuilt Deal Analyser: one Input tab, one tab per product, then Contracts
// (only once a product is selected).
import { useEffect, useRef, useState } from "react";
import "./analyser.css";
import { loadDeal, saveDeal } from "./dealStore.js";
import InputTab from "./input/InputTab.jsx";
import { visibleProductTabs } from "./tabs/index.js";
import ContractsTab from "./contract/ContractsTab.jsx";

const SAVE_DELAY_MS = 700;

export default function AnalyserScreen({ dealId, onBack, onDeleted }) {
  const [loaded, setLoaded] = useState(null);
  const [deal, setDeal] = useState(null);
  const [tab, setTab] = useState("input");
  const [saveState, setSaveState] = useState("saved");
  const [error, setError] = useState(null);
  const dirty = useRef(false);

  useEffect(() => {
    loadDeal(dealId).then((r) => { setLoaded(r); setDeal(r.deal); }).catch((e) => setError(e.message));
  }, [dealId]);

  useEffect(() => {
    if (!deal || !dirty.current) return;
    setSaveState("saving");
    const t = setTimeout(() => {
      saveDeal(dealId, deal).then(() => setSaveState("saved")).catch(() => setSaveState("error"));
    }, SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [deal, dealId]);

  const set = (patch) => { dirty.current = true; setDeal((d) => ({ ...d, ...patch })); };

  if (error) return <div className="nsa"><div className="nsa-wrap nsa-error">Couldn't load this deal: {error}</div></div>;
  if (!deal) return <div className="nsa"><div className="nsa-wrap nsa-placeholder">Loading deal…</div></div>;

  const products = visibleProductTabs(deal);
  const active = products.find((p) => p.key === tab);
  const showContracts = products.length > 0;
  const ctx = { deal, set, dealId, dealNumber: loaded.dealNumber, onDeleted };

  return (
    <div className="nsa">
      <header className="nsa-top">
        <div className="nsa-wrap nsa-top-inner">
          <button className="nsa-back" onClick={onBack}>← Deals</button>
          <div className="nsa-title">
            <span className="nsa-dealno">Deal {loaded.dealNumber ?? "—"}</span>
            <span className="nsa-addr">{deal.address || "No address yet"}</span>
          </div>
          <span className={`nsa-save ${saveState}`}>
            {saveState === "saving" ? "Saving…" : saveState === "error" ? "Not saved" : "Saved"}
          </span>
        </div>
        <nav className="nsa-wrap nsa-tabs">
          <button className={tab === "input" ? "on" : ""} onClick={() => setTab("input")}>Input</button>
          {products.map((p) => (
            <button key={p.key} className={tab === p.key ? "on" : ""} onClick={() => setTab(p.key)}>{p.label}</button>
          ))}
          {showContracts && <button className={tab === "contracts" ? "on" : ""} onClick={() => setTab("contracts")}>Contracts</button>}
        </nav>
      </header>
      <main className="nsa-wrap nsa-body">
        {tab === "contracts" && showContracts ? <ContractsTab {...ctx} />
          : tab === "input" || !active ? <InputTab {...ctx} /> : <active.Component {...ctx} />}
      </main>
    </div>
  );
}
