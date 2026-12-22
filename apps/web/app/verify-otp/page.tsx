"use client";

// design: Figma C9iqTiL0RBOEsWF3B9umkZ "08 Hi-fi — Auth"
// verify OTP desktop 94:1100, mobile 94:1139 — values from node data
// demo mode: otp shown on page (email console-only, Deep's call)
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, post, setAccessToken, apiError } from "@/lib/api";
import { roleHome, useAuth } from "@/lib/auth";
import { DevOtpCard } from "@/components/dev-otp-card";
import {
  AuthPanel, AuthShell, Notice, OtpBoxes, clay, fredoka, labelStyle, maskEmail,
} from "@/components/auth-figma";

interface SentResult {
  sent: boolean;
  dev_otp?: string;
}

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [code, setCode] = useState("");
  const [devOtp, setDevOtp] = useState("");

  // demo mode: signup left the code in sessionStorage, show it right away
  useEffect(() => {
    const em = params.get("email") ?? "";
    if (!em) return;
    try {
      const saved = sessionStorage.getItem(`pp-dev-otp:${em}`);
      if (saved) {
        setDevOtp(saved);
        setCode(saved);
        sessionStorage.removeItem(`pp-dev-otp:${em}`);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [changeEmail, setChangeEmail] = useState(false);
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(42);

  // resend timer like the frame: "Resend code in 0:42"
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function verify() {
    setError("");
    setBusy(true);
    try {
      const res = await api.post("/auth/verify-otp", { email, code });
      setAccessToken(res.data.data.access_token);
      await refreshUser();
      const me = await api.get("/auth/me");
      router.push(roleHome(me.data.data.user.role));
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      const res = await post<SentResult>("/auth/resend-otp", { email });
      setResent(true);
      setResendIn(42);
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
        setCode(res.dev_otp);
      }
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <AuthShell>
      <div className="mx-auto w-full max-w-[560px]" style={{ marginTop: 40 }}>
        <AuthPanel className="lg:p-[52px_56px_48px]">
          <div style={{ textAlign: "center" }}>
            <span
              aria-hidden="true"
              style={{
                margin: "0 auto", width: 84, height: 84, borderRadius: 999,
                background: "#F1EDFF", display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 36, boxShadow: clay,
              }}
            >
              ✉
            </span>
            <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, marginTop: 26 }}>
              Check your email
            </h1>
            <p style={{ marginTop: 8, fontSize: 15, lineHeight: 1.55, color: "#655691" }}>
              Enter the 6-digit code sent to {email ? maskEmail(email) : "your email"}.
              It expires in 10 minutes. Then complete your profile — that is
              what makes you eligible for drives.
            </p>
          </div>

          <div style={{ display: "grid", gap: 22, marginTop: 32 }}>
            <DevOtpCard code={devOtp} />

            {changeEmail && (
              <div>
                <label htmlFor="email" style={labelStyle}>Email</label>
                <input
                  id="email"
                  className="figma-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  style={{ paddingLeft: 14 }}
                />
              </div>
            )}

            <OtpBoxes value={code} onChange={setCode} error={!!error} />

            {error && (
              <Notice
                icon="!"
                tone="peach"
                title="That code isn't right"
                body={`${error} Use the newest code — older codes stop working when a new one is sent.`}
              />
            )}
            {resent && !devOtp && (
              <Notice icon="✓" tone="mint" body="New code sent. Check your inbox." />
            )}

            <button
              className="figma-btn auth-bottom-btn"
              onClick={verify}
              disabled={busy || code.length !== 6 || !email}
            >
              {busy ? "Verifying…" : "Verify →"}
            </button>

            <button
              type="button"
              onClick={resend}
              disabled={resendIn > 0}
              style={{
                border: "none", borderRadius: 999, background: "#F1EDFF",
                color: "#655691", fontSize: 14, fontWeight: 700,
                padding: "14px 20px", boxShadow: clay,
                cursor: resendIn > 0 ? "not-allowed" : "pointer",
                opacity: resendIn > 0 ? 0.75 : 1,
              }}
            >
              ↻ Resend code{resendIn > 0 ? ` in 0:${String(resendIn).padStart(2, "0")}` : ""}
            </button>

            <p style={{ textAlign: "center", fontSize: 13.5, lineHeight: 1.55, color: "#655691" }}>
              You can paste the whole code. No email yet? Check spam, then
              resend when the timer ends.
            </p>

            <p style={{ textAlign: "center", fontSize: 14, fontWeight: 600 }}>
              Wrong email?{" "}
              <button
                type="button"
                onClick={() => setChangeEmail(!changeEmail)}
                style={{ border: "none", background: "none", color: "#6A45E8", fontWeight: 700, cursor: "pointer", fontSize: 14 }}
              >
                Change email
              </button>
              {"   "}
              <Link href="/signup" style={{ color: "#6A45E8" }}>
                Back to sign up
              </Link>
            </p>

            <p style={{ textAlign: "center", fontSize: 13, color: "#655691" }}>
              After verifying, you land on Home to complete your profile.
            </p>
            <div className="auth-bottom-spacer" />
          </div>
        </AuthPanel>
      </div>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
