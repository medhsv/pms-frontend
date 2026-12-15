"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { AssetInsightOut } from "@/lib/types";

const card: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", gap: 10 };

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

export default function InsightsPage() {
  const [insights, setInsights] = useState<AssetInsightOut[] | null>(null);

  useEffect(() => {
    api.get<AssetInsightOut[]>("/v1/intelligence/insights-feed").then(setInsights).catch(() => setInsights([]));
  }, []);

  return (
    <div className="pf-body" style={{ width: "100%", flex: 1, padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <h1 className="font-display" style={{ margin: "0 0 4px", fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>AI Insights</h1>
        <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
          One AI-generated read per asset you hold or watch, refreshed nightly whenever there&apos;s fresh news — summary, impact tag, and similar assets to compare against.
        </p>
      </div>

      {insights === null ? (
        <p style={{ color: "var(--muted)" }}>Loading…</p>
      ) : insights.length === 0 ? (
        <div style={{ ...card, alignItems: "center", textAlign: "center", padding: 48 }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>No insights yet</span>
          <span style={{ color: "var(--muted)", fontSize: 14, maxWidth: "50ch" }}>
            Insights appear here the first night there&apos;s fresh news for something you hold or watch. Add a holding or a watchlist item to get started.
          </span>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          {insights.map((i) => (
            <div key={i.asset_id} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{i.asset_name}</span>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>{new Date(i.generated_at).toLocaleDateString("en-IN")}</span>
              </div>
              {i.sentiment_tag && (
                <span style={{ fontSize: 12, fontWeight: 700, color: SENTIMENT_COLOR[i.sentiment_tag] || "var(--muted)" }}>
                  {SENTIMENT_LABEL[i.sentiment_tag] || i.sentiment_tag}
                </span>
              )}
              <p style={{ margin: 0, fontSize: 14 }}>{i.summary}</p>
              {i.similar_assets.length > 0 && (
                <span style={{ fontSize: 13, color: "var(--muted)" }}>
                  Similar: {i.similar_assets.map((s) => (s as { name?: string }).name).filter(Boolean).join(", ")}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
