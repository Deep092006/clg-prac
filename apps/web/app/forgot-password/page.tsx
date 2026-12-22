"use client";

// design: Figma C9iqTiL0RBOEsWF3B9umkZ "08 Hi-fi — Auth"
// forgot-password desktop 94:2579, mobile 94:2696 — values from node data
// demo mode: api returns dev_otp (email console-only) and we show it
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { post, apiError } from "@/lib/api";
import { DevOtpCard } from "@/components/dev-otp-card";
import {
  AuthPanel, AuthShell, InfoRow, InputIcon, Notice, OtpBoxes,
  PanelChip, PasswordHints, Stepper, fredoka, labelStyle, maskEmail,
} from "@/components/auth-figma";

interface SentResult {
  sent: boolean;
  dev_otp?: string;
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // code expiry countdown, codes live 10 minutes
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const expiry = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const step = done ? 3 : sent ? 2 : 1;

  async function sendCode() {
    setError("");
    setBusy(true);
    try {
      const res = await post<SentResult>("/auth/forgot-password", { email });
      setSent(true);
      setSecondsLeft(600);
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
        setCode(res.dev_otp);
      }
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setError("");
    setBusy(true);
    try {
      await post("/auth/reset-password", { email, code, password });
      setDone(true);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div
        className="mx-auto grid w-full max-w-[1312px] items-start gap-10 lg:grid-cols-[560px_616px] lg:justify-between"
        style={{ marginTop: 40 }}
      >
        {/* left story panel, desktop only like the frame */}
        <AuthPanel className="hidden lg:block lg:p-[52px_48px_48px]">
          <PanelChip>⚿ Account recovery</PanelChip>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 40, lineHeight: 1.15, marginTop: 28 }}>
            Forgot your password?
          </h2>
          <p style={{ marginTop: 18, fontSize: 16, lineHeight: 1.55, color: "#655691" }}>
            No stress. We email a 6-digit code, you set a new password, and you
            are back in.
          </p>
          <div style={{ display: "grid", gap: 20, marginTop: 36 }}>
            <InfoRow icon="✉" title="1 · Tell us your email" sub="Use the email your invite was sent to." />
            <InfoRow icon="◷" title="2 · Enter the code quickly" sub="Codes expire in 10 minutes and work once." />
            <InfoRow icon="⛨" title="3 · Choose a fresh password" sub="At least 8 characters. Never reuse an old one." />
          </div>
          <div style={{ marginTop: 24 }}>
            <Notice
              icon="⛨"
              tone="sky"
              title="Your privacy stays protected"
              body="For privacy, we never confirm whether an email has an account. The same message shows either way."
            />
          </div>
        </AuthPanel>

        {/* form card */}
        <AuthPanel className="lg:p-[52px_56px_48px]">
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.2 }}>
            Reset password
          </h1>
          <p style={{ marginTop: 6, fontSize: 15, color: "#655691" }}>
            {done
              ? "Step 3 of 3 — done. Sign in with your new password."
              : sent
                ? "Step 2 of 3 — check your inbox for the code."
                : "Step 1 of 3 — tell us your email."}
          </p>

          <div style={{ marginTop: 30 }}>
            <Stepper step={step} labels={["Email", "Code", "New password"]} />
          </div>

          {done ? (
            <div style={{ display: "grid", gap: 22, marginTop: 30 }}>
              <Notice
                icon="✓"
                tone="mint"
                title="Password updated"
                body="Sign in with your new password — old sessions were signed out for safety."
              />
              <button className="figma-btn auth-bottom-btn" onClick={() => router.push("/login")}>
                Back to login →
              </button>
              <div className="auth-bottom-spacer" />
            </div>
          ) : (
            <div style={{ display: "grid", gap: 22, marginTop: 30 }}>
              {sent && (
                <Notice
                  icon="✓"
                  tone="mint"
                  body={`If this email has an account, a code is on its way to ${maskEmail(email)}.`}
                />
              )}
              {sent && <DevOtpCard code={devOtp} />}

              <div>
                <label htmlFor="email" style={labelStyle}>Email</label>
                <div style={{ position: "relative" }}>
                  <InputIcon>✉</InputIcon>
                  <input
                    id="email"
                    className="figma-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                  />
                </div>
              </div>

              {sent && (
                <>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label style={labelStyle}>6-digit reset code</label>
                      {secondsLeft > 0 && (
                        <span
                          style={{
                            borderRadius: 999, background: "#FFE9E1", color: "#9A3F0E",
                            fontSize: 12.5, fontWeight: 700, padding: "6px 14px",
                          }}
                        >
                          ◷ Expires in {expiry}
                        </span>
                      )}
                    </div>
                    <OtpBoxes value={code} onChange={setCode} error={!!error} />
                  </div>

                  {error && (
                    <Notice
                      icon="⚠"
                      tone="peach"
                      body={`${error} Use the latest code — older codes stop working.`}
                    />
                  )}

                  <div>
                    <label htmlFor="password" style={labelStyle}>New password</label>
                    <div style={{ position: "relative" }}>
                      <InputIcon>⚿</InputIcon>
                      <input
                        id="password"
                        className="figma-input"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        style={{ paddingRight: 56 }}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: "absolute", right: 14, top: "50%",
                          transform: "translateY(-50%)", border: "none",
                          background: "none", cursor: "pointer", fontSize: 18, color: "#655691",
                        }}
                      >
                        {showPassword ? "🙈" : "👁"}
                      </button>
                    </div>
                    <PasswordHints password={password} />
                  </div>
                </>
              )}

              {!sent && error && <Notice icon="⚠" tone="peach" body={error} />}

              <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
                {!sent ? (
                  <button
                    className="figma-btn auth-bottom-btn"
                    onClick={sendCode}
                    disabled={busy || !email}
                  >
                    {busy ? "Sending…" : "Send reset code →"}
                  </button>
                ) : (
                  <>
                    <button
                      className="figma-btn auth-bottom-btn"
                      onClick={reset}
                      disabled={busy || code.length !== 6 || password.length < 8}
                    >
                      {busy ? "Resetting…" : "Reset password →"}
                    </button>
                    <button className="figma-ghost" onClick={sendCode} disabled={busy}>
                      Resend code ↻
                    </button>
                  </>
                )}
              </div>

              <p style={{ textAlign: "center", fontSize: 14 }}>
                <Link href="/login" style={{ color: "#6A45E8", fontWeight: 600 }}>
                  ← Back to login
                </Link>
              </p>
              <div className="auth-bottom-spacer" />
            </div>
          )}
        </AuthPanel>
      </div>
    </AuthShell>
  );
}
