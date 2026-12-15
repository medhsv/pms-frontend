"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { useUser } from "./UserProvider";
import { api } from "@/lib/api";
import { displayName, initials } from "@/lib/types";

const ICONS: Record<string, string> = {
  dashboard: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  insights: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",
  news: "M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3",
  portfolio: "M3 7h18v13H3zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18",
  goals: "M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  watchlist: "M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
};

const TABS = [
  { id: "dashboard", label: "Dashboard", href: "/home" },
  { id: "insights", label: "AI Insights", href: "/home/insights" },
  { id: "news", label: "News", href: "/home/news" },
  { id: "portfolio", label: "Portfolio Manager", href: "/home/portfolio" },
  { id: "goals", label: "Goals", href: "/home/goals" },
  { id: "watchlist", label: "Watchlist", href: "/home/watchlist" },
];

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);

  const signOut = async () => {
    try {
      await api.post("/v1/auth/logout");
    } catch {
      // already logged out / expired token — still proceed to /auth below
    } finally {
      router.push("/auth");
    }
  };

  return (
    <header className="pf-bar" style={{ background: "var(--panel)", borderBottom: "1px solid var(--line)", padding: "12px 32px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 32px", boxSizing: "border-box" }}>
      <Link href="/home" aria-label="Portfolio Manager home" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "var(--fg)", flex: "none" }}>
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="var(--accent)" /><path d="M8 21l5-6 4 3 7-8" fill="none" stroke="var(--accent-fg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span className="font-display" style={{ fontWeight: 700, fontSize: 19, letterSpacing: "-0.01em" }}>Portfolio Manager</span>
      </Link>

      <nav className="pf-tabs" aria-label="Main" style={{ display: "flex", gap: 4, flex: "1 1 auto", minWidth: 0 }}>
        {TABS.map((t) => {
          const current = t.id === "dashboard" ? pathname === "/home" : pathname.startsWith(t.href);
          return (
            <Link key={t.id} href={t.href} className="pf-tab" aria-current={current ? "page" : undefined} style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: 8, height: 44, padding: "0 16px", borderRadius: 12, background: current ? "var(--accent-soft)" : "transparent", color: current ? "var(--accent)" : "var(--muted)", fontSize: 15, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[t.id]} /></svg>
              {t.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginLeft: "auto", flex: "none" }}>
        <ThemeToggle />
        <span aria-hidden="true" style={{ width: 1, height: 28, background: "var(--line)" }} />

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="pf-ghost"
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`Account menu for ${user ? displayName(user) : "your account"}`}
            style={{ display: "inline-flex", alignItems: "center", gap: 10, height: 48, padding: "0 10px 0 6px", borderRadius: 14, border: "1px solid transparent", background: "transparent", color: "var(--fg)", font: "inherit", cursor: "pointer" }}
          >
            <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: 999, background: "var(--accent-soft)", color: "var(--accent)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, letterSpacing: "0.02em" }}>
              {user ? initials(user) : "··"}
            </span>
            <span className="pf-uname" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.25 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{user ? displayName(user) : ""}</span>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Individual investor</span>
            </span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: menuOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .2s ease" }}><path d="M6 9l6 6 6-6" /></svg>
          </button>

          {menuOpen && (
            <>
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} style={{ position: "fixed", inset: 0, background: "transparent", border: 0, cursor: "default", zIndex: 20 }} />
              <div role="menu" className="pf-pop" style={{ position: "absolute", right: 0, top: 56, width: 260, background: "var(--card)", border: "1px solid var(--line)", borderRadius: 16, boxShadow: "var(--shadow)", padding: 8, zIndex: 30, display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 10px 12px" }}>
                  <span aria-hidden="true" style={{ width: 40, height: 40, flex: "none", borderRadius: 999, background: "var(--accent-soft)", color: "var(--accent)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700 }}>{user ? initials(user) : "··"}</span>
                  <span style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.3 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{user ? displayName(user) : ""}</span>
                    <span style={{ fontSize: 13, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.email}</span>
                  </span>
                </div>
                <span aria-hidden="true" style={{ height: 1, background: "var(--line)", margin: "0 6px 4px" }} />
                <button type="button" role="menuitem" className="pf-menu-item" onClick={() => setMenuOpen(false)} style={{ display: "flex", alignItems: "center", gap: 12, height: 44, padding: "0 10px", border: 0, borderRadius: 10, background: "transparent", color: "var(--fg)", font: "inherit", fontSize: 14, fontWeight: 500, cursor: "pointer", textAlign: "left" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
                  Settings
                </button>
                <button type="button" role="menuitem" className="pf-menu-item" onClick={signOut} style={{ display: "flex", alignItems: "center", gap: 12, height: 44, padding: "0 10px", border: 0, borderRadius: 10, background: "transparent", color: "var(--danger)", font: "inherit", fontSize: 14, fontWeight: 500, cursor: "pointer", textAlign: "left" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
