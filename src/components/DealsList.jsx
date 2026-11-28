import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import { isConfirmed } from "../analyser/model/index.js";
import { createDeal as createNewDeal } from "../analyser/dealStore.js";
import { rand } from "../analyser/num.js";

function timeAgo(iso) {
  const d = new Date(iso);
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString("en-ZA");
}

function DealCard({ deal, onOpen }) {
  const inp = deal.inputs || {};
  return (
    <div className={`ns-kcard ${isConfirmed(inp) ? "approved" : "fresh"}`} onClick={() => onOpen(deal.id)}>
      <div>
        <div className="ns-kcard-client">Deal {deal.deal_number ?? "—"}{deal.client_name ? ` · ${deal.client_name}` : ""}</div>
        <div className="ns-kcard-addr">{inp.address || deal.property_address || "No address captured yet"}</div>
      </div>
      <div className="ns-kcard-foot">
        <div>
          <div className="ns-kcard-method">Market value</div>
          <div className="ns-kcard-mao">{inp.marketValue > 0 ? rand(inp.marketValue) : "Not valued yet"}</div>
        </div>
        <div className="ns-kcard-time">{timeAgo(deal.updated_at)}</div>
      </div>
    </div>
  );
}

function Lane({ title, count, colour, children }) {
  return (
    <div className="ns-lane">
      <div className="ns-lane-head">
        <span className="ns-dot" style={{ background: colour, width: 10, height: 10 }} />
        <span className="ns-lane-title">{title}</span>
        <span className="ns-lane-count">{count}</span>
        <span className="ns-lane-rule" />
      </div>
      {children}
    </div>
  );
}

export default function DealsList({ onOpen }) {
  const [deals, setDeals] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase
      .from("deals")
      .select("id, deal_number, client_name, property_address, inputs, updated_at, status")
      .eq("status", "active")
      .order("updated_at", { ascending: false });
    if (err) { setError(err.message); setDeals([]); return; }
    setDeals(data || []);
  }

  useEffect(() => { load(); }, []);

  async function createDeal() {
    setCreating(true);
    try { onOpen(await createNewDeal()); }
    catch (err) { setError(err.message); }
    finally { setCreating(false); }
  }

  const filtered = (deals || []).filter((d) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (d.client_name || "").toLowerCase().includes(q)
      || (d.property_address || "").toLowerCase().includes(q)
      || String(d.deal_number ?? "").includes(q);
  });

  const approved = (d) => isConfirmed(d.inputs);
  const fresh = filtered.filter((d) => !approved(d));
  const done = filtered.filter(approved);

  return (
    <div className="ns-shell">
      <div className="ns-topbar">
        <div className="ns-wrap ns-topbar-inner">
          <div className="ns-brand">
            <div className="ns-brand-mark">NS</div>
            <div>
              <div className="ns-brand-name">Nine Stones Capital</div>
              <div className="ns-brand-sub">Deal Analyser</div>
            </div>
          </div>
          <button type="button" className="ns-btn ns-btn-gold" onClick={createDeal} disabled={creating}>
            {creating ? "Creating…" : "+ New Deal"}
          </button>
        </div>
      </div>

      <div className="ns-body">
        <div className="ns-wrap">
          <input className="ns-search" type="text" placeholder="Search by deal number, client or address…"
            value={query} onChange={(e) => setQuery(e.target.value)} />

          {error && <div className="ns-banner neg">Couldn't reach the database: {error}. Check your connection and reload.</div>}

          {deals === null && !error && <div className="ns-empty">Loading deals…</div>}

          {deals !== null && filtered.length === 0 && !error && (
            <div className="ns-empty">
              {deals.length === 0 ? "No deals yet. Click “+ New Deal” to analyse your first property." : "No deals match your search."}
            </div>
          )}

          {fresh.length > 0 && (
            <Lane title="New leads — numbers not checked yet" count={fresh.length} colour="var(--fresh)">
              <div className="ns-grid">
                {fresh.map((d) => <DealCard key={d.id} deal={d} onOpen={onOpen} />)}
              </div>
            </Lane>
          )}

          {done.length > 0 && (
            <Lane title="Analysed & approved" count={done.length} colour="var(--pos)">
              <div className="ns-grid">
                {done.map((d) => <DealCard key={d.id} deal={d} onOpen={onOpen} />)}
              </div>
            </Lane>
          )}
        </div>
      </div>
    </div>
  );
}
