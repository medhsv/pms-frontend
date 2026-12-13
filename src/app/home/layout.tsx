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
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--fg)", boxSizing: "border-box" }}>
      <TopBar />
      {children}
    </div>
  );
}
