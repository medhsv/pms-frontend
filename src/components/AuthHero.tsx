"use client";

import { useEffect, useRef, useState } from "react";

type TickItem = { label: string; c: number };

const TICK_LABELS = [
  "Large-cap equity",
  "Mid-cap equity",
  "Small-cap equity",
  "Flexi-cap funds",
  "Corporate debt",
  "Gold",
  "International equity",
  "Liquid funds",
];

const TOASTS = [
  { title: "SIP executed", body: "₹5,000 invested in a flexi-cap fund" },
  { title: "Dividend credited", body: "₹1,240 added to your cash balance" },
  { title: "Goal on track", body: "Home down-payment is 62% funded" },
  { title: "Rebalance ready", body: "Equity is 4% above your target mix" },
];

function makeRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const inr = (n: number) => "₹" + Math.abs(n).toLocaleString("en-IN");

export function AuthHero() {
  const rngRef = useRef(makeRng(20261212));
  const seriesRef = useRef<number[]>([]);
  const tickRef = useRef<TickItem[]>([]);
  const [, forceTick] = useState(0);
  const [toastIndex, setToastIndex] = useState(0);
  const [toastOff, setToastOff] = useState(false);

  if (seriesRef.current.length === 0) {
    const rnd = rngRef.current;
    let v = 100;
    const a: number[] = [];
    for (let i = 0; i < 48; i++) {
      v += 0.12 + Math.sin(i / 4) * 0.35 + (rnd() - 0.5) * 1.3;
      a.push(v);
    }
    seriesRef.current = a;
    tickRef.current = TICK_LABELS.map((label) => ({ label, c: (rnd() - 0.5) * 1.6 }));
  }

  useEffect(() => {
    const tickTimer = setInterval(() => {
      const rnd = rngRef.current;
      const a = seriesRef.current;
      a.push(a[a.length - 1] + 0.1 + (rnd() - 0.5) * 1.6);
      a.shift();
      tickRef.current = tickRef.current.map((t) => ({
        ...t,
        c: Math.round((t.c + (rnd() - 0.5) * 0.18) * 100) / 100,
      }));
      forceTick((n) => n + 1);
    }, 1500);

    const toastTimer = setInterval(() => {
      setToastOff(true);
      setTimeout(() => {
        setToastIndex((i) => (i + 1) % TOASTS.length);
        setToastOff(false);
      }, 380);
    }, 4200);

    return () => {
      clearInterval(tickTimer);
      clearInterval(toastTimer);
    };
  }, []);

  const a = seriesRef.current;
  const W = 480, H = 150, P = 10;
  const mn = Math.min(...a), mx = Math.max(...a), rg = mx - mn || 1;
  const pts = a.map((v, i) => [(i / (a.length - 1)) * W, P + (1 - (v - mn) / rg) * (H - 2 * P)]);
  const line = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const last = pts[pts.length - 1];

  const startV = 1784320;
  const value = Math.round((startV * a[a.length - 1]) / a[0]);
  const diff = value - startV;
  const pct = (diff / startV) * 100;
  const up = diff >= 0;

  const toast = TOASTS[toastIndex];

  return (
    <section
      className="pf-hero"
      aria-label="Live portfolio preview"
      style={{ flex: "1 1 560px", minWidth: 0, background: "var(--hero)", padding: "40px 56px 0", display: "flex", flexDirection: "column", gap: 28, boxSizing: "border-box", overflow: "hidden" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="var(--accent)" />
          <path d="M8 21l5-6 4 3 7-8" fill="none" stroke="var(--accent-fg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-display" style={{ fontWeight: 700, fontSize: 19, letterSpacing: "-0.01em" }}>
          Portfolio Manager
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 560 }}>
        <h2 className="font-display" style={{ margin: 0, fontSize: 38, lineHeight: 1.15, fontWeight: 600, letterSpacing: "-0.02em" }}>
          Your whole portfolio, live in one view.
        </h2>
        <p style={{ margin: 0, fontSize: 16, color: "var(--muted)" }}>
          Stocks, mutual funds, debt and gold — tracked together and updated as markets move.
        </p>
      </div>

      <div style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: "22px 24px", boxShadow: "var(--shadow)", maxWidth: 560, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--muted)" }}>Total portfolio value</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 600, color: "var(--accent)", background: "var(--accent-soft)", padding: "4px 10px", borderRadius: 999 }}>
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" style={{ overflow: "visible" }}>
              <circle className="pf-pulse" cx="5" cy="5" r="3" fill="var(--accent)" />
              <circle cx="5" cy="5" r="3" fill="var(--accent)" />
            </svg>
            Live · sample data
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
          <span className="pf-num font-display" style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}>
            {inr(value)}
          </span>
          <span className="pf-num" style={{ fontSize: 14, fontWeight: 600, color: up ? "var(--up)" : "var(--down)" }}>
            {(up ? "▲ +" : "▼ −") + inr(diff) + " (" + Math.abs(pct).toFixed(2) + "%) today"}
          </span>
        </div>
        <svg viewBox="0 0 480 150" preserveAspectRatio="none" role="img" aria-label="Portfolio value trend, sample data" style={{ width: "100%", height: 130, display: "block", overflow: "visible" }}>
          <line x1="0" y1="37" x2="480" y2="37" stroke="var(--line)" strokeDasharray="3 5" />
          <line x1="0" y1="75" x2="480" y2="75" stroke="var(--line)" strokeDasharray="3 5" />
          <line x1="0" y1="113" x2="480" y2="113" stroke="var(--line)" strokeDasharray="3 5" />
          <path d={area} fill="var(--accent)" fillOpacity="0.1" />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <circle cx={last[0].toFixed(1)} cy={last[1].toFixed(1)} r="4.5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
        </svg>
        <div style={{ display: "flex", height: 8, borderRadius: 999, overflow: "hidden", gap: 3 }}>
          <div style={{ width: "52%", background: "var(--accent)" }} />
          <div style={{ width: "28%", background: "var(--c2)" }} />
          <div style={{ width: "13%", background: "var(--c3)" }} />
          <div style={{ width: "7%", background: "var(--c4)" }} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", fontSize: 12, color: "var(--muted)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--accent)" }} />Stocks 52%</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--c2)" }} />Mutual funds 28%</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--c3)" }} />Debt 13%</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--c4)" }} />Gold 7%</span>
        </div>
      </div>

      <div
        className="pf-toast pf-hide-sm"
        aria-live="polite"
        style={{ opacity: toastOff ? 0 : 1, transform: toastOff ? "translateY(6px)" : "translateY(0)", maxWidth: 400, display: "flex", alignItems: "center", gap: 12, background: "var(--card)", border: "1px solid var(--line)", borderRadius: 14, padding: "12px 16px", boxShadow: "var(--shadow)" }}
      >
        <span style={{ flex: "none", width: 34, height: 34, borderRadius: 10, background: "var(--accent-soft)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
        </span>
        <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{toast.title}</span>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>{toast.body}</span>
        </span>
      </div>

      <div style={{ margin: "auto -56px 0", borderTop: "1px solid var(--line)", overflow: "hidden", padding: "14px 0" }}>
        <div className="pf-marquee" style={{ display: "flex", width: "max-content" }}>
          {[...tickRef.current, ...tickRef.current].map((t, i) => (
            <span key={i} className="pf-num" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "0 22px", fontSize: 13, whiteSpace: "nowrap", borderRight: "1px solid var(--line)" }}>
              <span style={{ color: "var(--muted)" }}>{t.label}</span>
              <span style={{ fontWeight: 600, color: t.c >= 0 ? "var(--up)" : "var(--down)" }}>
                {(t.c >= 0 ? "▲" : "▼") + " " + Math.abs(t.c).toFixed(2) + "%"}
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
