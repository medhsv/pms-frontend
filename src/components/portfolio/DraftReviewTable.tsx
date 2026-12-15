"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { DraftTransaction } from "@/lib/types";

const inr = (n: string | number) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// Shared by eCAS and CSV import: both parse into the same DraftTransaction
// shape (see Plan/phase-2-multi-mode-ingestion.md) and both require an
// explicit confirm step — rows are never auto-committed on parse, and
// AI-fallback-parsed rows carry an extra warning so they get closer review.
export function DraftReviewTable({
  drafts,
  warnings,
  confirmPath,
  onDone,
  onCancel,
}: {
  drafts: DraftTransaction[];
  warnings: string[];
  confirmPath: string;
  onDone: (inserted: number, duplicates: number) => void;
  onCancel: () => void;
}) {
  const nonDupIndexes = drafts.map((d, i) => i).filter((i) => !drafts[i].duplicate);
  const [selected, setSelected] = useState<Set<number>>(new Set(nonDupIndexes));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const toggle = (i: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const confirm = async () => {
    setConfirming(true);
    setError("");
    try {
      const chosen = drafts.filter((_, i) => selected.has(i));
      const resp = await api.post<{ inserted: number; duplicates: number }>(confirmPath, { drafts: chosen });
      onDone(resp.inserted, resp.duplicates);
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to save transactions");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {warnings.map((w, i) => (
        <p key={i} style={{ margin: 0, padding: "10px 12px", borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", fontSize: 13 }}>
          {w}
        </p>
      ))}
      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
        {drafts.length} row{drafts.length === 1 ? "" : "s"} found · {selected.size} selected to import · already-logged rows are unchecked by default.
      </p>
      <div style={{ maxHeight: 360, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ width: 32 }} />
              <th style={{ textAlign: "left", padding: "8px 10px", color: "var(--muted)", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Asset</th>
              <th style={{ textAlign: "left", padding: "8px 10px", color: "var(--muted)", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Date</th>
              <th style={{ textAlign: "left", padding: "8px 10px", color: "var(--muted)", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Type</th>
              <th style={{ textAlign: "right", padding: "8px 10px", color: "var(--muted)", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Units</th>
              <th style={{ textAlign: "right", padding: "8px 10px", color: "var(--muted)", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {drafts.map((d, i) => (
              <tr key={i} style={{ opacity: d.duplicate ? 0.5 : 1 }}>
                <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--line)" }}>
                  <input type="checkbox" checked={selected.has(i)} onChange={() => toggle(i)} aria-label={`Include ${d.asset_name}`} />
                </td>
                <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--line)" }}>
                  {d.asset_name}
                  {d.is_approximate && <span style={{ marginLeft: 6, fontSize: 11, color: "var(--muted)" }}>~approx.</span>}
                  {d.duplicate && <span style={{ marginLeft: 6, fontSize: 11, color: "var(--muted)" }}>already logged</span>}
                </td>
                <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--line)" }}>{d.txn_date}</td>
                <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--line)" }}>{d.txn_type}</td>
                <td style={{ textAlign: "right", padding: "8px 10px", borderBottom: "1px solid var(--line)" }}>{d.units}</td>
                <td style={{ textAlign: "right", padding: "8px 10px", borderBottom: "1px solid var(--line)" }}>{inr(d.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <div style={{ display: "flex", gap: 10 }}>
        <button
          type="button"
          onClick={confirm}
          disabled={confirming || selected.size === 0}
          style={{ height: 42, padding: "0 16px", border: 0, borderRadius: 10, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
        >
          {confirming ? "Saving…" : `Import ${selected.size} transaction${selected.size === 1 ? "" : "s"}`}
        </button>
        <button type="button" onClick={onCancel} style={{ height: 42, padding: "0 16px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--panel)", color: "var(--fg)", font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}
