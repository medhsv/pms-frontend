"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AiPreferencesOut, GoalAssessmentOut, GoalOut } from "@/lib/types";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
const card: React.CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", gap: 16 };
const input: React.CSSProperties = { height: 42, boxSizing: "border-box", padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--field)", color: "var(--fg)", font: "inherit", fontSize: 14, outline: "none" };
const primaryBtn: React.CSSProperties = { height: 42, padding: "0 16px", border: 0, borderRadius: 10, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer" };
const ghostBtn: React.CSSProperties = { height: 36, padding: "0 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--panel)", color: "var(--fg)", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function GoalsPage() {
  const [goals, setGoals] = useState<GoalOut[]>([]);
  const [preferences, setPreferences] = useState<AiPreferencesOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);

  const reload = () => {
    setLoading(true);
    Promise.all([
      api.get<GoalOut[]>("/v1/goals"),
      api.get<AiPreferencesOut>("/v1/ai-preferences"),
    ])
      .then(([g, p]) => {
        setGoals(g);
        setPreferences(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  const removeGoal = async (id: string) => {
    await api.delete(`/v1/goals/${id}`);
    reload();
  };

  return (
    <div className="pf-body" style={{ width: "100%", flex: 1, padding: "32px 32px 48px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", gap: 24 }}>
      <div style={{ flex: "999 1 480px", minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <h1 className="font-display" style={{ margin: "0 0 4px", fontSize: 32, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>Goals</h1>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
              Set a target corpus and allocation — the gap math is computed by Python from your real holdings; the AI only narrates it.
            </p>
          </div>
          <button type="button" style={primaryBtn} onClick={() => setPanelOpen(true)}>Add goal</button>
        </div>

        {preferences && <PreferencesCard preferences={preferences} onSaved={reload} />}

        {loading ? (
          <p style={{ color: "var(--muted)" }}>Loading…</p>
        ) : goals.length === 0 ? (
          <div style={{ ...card, alignItems: "center", textAlign: "center", padding: 48 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>No goals yet</span>
            <span style={{ color: "var(--muted)", fontSize: 14, maxWidth: "50ch" }}>
              Add a target corpus and date — e.g. retirement, a house down payment — to get a periodic gap health check.
            </span>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {goals.map((g) => (
              <GoalCard key={g.id} goal={g} onDeleted={() => removeGoal(g.id)} />
            ))}
          </div>
        )}
      </div>

      {panelOpen && (
        <aside className="pf-slide" style={{ flex: "1 1 340px", maxWidth: 440, background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 16, height: "fit-content" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Add goal</h2>
            <button type="button" className="pf-close" aria-label="Close" onClick={() => setPanelOpen(false)} style={{ width: 32, height: 32, borderRadius: 10, border: 0, background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 18 }}>×</button>
          </div>
          <AddGoalForm onDone={() => { setPanelOpen(false); reload(); }} />
        </aside>
      )}
    </div>
  );
}

function PreferencesCard({ preferences, onSaved }: { preferences: AiPreferencesOut; onSaved: () => void }) {
  const [frequency, setFrequency] = useState(preferences.review_frequency);
  const [preferredDay, setPreferredDay] = useState<number>(preferences.preferred_day ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await api.put("/v1/ai-preferences", { review_frequency: frequency, preferred_day: frequency === "DAILY" || frequency === "MANUAL" ? null : preferredDay });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={card}>
      <div>
        <h2 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 600 }}>Review cadence</h2>
        <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>
          How often the nightly job re-runs your goal assessments automatically. MANUAL means only when you tap &quot;Assess now&quot;.
          {preferences.next_due_at && frequency !== "MANUAL" && <> Next due {new Date(preferences.next_due_at).toLocaleString("en-IN")}.</>}
        </p>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <select style={input} value={frequency} onChange={(e) => setFrequency(e.target.value)}>
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly</option>
          <option value="MONTHLY">Monthly</option>
          <option value="MANUAL">Manual only</option>
        </select>
        {frequency === "WEEKLY" && (
          <select style={input} value={preferredDay} onChange={(e) => setPreferredDay(Number(e.target.value))}>
            {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        )}
        {frequency === "MONTHLY" && (
          <input style={{ ...input, width: 100 }} type="number" min={1} max={28} value={preferredDay} onChange={(e) => setPreferredDay(Number(e.target.value))} placeholder="Day of month" />
        )}
        <button type="button" style={ghostBtn} onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      </div>
    </div>
  );
}

function GoalCard({ goal, onDeleted }: { goal: GoalOut; onDeleted: () => void }) {
  const [assessments, setAssessments] = useState<GoalAssessmentOut[] | null>(null);
  const [assessing, setAssessing] = useState(false);
  const [error, setError] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const loadAssessments = () => {
    api.get<GoalAssessmentOut[]>(`/v1/goals/${goal.id}/assessments`).then(setAssessments).catch(() => setAssessments([]));
  };

  useEffect(() => {
    loadAssessments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal.id]);

  const assessNow = async () => {
    setAssessing(true);
    setError("");
    try {
      await api.post(`/v1/goals/${goal.id}/assess`);
      loadAssessments();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Could not generate an assessment right now");
    } finally {
      setAssessing(false);
    }
  };

  const latest = assessments && assessments.length > 0 ? assessments[0] : null;
  const allocationEntries = Object.entries(goal.target_allocation);

  return (
    <div style={card}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
        <div>
          <span style={{ fontSize: 16, fontWeight: 600 }}>{goal.name}</span>
          <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13 }}>
            Target {inr(Number(goal.target_amount))} by {goal.target_date}
            {goal.monthly_sip && <> · committed SIP {inr(Number(goal.monthly_sip))}/mo</>}
          </p>
          <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13 }}>
            Target mix: {allocationEntries.map(([tier, pct]) => `${tier.replace("_", " ")} ${pct}%`).join(" · ")}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <button type="button" style={ghostBtn} onClick={assessNow} disabled={assessing}>{assessing ? "Assessing…" : "Assess now"}</button>
          <button type="button" style={ghostBtn} onClick={onDeleted}>Delete</button>
        </div>
      </div>

      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}

      {latest ? (
        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{latest.ai_narrative.headline as string}</span>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>{new Date(latest.generated_at).toLocaleDateString("en-IN")}</span>
          </div>
          <p style={{ margin: 0, fontSize: 14 }}>{latest.ai_narrative.narrative as string}</p>
          {Array.isArray(latest.ai_narrative.checklist) && (latest.ai_narrative.checklist as string[]).length > 0 && (
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: "var(--muted)" }}>
              {(latest.ai_narrative.checklist as string[]).map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          )}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: "var(--muted)" }}>
            <span>Months remaining: {latest.metrics_snapshot.months_remaining as number}</span>
            <span>Required SIP: {inr(Number(latest.metrics_snapshot.required_monthly_sip))}/mo</span>
          </div>
          {assessments && assessments.length > 1 && (
            <button type="button" style={{ ...ghostBtn, alignSelf: "flex-start" }} onClick={() => setShowHistory((v) => !v)}>
              {showHistory ? "Hide" : "Show"} history ({assessments.length - 1} more)
            </button>
          )}
          {showHistory && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(assessments ?? []).slice(1).map((a) => (
                <div key={a.id} style={{ fontSize: 13, color: "var(--muted)", borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                  <span style={{ fontWeight: 600 }}>{new Date(a.generated_at).toLocaleDateString("en-IN")}:</span> {a.ai_narrative.headline as string}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p style={{ margin: 0, color: "var(--muted)", fontSize: 13, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
          No assessment yet — tap &quot;Assess now&quot; or wait for the next scheduled review.
        </p>
      )}
    </div>
  );
}

function AddGoalForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [largeCap, setLargeCap] = useState("50");
  const [midCap, setMidCap] = useState("30");
  const [smallCap, setSmallCap] = useState("20");
  const [monthlySip, setMonthlySip] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetAmount || !targetDate) {
      setError("Fill in the name, target amount and target date.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post("/v1/goals", {
        name: name.trim(),
        target_amount: Number(targetAmount),
        target_date: targetDate,
        target_allocation: { LARGE_CAP: Number(largeCap) || 0, MID_CAP: Number(midCap) || 0, SMALL_CAP: Number(smallCap) || 0 },
        monthly_sip: monthlySip ? Number(monthlySip) : null,
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Failed to add goal");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <input style={input} placeholder="Goal name (e.g. Retirement)" value={name} onChange={(e) => setName(e.target.value)} />
      <input style={input} type="number" step="0.01" placeholder="Target corpus (₹)" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} />
      <input style={input} type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
      <input style={input} type="number" step="0.01" placeholder="Committed monthly SIP (₹, optional)" value={monthlySip} onChange={(e) => setMonthlySip(e.target.value)} />
      <span style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Target market-cap allocation (%)</span>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        <input style={input} type="number" placeholder="Large cap" value={largeCap} onChange={(e) => setLargeCap(e.target.value)} />
        <input style={input} type="number" placeholder="Mid cap" value={midCap} onChange={(e) => setMidCap(e.target.value)} />
        <input style={input} type="number" placeholder="Small cap" value={smallCap} onChange={(e) => setSmallCap(e.target.value)} />
      </div>
      {error && <span style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
      <button type="submit" style={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Add goal"}</button>
    </form>
  );
}
