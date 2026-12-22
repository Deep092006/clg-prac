"use client";

// design: Figma C9iqTiL0RBOEsWF3B9umkZ "08 Hi-fi — Auth"
// accept-invite desktop 94:2778, mobile 94:2872 — values from node data
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, setAccessToken, apiError } from "@/lib/api";
import { roleHome, useAuth } from "@/lib/auth";
import {
  AuthPanel, AuthShell, InfoRow, InputIcon, Notice, PanelChip,
  PasswordHints, clay, fredoka, labelStyle,
} from "@/components/auth-figma";

function AcceptForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshUser } = useAuth();
  const token = params.get("token") ?? "";
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const mismatch = confirm.length > 0 && password !== confirm;

  async function join() {
    setError("");
    setBusy(true);
    try {
      const res = await api.post("/auth/accept-invite", {
        token,
        password,
        full_name: fullName,
        accept_terms: acceptTerms,
      });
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

  return (
    <AuthShell>
      <div
        className="mx-auto grid w-full max-w-[1312px] items-start gap-10 lg:grid-cols-[560px_616px] lg:justify-between"
        style={{ marginTop: 40 }}
      >
        {/* left story panel, desktop only like the frame */}
        <AuthPanel className="hidden lg:block lg:p-[52px_48px_48px]">
          <PanelChip tone="mint">✓ Invite verified</PanelChip>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 40, lineHeight: 1.15, marginTop: 28 }}>
            You are invited to PlacePath
          </h2>
          <p style={{ marginTop: 18, fontSize: 16, lineHeight: 1.55, color: "#655691" }}>
            Your placement cell or admin invited you. Set your name and
            password to join.
          </p>
          <div style={{ display: "grid", gap: 20, marginTop: 36 }}>
            <InfoRow icon="◎" title="Your role is set by the invite" sub="Department or company access, ready from day one." />
            <InfoRow icon="✉" title="Only for the invited email" sub="This invite only works for that email." />
            <InfoRow icon="◷" title="Invite links expire in 7 days" sub="After that, ask for a fresh invite link." />
          </div>
          <div style={{ marginTop: 24 }}>
            <Notice
              icon="⚠"
              tone="peach"
              title="If a link expires or is invalid"
              body="You will see a clear message, not a broken form: “This invite link has expired or was already used.”"
            />
          </div>
        </AuthPanel>

        {/* form card */}
        <AuthPanel className="lg:p-[52px_56px_48px]">
          <span className="lg:hidden">
            <PanelChip tone="mint">✓ Invite verified</PanelChip>
          </span>
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.2, marginTop: 14 }}>
            Accept your invite
          </h1>
          <p style={{ marginTop: 6, fontSize: 15, color: "#655691" }}>
            One minute and your placement journey can start.
          </p>

          {!token ? (
            <div style={{ display: "grid", gap: 22, marginTop: 30 }}>
              <Notice
                icon="⚠"
                tone="peach"
                title="This invite link has expired or was already used"
                body="Open the full invite link shared with you, or ask your placement cell or admin for a fresh one."
              />
              <button className="figma-btn auth-bottom-btn" onClick={() => router.push("/login")}>
                Request a new invite →
              </button>
              <div className="auth-bottom-spacer" />
            </div>
          ) : (
            <div style={{ display: "grid", gap: 22, marginTop: 30 }}>
              <div>
                <label htmlFor="full_name" style={labelStyle}>Full name</label>
                <div style={{ position: "relative" }}>
                  <InputIcon>◎</InputIcon>
                  <input
                    id="full_name"
                    className="figma-input"
                    autoComplete="name"
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <InputIcon>⚿</InputIcon>
                  <input
                    id="password"
                    className="figma-input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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

              <div>
                <label htmlFor="confirm" style={labelStyle}>Confirm password</label>
                <div style={{ position: "relative" }}>
                  <InputIcon>⚿</InputIcon>
                  <input
                    id="confirm"
                    className="figma-input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Same password again"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              </div>

              {mismatch && (
                <Notice
                  icon="⚠"
                  tone="peach"
                  body="Passwords do not match yet. Re-type the same password in both boxes."
                />
              )}
              {error && <Notice icon="⚠" tone="peach" body={error} />}

              <label
                style={{
                  display: "flex", gap: 14, alignItems: "flex-start",
                  borderRadius: 24, background: "#F1EDFF",
                  padding: "18px 20px", boxShadow: clay, cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  style={{ width: 22, height: 22, marginTop: 2, accentColor: "#6A45E8" }}
                />
                <span style={{ fontSize: 14, lineHeight: 1.5 }}>
                  I accept the{" "}
                  <Link href="/terms" style={{ color: "#6A45E8", fontWeight: 700 }}>
                    Terms of Service and Privacy Policy
                  </Link>
                  .
                  <span style={{ display: "block", fontSize: 13, color: "#655691", marginTop: 4 }}>
                    Companies only see your profile when you apply and agree to
                    share it.
                  </span>
                </span>
              </label>

              <button
                className="figma-btn auth-bottom-btn"
                onClick={join}
                disabled={
                  busy || !fullName.trim() || password.length < 8 ||
                  mismatch || !confirm || !acceptTerms
                }
              >
                {busy ? "Joining…" : "Join PlacePath →"}
              </button>

              <p style={{ textAlign: "center", fontSize: 14 }}>
                Already joined?{" "}
                <Link href="/login" style={{ color: "#6A45E8", fontWeight: 600 }}>
                  Log in instead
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

export default function AcceptInvitePage() {
  return (
    <Suspense>
      <AcceptForm />
    </Suspense>
  );
}
