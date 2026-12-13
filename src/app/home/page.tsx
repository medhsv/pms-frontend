"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/components/UserProvider";
import { api } from "@/lib/api";
import type { AccountOut, SipScheduleOut, TransactionOut } from "@/lib/types";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

export default function DashboardPage() {
  const { user } = useUser();
  const [accounts, setAccounts] = useState<AccountOut[]>([]);
  const [sips, setSips] = useState<SipScheduleOut[]>([]);
  const [transactions, setTransactions] = useState<TransactionOut[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<AccountOut[]>("/v1/accounts"),
      api.get<SipScheduleOut[]>("/v1/sip-schedules"),
      api.get<TransactionOut[]>("/v1/transactions"),
    ])
      .then(([a, s, t]) => {
        setAccounts(a);
        setSips(s);
        setTransactions(t);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalInvested = transactions.filter((t) => t.txn_type === "BUY").reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const activeSips = sips.filter((s) => s.status === "ACTIVE").length;
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const dateText = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="pf-body" style={{ width: "100%", padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 14, color: "var(--muted)" }}>{dateText}</span>
          <h1 className="font-display" style={{ margin: 0, fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>
            {greeting}{user?.first_name ? `, ${user.first_name}` : ""}
          </h1>
        </div>
      </div>

      <div className="pf-kpis" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16 }}>
        <Kpi label="Total invested" value={loading ? "…" : inr(totalInvested)} hint="Sum of all logged BUY transactions" />
        <Kpi label="Accounts" value={loading ? "…" : String(accounts.length)} hint="Manually tracked and shared accounts" />
        <Kpi label="Active SIPs" value={loading ? "…" : String(activeSips)} hint={`${sips.length} total, ${activeSips} active`} />
      </div>

      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
        Live net worth, returns and AI insights arrive once the pricing and analytics engine (Phase 3) and AI layer (Phase 4) are built — this is Phase 1's bookkeeping view only.
      </p>

      <section aria-label="Recent transactions" style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: "24px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "0 24px" }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Recent transactions</h2>
        </div>
        {transactions.length === 0 ? (
          <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>No transactions logged yet. Add one from Portfolio Manager.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="pf-holdings pf-num" style={{ width: "100%", minWidth: 480, fontSize: 14, borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "10px 12px 10px 24px", fontSize: 12, fontWeight: 600, color: "var(--muted)", borderBottom: "1px solid var(--line)" }}>Date</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, fontWeight: 600, color: "var(--muted)", borderBottom: "1px solid var(--line)" }}>Type</th>
                  <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, fontWeight: 600, color: "var(--muted)", borderBottom: "1px solid var(--line)" }}>Units</th>
                  <th style={{ textAlign: "right", padding: "10px 24px 10px 12px", fontSize: 12, fontWeight: 600, color: "var(--muted)", borderBottom: "1px solid var(--line)" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 8).map((t) => (
                  <tr key={t.id} className="pf-row">
                    <td style={{ padding: "12px 12px 12px 24px", borderBottom: "1px solid var(--line)" }}>{t.txn_date}</td>
                    <td style={{ padding: "12px", borderBottom: "1px solid var(--line)" }}>{t.txn_type}</td>
                    <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>{t.units}</td>
                    <td style={{ textAlign: "right", padding: "12px 24px 12px 12px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>{inr(parseFloat(t.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 18, padding: 20, display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--muted)" }}>{label}</span>
      <span className="pf-num font-display" style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.15 }}>{value}</span>
      <span style={{ fontSize: 13, color: "var(--muted)" }}>{hint}</span>
    </div>
  );
}
