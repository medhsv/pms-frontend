"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AccountOut, AssetSearchResult, ShareOut, SipScheduleOut, TransactionOut } from "@/lib/types";

const card: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", gap: 16 };
const input: React.CSSProperties = { height: 42, boxSizing: "border-box", padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--field)", color: "var(--fg)", font: "inherit", fontSize: 14, outline: "none" };
const primaryBtn: React.CSSProperties = { height: 42, padding: "0 16px", border: 0, borderRadius: 10, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer" };
const ghostBtn: React.CSSProperties = { height: 36, padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--panel)", color: "var(--fg)", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };

function ddmmyyyy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

export default function PortfolioPage() {
  const [accounts, setAccounts] = useState<AccountOut[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [error, setError] = useState("");

  const loadAccounts = () => {
    setLoadingAccounts(true);
    api
      .get<AccountOut[]>("/v1/accounts")
      .then((rows) => {
        setAccounts(rows);
        if (!selectedAccountId && rows.length > 0) setSelectedAccountId(rows[0].id);
      })
      .catch((e) => setError(e instanceof ApiError ? String(e.detail) : "Failed to load accounts"))
      .finally(() => setLoadingAccounts(false));
  };

  useEffect(() => {
    loadAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="pf-body" style={{ width: "100%", padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 24 }}>
      <h1 className="font-display" style={{ margin: 0, fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>Portfolio Manager</h1>
      {error && <p style={{ color: "var(--danger)", fontSize: 14 }}>{error}</p>}

      <AccountsCard accounts={accounts} loading={loadingAccounts} onCreated={loadAccounts} selectedAccountId={selectedAccountId} onSelect={setSelectedAccountId} />

      {selectedAccountId && (
        <>
          <SipCard accountId={selectedAccountId} />
          <TransactionsCard accountId={selectedAccountId} />
        </>
      )}
    </div>
  );
}

function AccountsCard({ accounts, loading, onCreated, selectedAccountId, onSelect }: { accounts: AccountOut[]; loading: boolean; onCreated: () => void; selectedAccountId: string; onSelect: (id: string) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [broker, setBroker] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [saving, setSaving] = useState(false);
  const [shareOpenFor, setShareOpenFor] = useState<string | null>(null);

  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.post("/v1/accounts", { name: name.trim(), broker_or_amc: broker.trim() || null, account_identifier: identifier.trim() || null });
      setName("");
      setBroker("");
      setIdentifier("");
      setShowForm(false);
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Accounts</h2>
        <button type="button" style={ghostBtn} onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancel" : "Add account"}</button>
      </div>

      {showForm && (
        <form onSubmit={createAccount} style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
          <input style={{ ...input, flex: "1 1 160px" }} placeholder="Name (e.g. My Zerodha MF)" value={name} onChange={(e) => setName(e.target.value)} required />
          <input style={{ ...input, flex: "1 1 160px" }} placeholder="Broker / AMC (optional)" value={broker} onChange={(e) => setBroker(e.target.value)} />
          <input style={{ ...input, flex: "1 1 160px" }} placeholder="Folio / account no. (optional)" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Create"}</button>
        </form>
      )}

      {loading ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>Loading…</p>
      ) : accounts.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>No accounts yet — add one to start logging transactions.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {accounts.map((a) => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--line)", background: a.id === selectedAccountId ? "var(--accent-soft)" : "transparent" }}>
              <button type="button" onClick={() => onSelect(a.id)} style={{ flex: 1, textAlign: "left", background: "none", border: 0, cursor: "pointer", color: "var(--fg)", font: "inherit" }}>
                <div style={{ fontWeight: 600 }}>{a.name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{a.broker_or_amc || "—"} · {a.primary_source}</div>
              </button>
              <button type="button" style={ghostBtn} onClick={() => setShareOpenFor(shareOpenFor === a.id ? null : a.id)}>Share</button>
            </div>
          ))}
        </div>
      )}

      {shareOpenFor && <ShareForm accountId={shareOpenFor} onClose={() => setShareOpenFor(null)} />}
    </section>
  );
}

function ShareForm({ accountId, onClose }: { accountId: string; onClose: () => void }) {
  const [shares, setShares] = useState<ShareOut[]>([]);
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<"EDITOR" | "VIEWER">("VIEWER");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadShares = () => {
    api.get<ShareOut[]>(`/v1/accounts/${accountId}/shares`).then(setShares).catch(() => {});
  };

  useEffect(() => {
    loadShares();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api.post(`/v1/accounts/${accountId}/shares`, { email: email.trim(), permission_level: level });
      setEmail("");
      loadShares();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to share");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ border: "1px solid var(--line)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <strong style={{ fontSize: 14 }}>Shared with</strong>
        <button type="button" style={ghostBtn} onClick={onClose}>Close</button>
      </div>
      {shares.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: 13, margin: 0 }}>Not shared with anyone yet.</p>
      ) : (
        shares.map((s) => <div key={s.id} style={{ fontSize: 13, color: "var(--muted)" }}>{s.granted_to_user_id} — {s.permission_level}</div>)
      )}
      <form onSubmit={submit} style={{ display: "flex", gap: 8 }}>
        <input style={{ ...input, flex: 1 }} type="email" placeholder="person@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <select style={input} value={level} onChange={(e) => setLevel(e.target.value as "EDITOR" | "VIEWER")}>
          <option value="VIEWER">Viewer</option>
          <option value="EDITOR">Editor</option>
        </select>
        <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "…" : "Share"}</button>
      </form>
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
    </div>
  );
}

function SipCard({ accountId }: { accountId: string }) {
  const [sips, setSips] = useState<SipScheduleOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [assetId, setAssetId] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetSearchResult[]>([]);
  const [selectedScheme, setSelectedScheme] = useState<AssetSearchResult | null>(null);
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"DAILY" | "WEEKLY" | "MONTHLY">("MONTHLY");
  const [executionDay, setExecutionDay] = useState("5");
  const [startDate, setStartDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api.get<SipScheduleOut[]>(`/v1/sip-schedules?account_id=${accountId}`).then(setSips).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    setShowForm(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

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

  const createSip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !amount || !startDate) {
      setError("Pick a scheme, enter an amount, and a start date.");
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
      setShowForm(false);
      setSelectedScheme(null);
      setAssetId("");
      setAmount("");
      setStartDate("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to create SIP");
    } finally {
      setSaving(false);
    }
  };

  const act = async (id: string, action: "pause" | "resume" | "stop") => {
    await api.patch(`/v1/sip-schedules/${id}/${action}`);
    load();
  };

  return (
    <section style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>SIP schedules</h2>
        <button type="button" style={ghostBtn} onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancel" : "Add SIP"}</button>
      </div>

      {showForm && (
        <form onSubmit={createSip} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!selectedScheme ? (
            <div style={{ display: "flex", gap: 8 }}>
              <input style={{ ...input, flex: 1 }} placeholder="Search a mutual fund scheme…" value={query} onChange={(e) => setQuery(e.target.value)} />
              <button type="button" style={ghostBtn} onClick={search}>Search</button>
            </div>
          ) : (
            <div style={{ fontSize: 14 }}>Scheme: <strong>{selectedScheme.scheme_name}</strong> <button type="button" className="pf-link" onClick={() => { setSelectedScheme(null); setAssetId(""); }} style={{ background: "none", border: 0, color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>change</button></div>
          )}
          {results.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 180, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 10, padding: 6 }}>
              {results.map((r) => (
                <button type="button" key={r.scheme_code} onClick={() => pickScheme(r)} style={{ textAlign: "left", background: "none", border: 0, padding: 6, cursor: "pointer", fontSize: 13, color: "var(--fg)" }}>{r.scheme_name}</button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <input style={{ ...input, flex: "1 1 120px" }} type="number" min="1" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <select style={input} value={frequency} onChange={(e) => setFrequency(e.target.value as typeof frequency)}>
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
            </select>
            <input style={{ ...input, width: 90 }} type="number" min="1" max="31" placeholder="Day" value={executionDay} onChange={(e) => setExecutionDay(e.target.value)} />
            <input style={input} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Create SIP"}</button>
          </div>
          {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
        </form>
      )}

      {loading ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>Loading…</p>
      ) : sips.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>No SIP schedules for this account.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sips.map((s) => (
            <div key={s.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--line)" }}>
              <div style={{ flex: 1, fontSize: 14 }}>
                ₹{s.amount} · {s.frequency} · next {s.next_run_date} · <span style={{ fontWeight: 600, color: s.status === "ACTIVE" ? "var(--up)" : s.status === "PAUSED" ? "var(--c3)" : "var(--muted)" }}>{s.status}</span>
              </div>
              {s.status === "ACTIVE" && <button type="button" style={ghostBtn} onClick={() => act(s.id, "pause")}>Pause</button>}
              {s.status === "PAUSED" && <button type="button" style={ghostBtn} onClick={() => act(s.id, "resume")}>Resume</button>}
              {s.status !== "STOPPED" && <button type="button" style={ghostBtn} onClick={() => act(s.id, "stop")}>Stop</button>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function TransactionsCard({ accountId }: { accountId: string }) {
  const [transactions, setTransactions] = useState<TransactionOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetSearchResult[]>([]);
  const [selectedScheme, setSelectedScheme] = useState<AssetSearchResult | null>(null);
  const [assetId, setAssetId] = useState("");
  const [txnDate, setTxnDate] = useState("");
  const [txnType, setTxnType] = useState<"BUY" | "SELL">("BUY");
  const [amount, setAmount] = useState("");
  const [units, setUnits] = useState("");
  const [price, setPrice] = useState("");
  const [fetchingNav, setFetchingNav] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api.get<TransactionOut[]>(`/v1/transactions?account_id=${accountId}`).then(setTransactions).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    setShowForm(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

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
        setError("No NAV found for that date (holiday/weekend) — enter it manually.");
      }
    } finally {
      setFetchingNav(false);
    }
  };

  const createTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !txnDate || !amount || !units || !price) {
      setError("Pick a scheme, date, amount, units and price (fetch NAV or enter manually).");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const resp = await api.post<TransactionOut>("/v1/transactions", {
        account_id: accountId,
        asset_id: assetId,
        txn_date: txnDate,
        txn_type: txnType,
        units: Number(units),
        price: Number(price),
        amount: Number(amount),
        fees: 0,
      });
      if (resp.duplicate) setError("This transaction already exists — not logged twice.");
      setShowForm(false);
      setSelectedScheme(null);
      setAssetId("");
      setTxnDate("");
      setAmount("");
      setUnits("");
      setPrice("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to log transaction");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Transactions</h2>
        <button type="button" style={ghostBtn} onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancel" : "Add transaction"}</button>
      </div>

      {showForm && (
        <form onSubmit={createTransaction} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!selectedScheme ? (
            <div style={{ display: "flex", gap: 8 }}>
              <input style={{ ...input, flex: 1 }} placeholder="Search a mutual fund scheme…" value={query} onChange={(e) => setQuery(e.target.value)} />
              <button type="button" style={ghostBtn} onClick={search}>Search</button>
            </div>
          ) : (
            <div style={{ fontSize: 14 }}>Scheme: <strong>{selectedScheme.scheme_name}</strong> <button type="button" onClick={() => { setSelectedScheme(null); setAssetId(""); }} style={{ background: "none", border: 0, color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>change</button></div>
          )}
          {results.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 180, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 10, padding: 6 }}>
              {results.map((r) => (
                <button type="button" key={r.scheme_code} onClick={() => pickScheme(r)} style={{ textAlign: "left", background: "none", border: 0, padding: 6, cursor: "pointer", fontSize: 13, color: "var(--fg)" }}>{r.scheme_name}</button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <select style={input} value={txnType} onChange={(e) => setTxnType(e.target.value as "BUY" | "SELL")}>
              <option value="BUY">Buy</option>
              <option value="SELL">Sell</option>
            </select>
            <input style={input} type="date" value={txnDate} onChange={(e) => setTxnDate(e.target.value)} />
            <input style={{ ...input, flex: "1 1 120px" }} type="number" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button type="button" style={ghostBtn} onClick={fetchNav} disabled={!selectedScheme || !txnDate || fetchingNav}>{fetchingNav ? "Fetching…" : "Fetch NAV"}</button>
            <input style={{ ...input, width: 110 }} type="number" step="0.0001" placeholder="Units" value={units} onChange={(e) => setUnits(e.target.value)} />
            <input style={{ ...input, width: 110 }} type="number" step="0.0001" placeholder="NAV / price" value={price} onChange={(e) => setPrice(e.target.value)} />
            <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Log transaction"}</button>
          </div>
          {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
        </form>
      )}

      {loading ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>Loading…</p>
      ) : transactions.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: 14 }}>No transactions logged for this account yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {transactions.map((t) => (
            <div key={t.id} style={{ display: "flex", gap: 12, fontSize: 14, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--line)" }}>
              <span style={{ flex: "none", color: "var(--muted)" }}>{t.txn_date}</span>
              <span style={{ fontWeight: 600 }}>{t.txn_type}</span>
              <span style={{ flex: 1, color: "var(--muted)" }}>{t.units} units @ {t.price}</span>
              <span style={{ fontWeight: 600 }}>₹{Number(t.amount).toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
