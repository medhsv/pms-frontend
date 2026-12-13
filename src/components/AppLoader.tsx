"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_MESSAGES = [
  "Securing your session…",
  "Fetching your holdings…",
  "Updating live prices…",
  "Building your dashboard…",
];

type AppLoaderProps = {
  /** Messages cycled through as progress advances. Defaults to a generic set. */
  messages?: string[];
  /** Restart the progress loop after completing instead of holding at 100%. */
  loop?: boolean;
};

export function AppLoader({ messages = DEFAULT_MESSAGES, loop = false }: AppLoaderProps) {
  const [pct, setPct] = useState(0);
  const [msgIndex, setMsgIndex] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);
  const [done, setDone] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const tick = setInterval(() => {
      setPct((prev) => {
        if (prev >= 100) return prev;
        const next = Math.min(100, prev + Math.max(0.6, (100 - prev) * 0.06 * (0.5 + Math.random())));
        const nextMsgIdx = Math.min(messages.length - 1, Math.floor((next / 100) * messages.length));
        setMsgIndex((curIdx) => {
          if (nextMsgIdx !== curIdx) {
            setFadeOut(true);
            clearTimeout(fadeTimer.current);
            fadeTimer.current = setTimeout(() => {
              setMsgIndex(nextMsgIdx);
              setFadeOut(false);
            }, 220);
          }
          return curIdx;
        });
        if (next > 99.4) {
          setDone(true);
          if (loop) {
            clearTimeout(holdTimer.current);
            holdTimer.current = setTimeout(() => {
              setPct(0);
              setMsgIndex(0);
              setDone(false);
            }, 1400);
          }
          return 100;
        }
        return next;
      });
    }, 140);
    return () => {
      clearInterval(tick);
      clearTimeout(fadeTimer.current);
      clearTimeout(holdTimer.current);
    };
  }, [messages, loop]);

  const roundedPct = Math.round(pct);
  const message = done ? "All set" : messages[msgIndex];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!done}
      style={{
        minHeight: "100vh",
        width: "100%",
        boxSizing: "border-box",
        background: "var(--bg)",
        color: "var(--fg)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        padding: "48px 24px",
        textAlign: "center",
      }}
    >
      <div style={{ position: "relative", width: 132, height: 132, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          <circle cx="66" cy="66" r="60" fill="none" stroke="var(--line)" strokeWidth="3" />
          <circle className="pf-ring" cx="66" cy="66" r="60" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="90 287" />
        </svg>
        <svg className="pf-breathe" width="76" height="76" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="var(--accent)" />
          <path className="pf-draw" d="M8 21l5-6 4 3 7-8" fill="none" stroke="var(--accent-fg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <h1 className="font-display" style={{ margin: 0, fontSize: 32, lineHeight: 1.2, fontWeight: 700, letterSpacing: "-0.02em" }}>
          Portfolio Manager
        </h1>
        <p className="pf-fade" style={{ margin: 0, minHeight: 24, fontSize: 16, color: "var(--muted)", opacity: fadeOut ? 0 : 1 }}>
          {message}
        </p>
      </div>

      <div style={{ width: "100%", maxWidth: 280, display: "flex", flexDirection: "column", gap: 10 }}>
        <div role="progressbar" aria-label="Loading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={roundedPct} style={{ height: 6, borderRadius: 999, background: "var(--seg)", overflow: "hidden" }}>
          <div className="pf-fill" style={{ height: "100%", width: `${roundedPct}%`, borderRadius: 999, background: "var(--accent)" }} />
        </div>
        <span className="pf-num" style={{ fontSize: 13, fontWeight: 600, color: "var(--muted)" }}>{roundedPct}%</span>
      </div>

      <p style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--muted)" }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        Secure, encrypted connection
      </p>
    </div>
  );
}
