import { UserProvider } from "@/components/UserProvider";
import { TopBar } from "@/components/TopBar";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--fg)", boxSizing: "border-box" }}>
        <TopBar />
        {children}
      </div>
    </UserProvider>
  );
}
