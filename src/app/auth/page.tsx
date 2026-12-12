"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthHero } from "@/components/AuthHero";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { api, ApiError } from "@/lib/api";
import type { AuthResponse, UserOut } from "@/lib/types";

type Mode = "signin" | "signup";
type Step = "email" | "otp" | "profile" | "done";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [gBusy, setGBusy] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [user, setUser] = useState<UserOut | null>(null);
  const [profileForm, setProfileForm] = useState({ first_name: "", middle_name: "", last_name: "", date_of_birth: "", mobile_number: "" });
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const signin = mode === "signin";

  const startCountdown = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(30);
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current); }, []);

  const resetAuthState = () => {
    setStep("email");
    setError("");
    setOtp("");
    setLoading(false);
  };

  const applyAuthResponse = (resp: AuthResponse) => {
    setUser(resp.user);
    if (resp.profile_complete) {
      setStep("done");
    } else {
      setProfileForm({
        first_name: resp.user.first_name || "",
        middle_name: resp.user.middle_name || "",
        last_name: resp.user.last_name || "",
        date_of_birth: resp.user.date_of_birth || "",
        mobile_number: resp.user.mobile_number || "",
      });
      setStep("profile");
    }
  };

  const genOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!EMAIL_RE.test(email.trim())) {
      setError(email.trim() ? "Enter a valid email address, like name@example.com." : "Enter your email address to get a code.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post("/v1/auth/email/request-otp", { email: email.trim() });
      setStep("otp");
      setOtp("");
      startCountdown();
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (otp.length < 6) {
      setError("Enter all 6 digits of the code.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await api.post<AuthResponse>("/v1/auth/email/verify-otp", { email: email.trim(), otp });
      if (countdownRef.current) clearInterval(countdownRef.current);
      applyAuthResponse(resp);
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setGBusy(true);
    setError("");
    try {
      const resp = await api.post<AuthResponse>("/v1/auth/google", { id_token: idToken });
      applyAuthResponse(resp);
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Google sign-in failed. Try again.");
    } finally {
      setGBusy(false);
    }
  };

  const submitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!profileForm.first_name.trim() || !profileForm.last_name.trim() || !profileForm.date_of_birth || !profileForm.mobile_number.trim()) {
      setError("First name, last name, date of birth and mobile number are required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await api.patch<AuthResponse>("/v1/users/me", {
        first_name: profileForm.first_name.trim(),
        middle_name: profileForm.middle_name.trim() || null,
        last_name: profileForm.last_name.trim(),
        date_of_birth: profileForm.date_of_birth,
        mobile_number: profileForm.mobile_number.trim(),
      });
      setUser(resp.user);
      setStep("done");
    } catch (err) {
      setError(err instanceof ApiError ? String(err.detail) : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (step !== "done") return;
    const timer = setTimeout(() => router.push("/home"), 900);
    return () => clearTimeout(timer);
  }, [step, router]);

  const inputBorder = error ? "var(--danger)" : "var(--line)";

  return (
    <div style={{ width: "100%", minHeight: "100vh", display: "flex", flexWrap: "wrap", background: "var(--bg)", color: "var(--fg)", boxSizing: "border-box" }}>
      <AuthHero />

      <main style={{ flex: "1 1 440px", minWidth: 0, display: "flex", flexDirection: "column", padding: "28px 40px 32px", boxSizing: "border-box", background: "var(--panel)", gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12 }}>
          <ThemeToggle labeled />
        </div>

        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 28 }}>
            {step !== "profile" && step !== "done" && (
              <div role="group" aria-label="Choose sign in or sign up" style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", padding: 4, borderRadius: 14, background: "var(--seg)", border: "1px solid var(--line)" }}>
                <span aria-hidden="true" className="pf-thumb" style={{ position: "absolute", top: 4, bottom: 4, left: 4, width: "calc(50% - 4px)", borderRadius: 10, background: "var(--thumb)", boxShadow: "var(--shadow)", transform: signin ? "translateX(0%)" : "translateX(100%)" }} />
                <button type="button" onClick={() => { setMode("signin"); resetAuthState(); }} aria-pressed={signin} style={{ position: "relative", height: 44, border: 0, background: "none", font: "inherit", fontSize: 15, fontWeight: 600, color: signin ? "var(--fg)" : "var(--muted)", cursor: "pointer", borderRadius: 10 }}>Sign In</button>
                <button type="button" onClick={() => { setMode("signup"); resetAuthState(); }} aria-pressed={!signin} style={{ position: "relative", height: 44, border: 0, background: "none", font: "inherit", fontSize: 15, fontWeight: 600, color: !signin ? "var(--fg)" : "var(--muted)", cursor: "pointer", borderRadius: 10 }}>Sign Up</button>
              </div>
            )}

            {step === "email" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <h1 className="font-display" style={{ margin: 0, fontSize: 30, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>
                    {signin ? "Welcome back" : "Create your account"}
                  </h1>
                  <p style={{ margin: 0, color: "var(--muted)" }}>
                    {signin ? "Sign in with a one-time code sent to your email." : "Sign up with your email — we’ll send a code to verify it."}
                  </p>
                </div>

                <form onSubmit={genOtp} noValidate style={{ display: "flex", flexDirection: "column", gap: 16, margin: 0 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <label htmlFor="pf-email" style={{ fontSize: 14, fontWeight: 600 }}>Email ID</label>
                    <div style={{ position: "relative" }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", left: 14, top: 15 }}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
                      <input id="pf-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} aria-invalid={Boolean(error)} style={{ width: "100%", boxSizing: "border-box", height: 48, padding: "0 14px 0 42px", borderRadius: 12, border: `1px solid ${inputBorder}`, background: "var(--field)", color: "var(--fg)", font: "inherit", fontSize: 15, outline: "none" }} />
                    </div>
                    {error && <span role="alert" style={{ fontSize: 13, color: "var(--danger)" }}>{error}</span>}
                  </div>
                  <button type="submit" className="pf-primary" disabled={loading} style={{ height: 48, border: 0, borderRadius: 12, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 15, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                    {loading ? (<><svg className="pf-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg><span>Sending code…</span></>) : <span>Generate OTP</span>}
                  </button>
                </form>

                <div style={{ display: "flex", alignItems: "center", gap: 14, color: "var(--muted)", fontSize: 13 }}>
                  <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
                  <span>or</span>
                  <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
                </div>

                <GoogleSignInButton label={signin ? "Sign in with Google" : "Sign up with Google"} busy={gBusy} onCredential={handleGoogleCredential} />

                {signin ? (
                  <p style={{ margin: 0, textAlign: "center", fontSize: 14, color: "var(--muted)" }}>New here? <button type="button" className="pf-link" onClick={() => { setMode("signup"); resetAuthState(); }}>Create an account</button></p>
                ) : (
                  <>
                    <p style={{ margin: 0, textAlign: "center", fontSize: 14, color: "var(--muted)" }}>Already have an account? <button type="button" className="pf-link" onClick={() => { setMode("signin"); resetAuthState(); }}>Sign in</button></p>
                    <p style={{ margin: 0, textAlign: "center", fontSize: 12, color: "var(--muted)" }}>By continuing you agree to the Terms of Service and Privacy Policy.</p>
                  </>
                )}
              </div>
            )}

            {step === "otp" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <button type="button" className="pf-link" onClick={() => { if (countdownRef.current) clearInterval(countdownRef.current); setStep("email"); setOtp(""); setError(""); }} style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, minHeight: 32 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                  Change email
                </button>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <h1 className="font-display" style={{ margin: 0, fontSize: 30, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>Check your inbox</h1>
                  <p style={{ margin: 0, color: "var(--muted)" }}>Enter the 6-digit code we sent to <strong style={{ color: "var(--fg)", fontWeight: 600 }}>{email.trim() || "you@example.com"}</strong>.</p>
                </div>
                <form onSubmit={verify} noValidate style={{ display: "flex", flexDirection: "column", gap: 16, margin: 0 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <label htmlFor="pf-otp" style={{ fontSize: 14, fontWeight: 600 }}>One-time password</label>
                    <input id="pf-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }} className="pf-num" style={{ width: "100%", boxSizing: "border-box", height: 56, padding: "0 18px", borderRadius: 12, border: `1px solid ${inputBorder}`, background: "var(--field)", color: "var(--fg)", font: "inherit", fontFamily: "var(--font-space-grotesk)", fontSize: 26, fontWeight: 600, letterSpacing: "0.6em", textAlign: "center", outline: "none" }} />
                    {error && <span role="alert" style={{ fontSize: 13, color: "var(--danger)" }}>{error}</span>}
                  </div>
                  <button type="submit" className="pf-primary" disabled={loading} style={{ height: 48, border: 0, borderRadius: 12, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 15, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                    {loading ? (<><svg className="pf-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg><span>Verifying…</span></>) : <span>{signin ? "Verify & sign in" : "Verify & create account"}</span>}
                  </button>
                </form>
                <p className="pf-num" style={{ margin: 0, textAlign: "center", fontSize: 14, color: "var(--muted)" }}>
                  {countdown === 0 ? (
                    <>Didn’t get it? <button type="button" className="pf-link" onClick={async () => { setOtp(""); setError(""); try { await api.post("/v1/auth/email/request-otp", { email: email.trim() }); } catch { /* resend best-effort */ } startCountdown(); }}>Resend code</button></>
                  ) : (
                    <>Resend code in 0:{String(countdown).padStart(2, "0")}</>
                  )}
                </p>
              </div>
            )}

            {step === "profile" && (
              <form onSubmit={submitProfile} noValidate style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <h1 className="font-display" style={{ margin: 0, fontSize: 30, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" }}>Complete your profile</h1>
                  <p style={{ margin: 0, color: "var(--muted)" }}>Just a few more details before you get started.</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <Field label="First name" value={profileForm.first_name} onChange={(v) => setProfileForm((f) => ({ ...f, first_name: v }))} />
                  <Field label="Last name" value={profileForm.last_name} onChange={(v) => setProfileForm((f) => ({ ...f, last_name: v }))} />
                </div>
                <Field label="Middle name (optional)" value={profileForm.middle_name} onChange={(v) => setProfileForm((f) => ({ ...f, middle_name: v }))} />
                <Field label="Date of birth" type="date" value={profileForm.date_of_birth} onChange={(v) => setProfileForm((f) => ({ ...f, date_of_birth: v }))} />
                <Field label="Mobile number" type="tel" value={profileForm.mobile_number} onChange={(v) => setProfileForm((f) => ({ ...f, mobile_number: v }))} />
                {error && <span role="alert" style={{ fontSize: 13, color: "var(--danger)" }}>{error}</span>}
                <button type="submit" className="pf-primary" disabled={loading} style={{ height: 48, border: 0, borderRadius: 12, background: "var(--accent)", color: "var(--accent-fg)", font: "inherit", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
                  {loading ? "Saving…" : "Continue"}
                </button>
              </form>
            )}

            {step === "done" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 16 }}>
                <span style={{ width: 64, height: 64, borderRadius: 20, background: "var(--accent-soft)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
                </span>
                <h1 className="font-display" style={{ margin: 0, fontSize: 28, fontWeight: 600 }}>{signin ? "You’re signed in" : "Your account is ready"}</h1>
                <p style={{ margin: 0, color: "var(--muted)" }}>Taking you to your dashboard…</p>
                <button type="button" onClick={() => router.push("/home")} className="pf-primary" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", height: 48, padding: "0 24px", borderRadius: 12, border: 0, background: "var(--accent)", color: "var(--accent-fg)", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
                  Go to dashboard
                </button>
              </div>
            )}
          </div>
        </div>

        <p style={{ margin: 0, textAlign: "center", fontSize: 12, color: "var(--muted)" }}>Codes expire after 10 minutes · Never share your OTP with anyone</p>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label style={{ fontSize: 14, fontWeight: 600 }}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", boxSizing: "border-box", height: 48, padding: "0 14px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--field)", color: "var(--fg)", font: "inherit", fontSize: 15, outline: "none" }}
      />
    </div>
  );
}
