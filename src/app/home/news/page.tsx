"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { GeneralNewsOut, NewsFeedItemOut } from "@/lib/types";

const card: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: "24px 0 8px", display: "flex", flexDirection: "column", gap: 12 };
const refreshBtn: React.CSSProperties = { width: 36, height: 36, borderRadius: 10, border: "1px solid var(--line)", background: "var(--panel)", color: "var(--fg)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" };

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={spinning ? { animation: "pf-spin 0.8s linear infinite" } : undefined}>
      <path d="M21 12a9 9 0 1 1-2.6-6.4M21 4v5h-5" />
    </svg>
  );
}

function SectionHeader({ title, desc, onRefresh, refreshing, lastRefreshed }: { title: string; desc: string; onRefresh: () => void; refreshing: boolean; lastRefreshed: Date | null }) {
  return (
    <div style={{ padding: "0 24px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{title}</h2>
        <span style={{ fontSize: 13, color: "var(--muted)" }}>{desc}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
        <button type="button" style={refreshBtn} aria-label={`Refresh ${title}`} title="Refresh" onClick={onRefresh} disabled={refreshing}>
          <RefreshIcon spinning={refreshing} />
        </button>
        {lastRefreshed && <span style={{ fontSize: 11, color: "var(--muted)" }}>Updated {lastRefreshed.toLocaleTimeString("en-IN")}</span>}
      </div>
    </div>
  );
}

export default function NewsPage() {
  const [general, setGeneral] = useState<GeneralNewsOut | null>(null);
  const [portfolio, setPortfolio] = useState<NewsFeedItemOut[] | null>(null);
  const [refreshingGeneral, setRefreshingGeneral] = useState(false);
  const [refreshingPortfolio, setRefreshingPortfolio] = useState(false);
  const [generalUpdatedAt, setGeneralUpdatedAt] = useState<Date | null>(null);
  const [portfolioUpdatedAt, setPortfolioUpdatedAt] = useState<Date | null>(null);

  const loadGeneral = () => api.get<GeneralNewsOut>("/v1/intelligence/general-news").then((r) => { setGeneral(r); setGeneralUpdatedAt(new Date()); }).catch(() => setGeneral({ digest: null, headlines: [] }));
  const loadPortfolio = () => api.get<NewsFeedItemOut[]>("/v1/intelligence/news-feed").then((r) => { setPortfolio(r); setPortfolioUpdatedAt(new Date()); }).catch(() => setPortfolio([]));

  useEffect(() => {
    loadGeneral();
    loadPortfolio();
  }, []);

  const refreshGeneral = async () => {
    setRefreshingGeneral(true);
    try {
      await api.post("/v1/intelligence/refresh-general-news");
      await loadGeneral();
    } catch {
      // keep showing the last successfully loaded data
    } finally {
      setRefreshingGeneral(false);
    }
  };

  const refreshPortfolio = async () => {
    setRefreshingPortfolio(true);
    try {
      await api.post("/v1/intelligence/refresh-news");
      await loadPortfolio();
    } catch {
      // keep showing the last successfully loaded data
    } finally {
      setRefreshingPortfolio(false);
    }
  };

  return (
    <div className="pf-body" style={{ width: "100%", flex: 1, padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 24 }}>
      <style>{"@keyframes pf-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }"}</style>
      <div>
        <h1 className="font-display" style={{ margin: "0 0 4px", fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>News</h1>
        <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>General market headlines, and recent news for everything you hold or watch.</p>
      </div>

      <section aria-label="General financial news" style={card}>
        <SectionHeader
          title="General financial news"
          desc="National and global markets — refreshed automatically a few times a day."
          onRefresh={refreshGeneral}
          refreshing={refreshingGeneral}
          lastRefreshed={generalUpdatedAt}
        />
        {general === null ? (
          <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>Loading…</p>
        ) : (
          <>
            {general.digest && (
              <div style={{ margin: "0 24px", padding: 16, borderRadius: 14, background: "var(--accent-soft)", color: "var(--fg)" }}>
                <p style={{ margin: 0, fontSize: 14 }}>{general.digest.summary}</p>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>Market digest · {new Date(general.digest.generated_at).toLocaleString("en-IN")}</span>
              </div>
            )}
            {general.headlines.length === 0 ? (
              <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>
                No general headlines yet — tap refresh to pull the latest, or wait for the next scheduled check.
              </p>
            ) : (
              <div>
                {general.headlines.map((n, i) => (
                  <a
                    key={i}
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, padding: "12px 24px", borderTop: "1px solid var(--line)", textDecoration: "none", color: "inherit" }}
                  >
                    <span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", marginRight: 8 }}>{n.scope}</span>
                      <span style={{ fontSize: 14 }}>{n.title}</span>
                    </span>
                    <span style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>{new Date(n.published_at).toLocaleDateString("en-IN")}</span>
                  </a>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <section aria-label="Your portfolio news" style={card}>
        <SectionHeader
          title="Your portfolio news"
          desc="Headlines for everything you hold or watch."
          onRefresh={refreshPortfolio}
          refreshing={refreshingPortfolio}
          lastRefreshed={portfolioUpdatedAt}
        />
        {portfolio === null ? (
          <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>Loading…</p>
        ) : portfolio.length === 0 ? (
          <p style={{ margin: "0 24px 16px", color: "var(--muted)", fontSize: 14 }}>
            No headlines yet — tap refresh, or add a holding or watchlist item to get started.
          </p>
        ) : (
          <div>
            {portfolio.map((n, i) => (
              <a
                key={i}
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, padding: "12px 24px", borderTop: "1px solid var(--line)", textDecoration: "none", color: "inherit" }}
              >
                <span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", marginRight: 8 }}>{n.asset_name}</span>
                  <span style={{ fontSize: 14 }}>{n.title}</span>
                </span>
                <span style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>{new Date(n.published_at).toLocaleDateString("en-IN")}</span>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
