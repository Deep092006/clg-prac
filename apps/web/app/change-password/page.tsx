"use client";

// imported students land here after temp password sign in
import { useState } from "react";
import { useRouter } from "next/navigation";
import { post, apiError } from "@/lib/api";
import { useAuth, roleHome } from "@/lib/auth";
import { AuthPanel, AuthShell, fredoka, labelStyle } from "@/components/auth-figma";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    if (next.length < 8) { setError("New password must be at least 8 characters."); return; }
    setBusy(true);
    try {
      await post("/auth/change-password", { current_password: current, password: next });
      await refreshUser();
      router.push(user ? roleHome(user.role) : "/student");
    } catch (err) {
      setError(apiError(err));
    } finally { setBusy(false); }
  }

  const input = {
    width: "100%", height: 52, borderRadius: 18, border: "2px solid #E3DCFF",
    padding: "0 14px", fontSize: 16, outline: "none", background: "#FFFFFF",
  } as const;

  return (
    <AuthShell>
      <div style={{ maxWidth: 480, margin: "40px auto" }}>
        <AuthPanel>
          <h1 style={{ fontFamily: fredoka, fontSize: 30, margin: "0 0 8px" }}>Set your password</h1>
          <p style={{ margin: "0 0 24px", color: "#6B6390" }}>
            You signed in with a temporary password. Set your own to continue.
          </p>
          <label style={labelStyle}>Temporary password</label>
          <input style={input} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <div style={{ height: 16 }} />
          <label style={labelStyle}>New password</label>
          <input style={input} type="password" value={next} onChange={(e) => setNext(e.target.value)} />
          {error && <p style={{ color: "#C0392B", fontWeight: 700 }}>{error}</p>}
          <button
            onClick={submit} disabled={busy}
            style={{
              width: "100%", height: 56, marginTop: 24, border: 0, borderRadius: 999,
              background: "#6A45E8", color: "#fff", fontSize: 17, fontWeight: 800,
              cursor: "pointer", opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? "Saving..." : "Set password"}
          </button>
        </AuthPanel>
      </div>
    </AuthShell>
  );
}
