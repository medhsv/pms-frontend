"use client";

import type { AssetClassKey } from "./classes";
import { ASSET_CLASS_GROUPS, ASSET_CLASSES } from "./classes";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

export function PortfolioSidebar({
  totals,
  selected,
  onSelect,
}: {
  totals: Record<AssetClassKey, number>;
  selected: AssetClassKey | "all";
  onSelect: (key: AssetClassKey | "all") => void;
}) {
  const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0);

  return (
    <nav
      className="pf-side"
      aria-label="Asset classes"
      style={{ flex: "1 1 272px", maxWidth: 272, background: "var(--panel)", borderRight: "1px solid var(--line)", padding: "20px 12px", display: "flex", flexDirection: "column", gap: 4, boxSizing: "border-box" }}
    >
      <div className="pf-side-head" style={{ padding: "4px 12px 16px", display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--muted)" }}>Asset classes</span>
        <span className="font-display" style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}>{inr(grandTotal)}</span>
        <span className="pf-side-label" style={{ fontSize: 12, color: "var(--muted)" }}>Total across {Object.keys(ASSET_CLASSES).length} classes</span>
      </div>

      <SideItem label="All assets" active={selected === "all"} value={grandTotal} onClick={() => onSelect("all")} />

      {ASSET_CLASS_GROUPS.map((group) => (
        <div key={group.key} className="pf-side-group" style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 10 }}>
          <span className="pf-side-label" style={{ padding: "6px 12px 2px", fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--muted)" }}>
            {group.label}
          </span>
          {group.classes.map((key) => (
            <SideItem
              key={key}
              label={ASSET_CLASSES[key].label}
              active={selected === key}
              value={totals[key] || 0}
              onClick={() => onSelect(key)}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}

function SideItem({ label, active, value, onClick }: { label: string; active: boolean; value: number; onClick: () => void }) {
  return (
    <button
      type="button"
      className="pf-side-item"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      style={{
        height: 44,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        padding: "0 12px",
        borderRadius: 12,
        border: 0,
        cursor: "pointer",
        font: "inherit",
        fontSize: 14,
        fontWeight: active ? 600 : 500,
        background: active ? "var(--accent-soft)" : "transparent",
        color: active ? "var(--accent)" : "var(--fg)",
        textAlign: "left",
      }}
    >
      <span>{label}</span>
      <span className="pf-side-val" style={{ fontSize: 13, color: active ? "var(--accent)" : "var(--muted)" }}>
        {value > 0 ? inr(value) : "—"}
      </span>
    </button>
  );
}
