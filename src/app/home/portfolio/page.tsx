"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { DraftReviewTable } from "@/components/portfolio/DraftReviewTable";
import { PortfolioSidebar } from "@/components/portfolio/Sidebar";
import { ASSET_CLASS_GROUPS, ASSET_CLASSES, classForAssetType, classForNetWorthAssetClass, type AssetClassKey } from "@/components/portfolio/classes";
import type { AccountOut, AssetSearchResult, BrokerCsvMappingOut, NetWorthAssetOut, OverlapPairOut, PortfolioAnalyticsOut, PreviewResponse, SipScheduleOut, TransactionOut } from "@/lib/types";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
const pct = (n: number) => `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;
const card: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", gap: 16 };
const input: React.CSSProperties = { height: 42, boxSizing: "border-box", padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--field)", color: "var(--fg)", font: "inherit", fontSize: 14, outline: "none" };
const primaryBtn: React.CSSProperties = { height: 42, padding: "0 16px", border: 0, borderRadius: 10, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer" };
const ghostBtn: React.CSSProperties = { height: 36, padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--panel)", color: "var(--fg)", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };

type Holding = { assetId: string; name: string; units: number; invested: number; approx: boolean; count: number; currentValue: number | null; xirr: number | null };

export default function PortfolioPage() {
  const [accounts, setAccounts] = useState<AccountOut[]>([]);
  const [transactions, setTransactions] = useState<TransactionOut[]>([]);
  const [sips, setSips] = useState<SipScheduleOut[]>([]);
  const [analytics, setAnalytics] = useState<PortfolioAnalyticsOut | null>(null);
  const [netWorthAssets, setNetWorthAssets] = useState<NetWorthAssetOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AssetClassKey | "all">("all");
  const [panelOpen, setPanelOpen] = useState(false);

  const reload = () => {
    setLoading(true);
    Promise.all([
      api.get<AccountOut[]>("/v1/accounts"),
      api.get<TransactionOut[]>("/v1/transactions"),
      api.get<SipScheduleOut[]>("/v1/sip-schedules"),
      api.get<PortfolioAnalyticsOut>("/v1/analytics/portfolio"),
      api.get<NetWorthAssetOut[]>("/v1/net-worth-assets"),
    ])
      .then(([a, t, s, an, nw]) => {
        setAccounts(a);
        setTransactions(t);
        setSips(s);
        setAnalytics(an);
        setNetWorthAssets(nw);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  const byAssetAnalytics = useMemo(() => {
    const m = new Map<string, { currentValue: number | null; xirr: number | null }>();
    for (const h of analytics?.holdings || []) {
      m.set(h.asset_id, { currentValue: h.current_value == null ? null : Number(h.current_value), xirr: h.xirr });
    }
    return m;
  }, [analytics]);

  const totals = useMemo(() => {
    const t = {} as Record<AssetClassKey, number>;
    (Object.keys(ASSET_CLASSES) as AssetClassKey[]).forEach((k) => (t[k] = 0));
    // One entry per asset — current value where priced, net invested amount
    // as a fallback for anything the EOD job hasn't priced yet.
    const invested = new Map<string, number>();
    const assetClass = new Map<string, AssetClassKey>();
    for (const txn of transactions) {
      const cls = classForAssetType(txn.asset_type);
      if (!cls) continue;
      assetClass.set(txn.asset_id, cls);
      const amt = Number(txn.amount) * (txn.txn_type === "BUY" ? 1 : -1);
      invested.set(txn.asset_id, (invested.get(txn.asset_id) || 0) + amt);
    }
    for (const [assetId, cls] of assetClass) {
      const priced = byAssetAnalytics.get(assetId)?.currentValue;
      t[cls] += priced ?? invested.get(assetId) ?? 0;
    }
    for (const item of netWorthAssets) {
      const cls = classForNetWorthAssetClass(item.asset_class);
      if (cls) t[cls] += Number(item.current_value);
    }
    return t;
  }, [transactions, byAssetAnalytics, netWorthAssets]);

  const netWorthEntriesForClass = (key: AssetClassKey): NetWorthAssetOut[] => {
    const allowed = new Set(ASSET_CLASSES[key].netWorthClasses.map((c) => c.value));
    return netWorthAssets.filter((a) => allowed.has(a.asset_class));
  };

  const holdingsForClass = (key: AssetClassKey): Holding[] => {
    const meta = ASSET_CLASSES[key];
    const byAsset = new Map<string, Holding>();
    for (const txn of transactions) {
      if (!txn.asset_type || !meta.assetTypes.includes(txn.asset_type)) continue;
      const sign = txn.txn_type === "BUY" ? 1 : -1;
      const row = byAsset.get(txn.asset_id) || { assetId: txn.asset_id, name: txn.asset_name || "Unknown", units: 0, invested: 0, approx: false, count: 0, currentValue: null, xirr: null };
      row.units += sign * Number(txn.units);
      row.invested += sign * Number(txn.amount);
      row.approx = row.approx || txn.is_approximate || false;
      row.count += 1;
      byAsset.set(txn.asset_id, row);
    }
    for (const row of byAsset.values()) {
      const info = byAssetAnalytics.get(row.assetId);
      row.currentValue = info?.currentValue ?? null;
      row.xirr = info?.xirr ?? null;
    }
    return [...byAsset.values()].filter((r) => Math.abs(r.units) > 0.0001 || r.invested !== 0);
  };

  // sip_schedules only ever targets mutual fund assets today (the SIP form only
  // searches MF schemes), so no asset_type filter is needed here yet.
  const sipsForClass = (key: AssetClassKey) => (key === "mf" ? sips : []);

  return (
    <div className="pf-body" style={{ width: "100%", flex: 1, boxSizing: "border-box", display: "flex", flexWrap: "wrap" }}>
      <PortfolioSidebar totals={totals} selected={selected} onSelect={(k) => { setSelected(k); setPanelOpen(false); }} />

      <div className="pf-main" style={{ flex: "999 1 560px", padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 24, minWidth: 0 }}>
        {selected === "all" ? (
          <AllAssetsView totals={totals} onSelect={setSelected} />
        ) : ASSET_CLASSES[selected].kind === "net_worth" ? (
          <NetWorthClassView
            classKey={selected}
            entries={netWorthEntriesForClass(selected)}
            loading={loading}
            panelOpen={panelOpen}
            onOpenPanel={() => setPanelOpen(true)}
            onClosePanel={() => setPanelOpen(false)}
            onChanged={reload}
          />
        ) : (
          <ClassView
            classKey={selected}
            holdings={holdingsForClass(selected)}
            sips={sipsForClass(selected)}
            total={totals[selected]}
            loading={loading}
            accounts={accounts}
            panelOpen={panelOpen}
            onOpenPanel={() => setPanelOpen(true)}
            onClosePanel={() => setPanelOpen(false)}
            onChanged={reload}
          />
        )}
      </div>
    </div>
  );
}

// ---- All assets overview ---------------------------------------------------

function AllAssetsView({ totals, onSelect }: { totals: Record<AssetClassKey, number>; onSelect: (k: AssetClassKey) => void }) {
  const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0);
  return (
    <>
      <div>
        <h1 className="font-display" style={{ margin: 0, fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>Portfolio Manager</h1>
        <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 14 }}>
          {inr(grandTotal)} invested across every asset class you track here.
        </p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {ASSET_CLASS_GROUPS.flatMap((g) => g.classes).map((key) => {
          const meta = ASSET_CLASSES[key];
          const value = totals[key] || 0;
          const share = grandTotal > 0 ? (value / grandTotal) * 100 : 0;
          return (
            <button
              key={key}
              type="button"
              className="pf-class-card"
              onClick={() => onSelect(key)}
              style={{ textAlign: "left", cursor: "pointer", border: "1px solid var(--line)", borderRadius: 18, padding: 20, background: "var(--card)", color: "var(--fg)", font: "inherit", display: "flex", flexDirection: "column", gap: 10 }}
            >
              <span style={{ fontWeight: 600, fontSize: 15 }}>{meta.label}</span>
              {meta.implemented ? (
                <>
                  <span className="font-display" style={{ fontSize: 20, fontWeight: 600 }}>{inr(value)}</span>
                  <div style={{ height: 6, borderRadius: 999, background: "var(--seg)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${share}%`, background: "var(--accent)", borderRadius: 999 }} />
                  </div>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>{share.toFixed(1)}% of tracked total</span>
                </>
              ) : (
                <span style={{ fontSize: 12, color: "var(--muted)" }}>Coming in a later phase — see this class's roadmap entry.</span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

// ---- Single-class view ------------------------------------------------------

function ClassView({
  classKey,
  holdings,
  sips,
  total,
  loading,
  accounts,
  panelOpen,
  onOpenPanel,
  onClosePanel,
  onChanged,
}: {
  classKey: AssetClassKey;
  holdings: Holding[];
  sips: SipScheduleOut[];
  total: number;
  loading: boolean;
  accounts: AccountOut[];
  panelOpen: boolean;
  onOpenPanel: () => void;
  onClosePanel: () => void;
  onChanged: () => void;
}) {
  const meta = ASSET_CLASSES[classKey];
  const invested = holdings.reduce((sum, h) => sum + h.invested, 0);
  const pricedHoldings = holdings.filter((h) => h.currentValue != null);
  const currentValue = pricedHoldings.reduce((sum, h) => sum + (h.currentValue ?? 0), 0);
  const hasUnpriced = pricedHoldings.length < holdings.length;
  const returnPct = invested !== 0 && pricedHoldings.length > 0 ? (currentValue - invested) / invested : null;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
      <div style={{ flex: "999 1 480px", minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>Portfolio Manager / {meta.label}</span>
            <h1 className="font-display" style={{ margin: "2px 0 4px", fontSize: 28, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>{meta.label}</h1>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>{meta.desc}</p>
          </div>
          {meta.implemented && (
            <button type="button" style={primaryBtn} onClick={onOpenPanel}>Add {meta.label.toLowerCase()}</button>
          )}
        </div>

        {!meta.implemented ? (
          <div style={{ ...card, alignItems: "flex-start" }}>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
              Tracking for {meta.label.toLowerCase()} isn&apos;t built yet — it&apos;s listed in the master plan&apos;s
              &quot;Future Ideas&quot; section as a later addition, not part of this phase.
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
              <Kpi label="Current value" value={loading ? "…" : inr(currentValue)} hint={hasUnpriced ? "Some holdings not priced yet" : `${holdings.length} holding${holdings.length === 1 ? "" : "s"}`} />
              <Kpi label="Invested" value={loading ? "…" : inr(invested)} hint={`${holdings.reduce((s, h) => s + h.count, 0)} transactions`} />
              <Kpi label="Returns" value={loading || returnPct == null ? "—" : pct(returnPct)} hint="Current value vs. invested" />
              {classKey === "mf" && <Kpi label="Active SIPs" value={loading ? "…" : String(sips.filter((s) => s.status === "ACTIVE").length)} hint={`${sips.length} total`} />}
            </div>

            <section aria-label={`${meta.label} holdings`} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: "24px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 style={{ margin: "0 24px", fontSize: 16, fontWeight: 600 }}>Holdings</h2>
              {holdings.length === 0 ? (
                <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>No {meta.label.toLowerCase()} logged yet.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table className="pf-ptable" style={{ width: "100%", minWidth: 480, fontSize: 14 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Asset</th>
                        <th>Units</th>
                        <th>Invested</th>
                        <th>Current value</th>
                        <th>XIRR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holdings.map((h) => (
                        <tr key={h.assetId}>
                          <td>{h.name}{h.approx && <span style={{ marginLeft: 6, fontSize: 11, color: "var(--muted)" }}>~approx.</span>}</td>
                          <td>{h.units.toLocaleString("en-IN", { maximumFractionDigits: 4 })}</td>
                          <td>{inr(h.invested)}</td>
                          <td>{h.currentValue == null ? "Not priced" : inr(h.currentValue)}</td>
                          <td>{h.xirr == null ? "—" : pct(h.xirr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {classKey === "mf" && <OverlapSection />}
          </>
        )}
      </div>

      {panelOpen && meta.implemented && (
        <AddPanel classKey={classKey} accounts={accounts} onClose={onClosePanel} onChanged={onChanged} />
      )}
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 18, padding: 20, display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--muted)" }}>{label}</span>
      <span className="pf-num font-display" style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>{value}</span>
      <span style={{ fontSize: 13, color: "var(--muted)" }}>{hint}</span>
    </div>
  );
}

// ---- Add panel: method switch ------------------------------------------------

const METHODS: Record<AssetClassKey, { key: string; label: string }[]> = {
  stocks: [{ key: "csv", label: "Broker tradebook" }, { key: "ecas", label: "Demat CAS" }, { key: "manual", label: "Add manually" }],
  mf: [{ key: "ecas", label: "Import CAS" }, { key: "manual", label: "Add manually" }, { key: "sip", label: "Add SIP" }],
  etf: [{ key: "csv", label: "Broker tradebook" }, { key: "manual", label: "Add manually" }],
  bonds: [],
  fd: [],
  retire: [],
  gold: [],
  realestate: [],
  cash: [],
};

function AddPanel({ classKey, accounts, onClose, onChanged }: { classKey: AssetClassKey; accounts: AccountOut[]; onClose: () => void; onChanged: () => void }) {
  const methods = METHODS[classKey];
  const [method, setMethod] = useState(methods[0]?.key || "");

  return (
    <aside className="pf-slide" style={{ flex: "1 1 340px", maxWidth: 440, background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 16, height: "fit-content" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Add {ASSET_CLASSES[classKey].label.toLowerCase()}</h2>
        <button type="button" className="pf-close" aria-label="Close" onClick={onClose} style={{ width: 32, height: 32, borderRadius: 10, border: 0, background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 18 }}>×</button>
      </div>

      {methods.length > 1 && (
        <div role="tablist" style={{ display: "flex", gap: 4, background: "var(--seg)", borderRadius: 12, padding: 4 }}>
          {methods.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-pressed={method === m.key}
              onClick={() => setMethod(m.key)}
              className="pf-method"
              style={{ flex: 1, height: 34, border: 0, borderRadius: 9, cursor: "pointer", font: "inherit", fontSize: 13, fontWeight: 600, background: method === m.key ? "var(--card)" : "transparent", color: method === m.key ? "var(--fg)" : "var(--muted)" }}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {method === "ecas" && <EcasImportForm onDone={() => { onChanged(); onClose(); }} />}
      {method === "csv" && <CsvImportForm assetType={classKey === "etf" ? "ETF" : "EQUITY"} onDone={() => { onChanged(); onClose(); }} />}
      {method === "manual" && classKey === "mf" && <ManualMfForm accounts={accounts} onDone={() => { onChanged(); onClose(); }} />}
      {method === "manual" && classKey !== "mf" && <ManualEquityForm assetType={classKey === "etf" ? "ETF" : "EQUITY"} accounts={accounts} onDone={() => { onChanged(); onClose(); }} />}
      {method === "sip" && classKey === "mf" && <MfSipForm accounts={accounts} onDone={() => { onChanged(); onClose(); }} />}
    </aside>
  );
}

// ---- Account picker (existing accounts + inline create) --------------------

function AccountSelect({ accounts, value, onChange, onCreated }: { accounts: AccountOut[]; value: string; onChange: (id: string) => void; onCreated: () => void }) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const create = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const acc = await api.post<AccountOut>("/v1/accounts", { name: name.trim() });
      onChange(acc.id);
      setName("");
      setCreating(false);
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  if (creating) {
    return (
      <div style={{ display: "flex", gap: 8, gridColumn: "1 / -1" }}>
        <input style={{ ...input, flex: 1 }} placeholder="New account name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        <button type="button" style={ghostBtn} onClick={create} disabled={saving}>{saving ? "…" : "Create"}</button>
        <button type="button" style={ghostBtn} onClick={() => setCreating(false)}>Cancel</button>
      </div>
    );
  }
  return (
    <select
      style={{ ...input, gridColumn: "1 / -1" }}
      value={value}
      onChange={(e) => (e.target.value === "__new__" ? setCreating(true) : onChange(e.target.value))}
    >
      <option value="" disabled>Add to account</option>
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>{a.name}</option>
      ))}
      <option value="__new__">+ New account</option>
    </select>
  );
}

// ---- eCAS PDF import (MF "Import CAS" / Stocks "Demat CAS") ----------------

function EcasImportForm({ onDone }: { onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewResponse | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("password", password);
      const resp = await api.postForm<PreviewResponse>("/v1/ingestion/ecas/preview", form);
      setPreview(resp);
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to parse statement");
    } finally {
      setLoading(false);
    }
  };

  if (preview) {
    return (
      <DraftReviewTable
        drafts={preview.drafts}
        warnings={preview.warnings}
        confirmPath="/v1/ingestion/ecas/confirm"
        onDone={onDone}
        onCancel={() => setPreview(null)}
      />
    );
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>CAMS/KFintech (mutual funds) or NSDL/CDSL (demat) — the statement format is detected automatically.</p>
      <label className="pf-drop" style={{ border: "1px dashed var(--line)", borderRadius: 12, padding: "16px 12px", textAlign: "center", cursor: "pointer", fontSize: 13, color: "var(--muted)" }}>
        {file ? file.name : "CAS PDF, up to 10 MB"}
        <input type="file" accept=".pdf" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <input className="pf-field" style={input} type="password" placeholder="Statement password (usually your PAN)" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" style={primaryBtn} disabled={!file || loading}>{loading ? "Parsing…" : "Import statement"}</button>
    </form>
  );
}

// ---- CSV / tradebook import (Stocks/ETF "Broker tradebook") ----------------

function CsvImportForm({ assetType, onDone }: { assetType: "EQUITY" | "ETF"; onDone: () => void }) {
  const [mappings, setMappings] = useState<BrokerCsvMappingOut[]>([]);
  const [broker, setBroker] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [accountIdentifier, setAccountIdentifier] = useState("");
  const [accountName, setAccountName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewResponse | null>(null);

  useEffect(() => {
    api.get<BrokerCsvMappingOut[]>("/v1/ingestion/csv-mappings").then((rows) => {
      setMappings(rows);
      if (rows.length > 0) setBroker(rows[0].broker_name);
    }).catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !broker || !accountIdentifier.trim() || !accountName.trim()) return;
    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("broker_name", broker);
      form.append("account_identifier", accountIdentifier.trim());
      form.append("account_name", accountName.trim());
      form.append("asset_type", assetType);
      const resp = await api.postForm<PreviewResponse>("/v1/ingestion/csv/preview", form);
      setPreview(resp);
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to parse file");
    } finally {
      setLoading(false);
    }
  };

  if (preview) {
    return (
      <DraftReviewTable
        drafts={preview.drafts}
        warnings={preview.warnings}
        confirmPath="/v1/ingestion/csv/confirm"
        onDone={onDone}
        onCancel={() => setPreview(null)}
      />
    );
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <select style={input} value={broker} onChange={(e) => setBroker(e.target.value)}>
        {mappings.map((m) => (
          <option key={m.id} value={m.broker_name}>{m.broker_name}</option>
        ))}
      </select>
      <label className="pf-drop" style={{ border: "1px dashed var(--line)", borderRadius: 12, padding: "16px 12px", textAlign: "center", cursor: "pointer", fontSize: 13, color: "var(--muted)" }}>
        {file ? file.name : "CSV or XLSX, up to 10 MB"}
        <input type="file" accept=".csv,.xlsx,.xls" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <input style={input} placeholder="Account/demat identifier (e.g. demat client ID)" value={accountIdentifier} onChange={(e) => setAccountIdentifier(e.target.value)} />
      <input style={input} placeholder="Account name (e.g. My Zerodha Demat)" value={accountName} onChange={(e) => setAccountName(e.target.value)} />
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" style={primaryBtn} disabled={!file || !broker || loading}>{loading ? "Parsing…" : "Import tradebook"}</button>
    </form>
  );
}

// ---- Manual equity/ETF entry (Stocks/ETF "Add manually") -------------------

function ManualEquityForm({ assetType, accounts, onDone }: { assetType: "EQUITY" | "ETF"; accounts: AccountOut[]; onDone: () => void }) {
  const [ticker, setTicker] = useState("");
  const [exchange, setExchange] = useState<"NSE" | "BSE">("NSE");
  const [txnType, setTxnType] = useState<"BUY" | "SELL">("BUY");
  const [txnDate, setTxnDate] = useState("");
  const [units, setUnits] = useState("");
  const [price, setPrice] = useState("");
  const [fees, setFees] = useState("");
  const [accountId, setAccountId] = useState("");
  const [accountList, setAccountList] = useState(accounts);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refreshAccounts = () => api.get<AccountOut[]>("/v1/accounts").then(setAccountList).catch(() => {});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker.trim() || !txnDate || !units || !price || !accountId) {
      setError("Fill in the symbol, date, quantity, price and account.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const asset = await api.post<{ id: string }>("/v1/assets/equity-upsert", { ticker: ticker.trim().toUpperCase(), name: ticker.trim().toUpperCase(), asset_type: assetType });
      const amount = Number(units) * Number(price);
      await api.post("/v1/transactions", {
        account_id: accountId,
        asset_id: asset.id,
        txn_date: txnDate,
        txn_type: txnType,
        units: Number(units),
        price: Number(price),
        amount,
        fees: fees ? Number(fees) : 0,
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to add trade");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="pf-form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <input style={{ ...input, gridColumn: "1 / -1" }} className="pf-span-2" placeholder="Symbol (e.g. RELIANCE)" value={ticker} onChange={(e) => setTicker(e.target.value)} />
      <select style={input} value={exchange} onChange={(e) => setExchange(e.target.value as "NSE" | "BSE")}>
        <option value="NSE">NSE</option>
        <option value="BSE">BSE</option>
      </select>
      <select style={input} value={txnType} onChange={(e) => setTxnType(e.target.value as "BUY" | "SELL")}>
        <option value="BUY">Buy</option>
        <option value="SELL">Sell</option>
      </select>
      <input style={input} type="date" value={txnDate} onChange={(e) => setTxnDate(e.target.value)} />
      <input style={input} type="number" step="0.0001" placeholder="Quantity" value={units} onChange={(e) => setUnits(e.target.value)} />
      <input style={input} type="number" step="0.01" placeholder="Price per share (₹)" value={price} onChange={(e) => setPrice(e.target.value)} />
      <input style={input} type="number" step="0.01" placeholder="Charges (₹, optional)" value={fees} onChange={(e) => setFees(e.target.value)} />
      <AccountSelect accounts={accountList} value={accountId} onChange={setAccountId} onCreated={refreshAccounts} />
      {error && <span className="pf-span-2" style={{ gridColumn: "1 / -1", color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" className="pf-span-2" style={{ ...primaryBtn, gridColumn: "1 / -1" }} disabled={saving}>{saving ? "Saving…" : "Add trade"}</button>
    </form>
  );
}

// ---- MF manual entry ("Add manually") --------------------------------------

function ManualMfForm({ accounts, onDone }: { accounts: AccountOut[]; onDone: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetSearchResult[]>([]);
  const [selectedScheme, setSelectedScheme] = useState<AssetSearchResult | null>(null);
  const [assetId, setAssetId] = useState("");
  const [txnType, setTxnType] = useState<"BUY" | "SELL">("BUY");
  const [txnDate, setTxnDate] = useState("");
  const [amount, setAmount] = useState("");
  const [units, setUnits] = useState("");
  const [price, setPrice] = useState("");
  const [fetchingNav, setFetchingNav] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [accountList, setAccountList] = useState(accounts);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refreshAccounts = () => api.get<AccountOut[]>("/v1/accounts").then(setAccountList).catch(() => {});

  const ddmmyyyy = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}-${m}-${y}`; };

  const search = async () => {
    if (!query.trim()) return;
    const r = await api.get<AssetSearchResult[]>(`/v1/assets/mf-search?q=${encodeURIComponent(query.trim())}`);
    setResults(r.slice(0, 8));
  };

  const pickScheme = async (s: AssetSearchResult) => {
    setSelectedScheme(s);
    setResults([]);
    const asset = await api.post<{ id: string }>("/v1/assets/mf-upsert", { scheme_code: s.scheme_code, scheme_name: s.scheme_name });
    setAssetId(asset.id);
  };

  const fetchNav = async () => {
    if (!selectedScheme || !txnDate) return;
    setFetchingNav(true);
    try {
      const resp = await api.get<{ nav: string | null }>(`/v1/assets/mf-nav?scheme_code=${selectedScheme.scheme_code}&txn_date=${ddmmyyyy(txnDate)}`);
      if (resp.nav) {
        setPrice(resp.nav);
        if (amount) setUnits((Number(amount) / Number(resp.nav)).toFixed(4));
      } else {
        setError("No NAV found for that date — enter it manually.");
      }
    } finally {
      setFetchingNav(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !txnDate || !amount || !units || !price || !accountId) {
      setError("Pick a scheme, date, amount, units, price and account.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post("/v1/transactions", {
        account_id: accountId,
        asset_id: assetId,
        txn_date: txnDate,
        txn_type: txnType,
        units: Number(units),
        price: Number(price),
        amount: Number(amount),
        fees: 0,
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to log transaction");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {!selectedScheme ? (
        <div style={{ display: "flex", gap: 8 }}>
          <input style={{ ...input, flex: 1 }} placeholder="Search scheme name or AMFI code" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" style={ghostBtn} onClick={search}>Search</button>
        </div>
      ) : (
        <div style={{ fontSize: 14 }}>
          Fund: <strong>{selectedScheme.scheme_name}</strong>{" "}
          <button type="button" onClick={() => { setSelectedScheme(null); setAssetId(""); }} style={{ background: "none", border: 0, color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>change</button>
        </div>
      )}
      {results.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 160, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 10, padding: 6 }}>
          {results.map((r) => (
            <button type="button" key={r.scheme_code} onClick={() => pickScheme(r)} style={{ textAlign: "left", background: "none", border: 0, padding: 6, cursor: "pointer", fontSize: 13, color: "var(--fg)" }}>{r.scheme_name}</button>
          ))}
        </div>
      )}
      <select style={input} value={txnType} onChange={(e) => setTxnType(e.target.value as "BUY" | "SELL")}>
        <option value="BUY">Purchase</option>
        <option value="SELL">Redemption</option>
      </select>
      <input style={input} type="date" value={txnDate} onChange={(e) => setTxnDate(e.target.value)} />
      <div style={{ display: "flex", gap: 8 }}>
        <input style={{ ...input, flex: 1 }} type="number" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button type="button" style={ghostBtn} onClick={fetchNav} disabled={!selectedScheme || !txnDate || fetchingNav}>{fetchingNav ? "Fetching…" : "Fetch NAV"}</button>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input style={{ ...input, flex: 1 }} type="number" step="0.0001" placeholder="Units" value={units} onChange={(e) => setUnits(e.target.value)} />
        <input style={{ ...input, flex: 1 }} type="number" step="0.0001" placeholder="NAV (₹)" value={price} onChange={(e) => setPrice(e.target.value)} />
      </div>
      <AccountSelect accounts={accountList} value={accountId} onChange={setAccountId} onCreated={refreshAccounts} />
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Add transaction"}</button>
    </form>
  );
}

// ---- MF SIP entry ("Add SIP") ------------------------------------------------

function MfSipForm({ accounts, onDone }: { accounts: AccountOut[]; onDone: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetSearchResult[]>([]);
  const [selectedScheme, setSelectedScheme] = useState<AssetSearchResult | null>(null);
  const [assetId, setAssetId] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"DAILY" | "WEEKLY" | "MONTHLY">("MONTHLY");
  const [executionDay, setExecutionDay] = useState("5");
  const [startDate, setStartDate] = useState("");
  const [accountId, setAccountId] = useState("");
  const [accountList, setAccountList] = useState(accounts);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refreshAccounts = () => api.get<AccountOut[]>("/v1/accounts").then(setAccountList).catch(() => {});

  const search = async () => {
    if (!query.trim()) return;
    const r = await api.get<AssetSearchResult[]>(`/v1/assets/mf-search?q=${encodeURIComponent(query.trim())}`);
    setResults(r.slice(0, 8));
  };

  const pickScheme = async (s: AssetSearchResult) => {
    setSelectedScheme(s);
    setResults([]);
    const asset = await api.post<{ id: string }>("/v1/assets/mf-upsert", { scheme_code: s.scheme_code, scheme_name: s.scheme_name });
    setAssetId(asset.id);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !amount || !startDate || !accountId) {
      setError("Pick a scheme, enter an amount, a start date and an account.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post("/v1/sip-schedules", {
        account_id: accountId,
        asset_id: assetId,
        sip_mode: "AMOUNT",
        amount: Number(amount),
        frequency,
        execution_day: Number(executionDay),
        start_date: startDate,
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to create SIP");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {!selectedScheme ? (
        <div style={{ display: "flex", gap: 8 }}>
          <input style={{ ...input, flex: 1 }} placeholder="Search scheme name or AMFI code" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" style={ghostBtn} onClick={search}>Search</button>
        </div>
      ) : (
        <div style={{ fontSize: 14 }}>
          Fund: <strong>{selectedScheme.scheme_name}</strong>{" "}
          <button type="button" onClick={() => { setSelectedScheme(null); setAssetId(""); }} style={{ background: "none", border: 0, color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>change</button>
        </div>
      )}
      {results.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 160, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 10, padding: 6 }}>
          {results.map((r) => (
            <button type="button" key={r.scheme_code} onClick={() => pickScheme(r)} style={{ textAlign: "left", background: "none", border: 0, padding: 6, cursor: "pointer", fontSize: 13, color: "var(--fg)" }}>{r.scheme_name}</button>
          ))}
        </div>
      )}
      <input style={input} type="number" min="1" placeholder="Monthly amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <select style={input} value={frequency} onChange={(e) => setFrequency(e.target.value as typeof frequency)}>
        <option value="DAILY">Daily</option>
        <option value="WEEKLY">Weekly</option>
        <option value="MONTHLY">Monthly</option>
      </select>
      <input style={input} type="number" min="1" max="31" placeholder="SIP day" value={executionDay} onChange={(e) => setExecutionDay(e.target.value)} />
      <input style={input} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      <AccountSelect accounts={accountList} value={accountId} onChange={setAccountId} onCreated={refreshAccounts} />
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Add SIP"}</button>
    </form>
  );
}

// ---- Net worth class view (Fixed deposits / EPF · PPF · NPS) --------------
//
// Manually-updated balances (Phase 3's net worth engine) — no transactions,
// no pricing, no Add-panel method switch: just a list the user keeps current
// themselves, same card/table/button styling as the market-holdings view
// above so the two feel like one app.

function NetWorthClassView({
  classKey,
  entries,
  loading,
  panelOpen,
  onOpenPanel,
  onClosePanel,
  onChanged,
}: {
  classKey: AssetClassKey;
  entries: NetWorthAssetOut[];
  loading: boolean;
  panelOpen: boolean;
  onOpenPanel: () => void;
  onClosePanel: () => void;
  onChanged: () => void;
}) {
  const meta = ASSET_CLASSES[classKey];
  const total = entries.reduce((sum, e) => sum + Number(e.current_value), 0);
  const [editingId, setEditingId] = useState<string | null>(null);

  const remove = async (id: string) => {
    await api.delete(`/v1/net-worth-assets/${id}`);
    onChanged();
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
      <div style={{ flex: "999 1 480px", minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>Portfolio Manager / {meta.label}</span>
            <h1 className="font-display" style={{ margin: "2px 0 4px", fontSize: 28, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>{meta.label}</h1>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>{meta.desc}</p>
          </div>
          <button type="button" style={primaryBtn} onClick={onOpenPanel}>Add {meta.label.toLowerCase()}</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
          <Kpi label="Balance" value={loading ? "…" : inr(total)} hint={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`} />
        </div>

        <section aria-label={`${meta.label} entries`} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: "24px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ margin: "0 24px", fontSize: 16, fontWeight: 600 }}>Entries</h2>
          {entries.length === 0 ? (
            <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>No {meta.label.toLowerCase()} logged yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="pf-ptable" style={{ width: "100%", minWidth: 480, fontSize: 14 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>Institution</th>
                    <th style={{ textAlign: "left" }}>Type</th>
                    <th>Rate</th>
                    <th>Maturity</th>
                    <th>Balance</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) =>
                    editingId === e.id ? (
                      <tr key={e.id}>
                        <td colSpan={6} style={{ padding: "12px 24px" }}>
                          <NetWorthUpdateForm entry={e} onDone={() => { setEditingId(null); onChanged(); }} onCancel={() => setEditingId(null)} />
                        </td>
                      </tr>
                    ) : (
                      <tr key={e.id}>
                        <td style={{ textAlign: "left" }}>{e.institution_name || "—"}</td>
                        <td style={{ textAlign: "left" }}>{ASSET_CLASSES[classKey].netWorthClasses.find((c) => c.value === e.asset_class)?.label || e.asset_class}</td>
                        <td>{e.interest_rate == null ? "—" : `${e.interest_rate}%`}</td>
                        <td>{e.maturity_date || "—"}</td>
                        <td>{inr(Number(e.current_value))}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <button type="button" style={{ ...ghostBtn, marginRight: 6 }} onClick={() => setEditingId(e.id)}>Update</button>
                          <button type="button" style={ghostBtn} onClick={() => remove(e.id)}>Delete</button>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {panelOpen && (
        <aside className="pf-slide" style={{ flex: "1 1 340px", maxWidth: 440, background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 16, height: "fit-content" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Add {meta.label.toLowerCase()}</h2>
            <button type="button" className="pf-close" aria-label="Close" onClick={onClosePanel} style={{ width: 32, height: 32, borderRadius: 10, border: 0, background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 18 }}>×</button>
          </div>
          <NetWorthAddForm classKey={classKey} onDone={() => { onChanged(); onClosePanel(); }} />
        </aside>
      )}
    </div>
  );
}

function NetWorthAddForm({ classKey, onDone }: { classKey: AssetClassKey; onDone: () => void }) {
  const options = ASSET_CLASSES[classKey].netWorthClasses;
  const [assetClass, setAssetClass] = useState(options[0]?.value || "");
  const [institutionName, setInstitutionName] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [maturityDate, setMaturityDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetClass || !currentValue) {
      setError("Pick a type and enter the current balance.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post("/v1/net-worth-assets", {
        asset_class: assetClass,
        institution_name: institutionName.trim() || null,
        current_value: Number(currentValue),
        interest_rate: interestRate ? Number(interestRate) : null,
        maturity_date: maturityDate || null,
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to add entry");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {options.length > 1 && (
        <select style={input} value={assetClass} onChange={(e) => setAssetClass(e.target.value)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
      <input style={input} placeholder="Bank / institution (optional)" value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} />
      <input style={input} type="number" step="0.01" placeholder="Current balance (₹)" value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} />
      <input style={input} type="number" step="0.01" placeholder="Interest rate (% p.a., optional)" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} />
      <input style={input} type="date" placeholder="Maturity date (optional)" value={maturityDate} onChange={(e) => setMaturityDate(e.target.value)} />
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Add"}</button>
    </form>
  );
}

function NetWorthUpdateForm({ entry, onDone, onCancel }: { entry: NetWorthAssetOut; onDone: () => void; onCancel: () => void }) {
  const [currentValue, setCurrentValue] = useState(String(entry.current_value));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.patch(`/v1/net-worth-assets/${entry.id}`, { current_value: Number(currentValue) });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to update entry");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <input style={{ ...input, width: 160 }} type="number" step="0.01" autoFocus value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} />
      <button type="submit" style={ghostBtn} disabled={saving}>{saving ? "…" : "Save"}</button>
      <button type="button" style={ghostBtn} onClick={onCancel}>Cancel</button>
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
    </form>
  );
}

// ---- Overlap checker (Mutual funds class only) -----------------------------

function OverlapSection() {
  const [pairs, setPairs] = useState<OverlapPairOut[] | null>(null);

  useEffect(() => {
    api.get<OverlapPairOut[]>("/v1/analytics/overlap").then(setPairs).catch(() => setPairs([]));
  }, []);

  return (
    <section aria-label="Portfolio overlap" style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: "24px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ padding: "0 24px", display: "flex", flexDirection: "column", gap: 2 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Overlap between your funds</h2>
        <span style={{ fontSize: 13, color: "var(--muted)" }}>Common stock holdings across the mutual funds you own, by weight.</span>
      </div>
      {pairs === null ? (
        <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>Loading…</p>
      ) : pairs.length === 0 ? (
        <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>
          No overlap to show yet — this needs at least two funds with published portfolio-holdings data, which isn&apos;t available for every fund.
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="pf-ptable" style={{ width: "100%", minWidth: 480, fontSize: 14 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Fund A</th>
                <th style={{ textAlign: "left" }}>Fund B</th>
                <th>Overlap</th>
                <th style={{ textAlign: "left" }}>Top shared holdings</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((p, i) => (
                <tr key={i}>
                  <td style={{ textAlign: "left" }}>{p.fund_a_name}</td>
                  <td style={{ textAlign: "left" }}>{p.fund_b_name}</td>
                  <td>{p.overlap_pct}%</td>
                  <td style={{ textAlign: "left" }}>{p.top_shared_stocks.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
