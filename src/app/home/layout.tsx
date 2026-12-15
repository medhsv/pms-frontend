"use client";

import { AppLoader } from "@/components/AppLoader";
import { TopBar } from "@/components/TopBar";
import { UserProvider, useUser } from "@/components/UserProvider";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <HomeShell>{children}</HomeShell>
    </UserProvider>
  );
}

function HomeShell({ children }: { children: React.ReactNode }) {
  const { loading } = useUser();

  if (loading) return <AppLoader />;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--fg)", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <TopBar />
      {/*
        flex: 1 makes this wrapper (and the page it contains, via the matching
        flex: 1 each page's own root sets) consume all vertical space left
        after the top bar, instead of only as much as the page's own content
        needs — the same "no blank space below shorter content" fix used on
        the auth screen (min-height: 100vh there), generalized for a layout
        that has a top bar above the page instead of being full-viewport
        itself. See design/HANDOFF.md: layout proportions are a styling
        reference only, never a literal sizing reference.
      */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
    </div>
  );
}
