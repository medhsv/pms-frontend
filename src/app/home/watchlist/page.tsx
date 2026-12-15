"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AssetInsightOut, AssetSearchResult, WatchlistItemOut } from "@/lib/types";

const card: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", gap: 16 };
const input: React.CSSProperties = { height: 42, boxSizing: "border-box", padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--field)", color: "var(--fg)", font: "inherit", fontSize: 14, outline: "none" };
const primaryBtn: React.CSSProperties = { height: 42, padding: "0 16px", border: 0, borderRadius: 10, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer" };
const ghostBtn: React.CSSProperties = { height: 36, padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--panel)", color: "var(--fg)", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };

const SENTIMENT_LABEL: Record<string, string> = {
  BULLISH_CATALYST: "Bullish catalyst",
  EARNINGS_WATCH: "Earnings watch",
  RISK_ALERT: "Risk alert",
  NOISE: "Noise",
};
const SENTIMENT_COLOR: Record<string, string> = {
  BULLISH_CATALYST: "var(--up)",
  EARNINGS_WATCH: "var(--accent)",
  RISK_ALERT: "var(--down)",
  NOISE: "var(--muted)",
};

export default function WatchlistPage() {
  const [items, setItems] = useState<WatchlistItemOut[]>([]);
  const [insights, setInsights] = useState<AssetInsightOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);

  const reload = () => {
    setLoading(true);
    Promise.all([
      api.get<WatchlistItemOut[]>("/v1/watchlist"),
      api.get<AssetInsightOut[]>("/v1/intelligence/insights-feed"),
    ])
      .then(([w, i]) => {
        setItems(w);
        setInsights(i);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  const insightByAsset = useMemo(() => {
    const m = new Map<string, AssetInsightOut>();
    for (const i of insights) m.set(i.asset_id, i);
    return m;
  }, [insights]);

  const remove = async (id: string) => {
    await api.delete(`/v1/watchlist/${id}`);
    reload();
  };

  return (
    <div className="pf-body" style={{ width: "100%", flex: 1, padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", gap: 24 }}>
      <div style={{ flex: "999 1 480px", minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <h1 className="font-display" style={{ margin: "0 0 4px", fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>Watchlist</h1>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>Track assets you don&apos;t own yet — same price and AI news treatment as your holdings.</p>
          </div>
          <button type="button" style={primaryBtn} onClick={() => setPanelOpen(true)}>Add to watchlist</button>
        </div>

        {loading ? (
          <p style={{ color: "var(--muted)" }}>Loading…</p>
        ) : items.length === 0 ? (
          <div style={{ ...card, alignItems: "center", textAlign: "center", padding: 48 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>Nothing on your watchlist yet</span>
            <span style={{ color: "var(--muted)", fontSize: 14, maxWidth: "50ch" }}>
              Add a stock, ETF or mutual fund you&apos;re researching but don&apos;t hold — it&apos;ll get the same nightly price and news treatment as your real holdings.
            </span>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {items.map((it) => {
              const insight = insightByAsset.get(it.asset_id);
              return (
                <div key={it.id} style={card}>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <span style={{ fontSize: 16, fontWeight: 600 }}>{it.asset_name}</span>
                      <span style={{ marginLeft: 8, fontSize: 12, color: "var(--muted)" }}>{it.asset_type.replace("_", " ")}</span>
                      {it.notes && <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13 }}>{it.notes}</p>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span className="pf-num font-display" style={{ fontSize: 20, fontWeight: 600 }}>
                        {it.current_price ? "₹" + Number(it.current_price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}
                      </span>
                      <button type="button" style={ghostBtn} onClick={() => remove(it.id)}>Remove</button>
                    </div>
                  </div>
                  {insight ? (
                    <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {insight.sentiment_tag && (
                          <span style={{ fontSize: 12, fontWeight: 700, color: SENTIMENT_COLOR[insight.sentiment_tag] || "var(--muted)" }}>
                            {SENTIMENT_LABEL[insight.sentiment_tag] || insight.sentiment_tag}
                          </span>
                        )}
                        <span style={{ fontSize: 12, color: "var(--muted)" }}>Updated {new Date(insight.generated_at).toLocaleDateString("en-IN")}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 14 }}>{insight.summary}</p>
                      {insight.similar_assets.length > 0 && (
                        <span style={{ fontSize: 13, color: "var(--muted)" }}>
                          Similar: {insight.similar_assets.map((s) => (s as { name?: string }).name).filter(Boolean).join(", ")}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p style={{ margin: 0, color: "var(--muted)", fontSize: 13, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
                      No AI insight yet — generated the first night there&apos;s fresh news for this asset.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {panelOpen && (
        <aside className="pf-slide" style={{ flex: "1 1 340px", maxWidth: 440, background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 16, height: "fit-content" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Add to watchlist</h2>
            <button type="button" className="pf-close" aria-label="Close" onClick={() => setPanelOpen(false)} style={{ width: 32, height: 32, borderRadius: 10, border: 0, background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 18 }}>×</button>
          </div>
          <AddWatchlistForm onDone={() => { setPanelOpen(false); reload(); }} />
        </aside>
      )}
    </div>
  );
}

function AddWatchlistForm({ onDone }: { onDone: () => void }) {
  const [kind, setKind] = useState<"mf" | "equity">("mf");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetSearchResult[]>([]);
  const [ticker, setTicker] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const search = async () => {
    if (!query.trim()) return;
    const r = await api.get<AssetSearchResult[]>(`/v1/assets/mf-search?q=${encodeURIComponent(query.trim())}`);
    setResults(r.slice(0, 8));
  };

  const addMfScheme = async (s: AssetSearchResult) => {
    setSaving(true);
    setError("");
    try {
      const asset = await api.post<{ id: string }>("/v1/assets/mf-upsert", { scheme_code: s.scheme_code, scheme_name: s.scheme_name });
      await api.post("/v1/watchlist", { asset_id: asset.id, notes: notes.trim() || null });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to add to watchlist");
    } finally {
      setSaving(false);
    }
  };

  const addEquity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker.trim()) {
      setError("Enter a ticker symbol.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const asset = await api.post<{ id: string }>("/v1/assets/equity-upsert", { ticker: ticker.trim().toUpperCase(), name: ticker.trim().toUpperCase(), asset_type: "EQUITY" });
      await api.post("/v1/watchlist", { asset_id: asset.id, notes: notes.trim() || null });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to add to watchlist");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div role="tablist" style={{ display: "flex", gap: 4, background: "var(--seg)", borderRadius: 12, padding: 4 }}>
        {(["mf", "equity"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className="pf-method"
            style={{ flex: 1, height: 34, border: 0, borderRadius: 9, cursor: "pointer", font: "inherit", fontSize: 13, fontWeight: 600, background: kind === k ? "var(--card)" : "transparent", color: kind === k ? "var(--fg)" : "var(--muted)" }}
          >
            {k === "mf" ? "Mutual fund" : "Stock / ETF"}
          </button>
        ))}
      </div>

      {kind === "mf" ? (
        <>
          <div style={{ display: "flex", gap: 8 }}>
            <input style={{ ...input, flex: 1 }} placeholder="Search scheme name" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
            <button type="button" style={ghostBtn} onClick={search}>Search</button>
          </div>
          {results.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 220, overflowY: "auto" }}>
              {results.map((r) => (
                <button key={r.scheme_code} type="button" style={{ ...ghostBtn, textAlign: "left", height: "auto", padding: "8px 12px" }} onClick={() => addMfScheme(r)} disabled={saving}>
                  {r.scheme_name}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <form onSubmit={addEquity} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <input style={input} placeholder="Symbol (e.g. RELIANCE)" value={ticker} onChange={(e) => setTicker(e.target.value)} />
          <input style={input} placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Adding…" : "Add"}</button>
        </form>
      )}
      {kind === "mf" && <input style={input} placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />}
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
    </div>
  );
}
