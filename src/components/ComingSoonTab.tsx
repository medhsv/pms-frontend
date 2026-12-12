import Link from "next/link";

export function ComingSoonTab({ title }: { title: string }) {
  return (
    <div className="pf-body" style={{ maxWidth: 1376, margin: "0 auto", padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 24 }}>
      <h1 className="font-display" style={{ margin: 0, fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>{title}</h1>
      <div style={{ border: "1px dashed var(--line)", borderRadius: 20, minHeight: 360, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, textAlign: "center", padding: 32, color: "var(--muted)" }}>
        <span style={{ fontSize: 16, fontWeight: 600, color: "var(--fg)" }}>Coming in a later phase</span>
        <span style={{ maxWidth: 420 }}>
          {title} depends on the pricing and AI modules planned for Phase 3/4. The top bar stays the same everywhere — pick Dashboard to go back.
        </span>
        <Link href="/home" className="pf-primary" style={{ marginTop: 8, display: "inline-flex", alignItems: "center", height: 44, padding: "0 18px", borderRadius: 12, background: "var(--accent)", color: "var(--accent-fg)", fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
