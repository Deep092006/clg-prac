"use client";

// design: Figma C9iqTiL0RBOEsWF3B9umkZ "08 Hi-fi — Auth"
// terms desktop 94:2936, mobile 94:3014 — values from node data
// real consent texts come from the api, design gives the layout
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { get, post, apiError } from "@/lib/api";
import { useAuth, roleHome } from "@/lib/auth";
import { useToast } from "@/components/toast";
import {
  AuthPanel, AuthShell, Notice, PanelChip, clay, fredoka,
} from "@/components/auth-figma";

interface ConsentText {
  id: string;
  type: string;
  version: number;
  body: string;
}

const TITLES: Record<string, string> = {
  TERMS: "Terms of Service",
  PRIVACY: "Privacy Policy",
  DRIVE_SHARE: "Sharing your profile with companies",
};

export default function TermsPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [texts, setTexts] = useState<ConsentText[]>([]);
  const [failed, setFailed] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [privacyOk, setPrivacyOk] = useState(false);
  const [busy, setBusy] = useState(false);

  // signed in: own college texts. signed out: demo college texts to read.
  useEffect(() => {
    if (loading) return;
    const url = user
      ? "/consent-texts/current"
      : "/consent-texts/current?college_code=DEMO";
    get<ConsentText[]>(url)
      .then(setTexts)
      .catch(() => setFailed(true));
  }, [user, loading]);

  const version = texts[0]?.version;
  const canAccept = termsOk && privacyOk && texts.length > 0;

  async function accept() {
    setBusy(true);
    try {
      await post("/consents/accept", {
        consent_text_ids: texts.map((t) => t.id),
      });
      toast("Terms accepted");
      router.push(user ? roleHome(user.role) : "/login");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function notNow() {
    if (user) await logout();
    router.push("/login");
  }

  return (
    <AuthShell>
      <div
        className="mx-auto grid w-full max-w-[1312px] items-start gap-10 lg:grid-cols-[440px_768px] lg:justify-between"
        style={{ marginTop: 40 }}
      >
        {/* left contents panel, desktop only like the frame */}
        <AuthPanel className="hidden lg:block lg:p-[52px_44px_48px]">
          <PanelChip>▤ Version {version ?? "—"}</PanelChip>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 40, lineHeight: 1.15, marginTop: 28 }}>
            {user ? "Updated terms" : "Terms and privacy"}
          </h2>
          <p style={{ marginTop: 18, fontSize: 16, lineHeight: 1.55, color: "#655691" }}>
            Please read what changed, then accept to continue.
          </p>
          <p style={{ marginTop: 32, fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "#655691" }}>
            CONTENTS
          </p>
          <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
            {texts.map((t, i) => (
              <a
                key={t.id}
                href={`#terms-${t.type.toLowerCase()}`}
                style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  borderRadius: 999, background: i === 0 ? "#EAE4FF" : "#FFFFFF",
                  padding: "16px 22px", fontSize: 14.5, fontWeight: 600,
                  color: i === 0 ? "#5F3FE0" : "#2B2145", boxShadow: clay,
                }}
              >
                {i + 1} · {TITLES[t.type] ?? t.type}
                <span aria-hidden="true">→</span>
              </a>
            ))}
          </div>
          <div style={{ display: "grid", gap: 18, marginTop: 28 }}>
            <Notice
              icon="⚠"
              tone="butter"
              title="In plain words"
              body="Clearer wording on profile sharing. No new data is collected, and we do not sell your data."
            />
            <Notice
              icon="↻"
              tone="sky"
              title="Honest loading"
              body="If terms cannot load, you get a retry message — never a blank screen or silent failure."
            />
          </div>
        </AuthPanel>

        {/* terms card */}
        <AuthPanel className="lg:p-[52px_56px_48px]">
          <span className="lg:hidden">
            <PanelChip>▤ Version {version ?? "—"}</PanelChip>
          </span>
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 32, lineHeight: 1.2, marginTop: 14 }}>
            Terms of Service &amp; Privacy Policy
          </h1>

          {failed && (
            <div style={{ marginTop: 26 }}>
              <Notice
                icon="⚠"
                tone="peach"
                title="Terms could not load"
                body="Check your connection and refresh — we never show a blank screen."
              />
            </div>
          )}
          {!failed && texts.length === 0 && (
            <p style={{ marginTop: 26, fontSize: 14, color: "#655691" }}>Loading terms…</p>
          )}

          <div style={{ marginTop: 10 }}>
            {texts.map((t, i) => (
              <section
                key={t.id}
                id={`terms-${t.type.toLowerCase()}`}
                style={{
                  padding: "24px 0",
                  borderTop: i === 0 ? "none" : "2px solid #EAE4FF",
                }}
              >
                <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>
                  {i + 1} · {TITLES[t.type] ?? t.type}{" "}
                  <span style={{ fontSize: 13, color: "#655691", fontWeight: 400 }}>
                    v{t.version}
                  </span>
                </h2>
                <p
                  style={{
                    marginTop: 10, whiteSpace: "pre-wrap", fontSize: 14.5,
                    lineHeight: 1.65, color: "#655691",
                  }}
                >
                  {t.body}
                </p>
              </section>
            ))}
          </div>

          {user && texts.length > 0 && (
            <>
              <div
                style={{
                  borderRadius: 24, background: "#F1EDFF",
                  padding: "20px 22px", boxShadow: clay,
                  display: "grid", gap: 14, marginTop: 8,
                }}
              >
                <label style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 14.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={termsOk}
                    onChange={(e) => setTermsOk(e.target.checked)}
                    style={{ width: 22, height: 22, accentColor: "#6A45E8" }}
                  />
                  I have read and accept the Terms of Service{version ? ` v${version}` : ""}.
                </label>
                <label style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 14.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={privacyOk}
                    onChange={(e) => setPrivacyOk(e.target.checked)}
                    style={{ width: 22, height: 22, accentColor: "#6A45E8" }}
                  />
                  I have read and accept the Privacy Policy{version ? ` v${version}` : ""}.
                </label>
              </div>

              <div className="grid gap-3 lg:grid-cols-[1fr_auto]" style={{ marginTop: 24 }}>
                <button
                  className="figma-btn auth-bottom-btn"
                  disabled={!canAccept || busy}
                  onClick={accept}
                >
                  {busy ? "Saving…" : "Accept and continue →"}
                </button>
                <button className="figma-ghost" onClick={notNow}>
                  Not now — log out
                </button>
              </div>
              <p style={{ textAlign: "center", fontSize: 12.5, color: "#655691", marginTop: 16 }}>
                Accept is enabled once both boxes are ticked. We record the
                version and date of your acceptance.
              </p>
            </>
          )}

          {!loading && !user && (
            <p style={{ textAlign: "center", fontSize: 14, marginTop: 24 }}>
              <Link href="/signup" style={{ color: "#6A45E8", fontWeight: 600 }}>
                Create account
              </Link>
              {" · "}
              <Link href="/login" style={{ color: "#6A45E8", fontWeight: 600 }}>
                Log in
              </Link>
            </p>
          )}
          <div className="auth-bottom-spacer" />
        </AuthPanel>
      </div>
    </AuthShell>
  );
}
