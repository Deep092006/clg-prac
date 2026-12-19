"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { post, apiError } from "@/lib/api";
import { AuthCard } from "@/components/auth-card";
import { Label } from "@/components/ui";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    setError("");
    setBusy(true);
    try {
      await post("/auth/forgot-password", { email });
      setSent(true);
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
      router.push("/login");
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Reset password" subtitle="We will email you a reset code">
      <div className="space-y-4">
        <div>
          <Label>Email</Label>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@college.edu"
          />
        </div>

        {sent && (
          <>
            <div>
              <Label>Reset code</Label>
              <input
                className="input text-center text-lg tracking-[0.4em]"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
              />
            </div>
            <div>
              <Label>New password</Label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>
          </>
        )}

        {error && (
          <p className="rounded-lg bg-dangersoft px-3 py-2 text-sm text-danger">{error}</p>
        )}
        {sent && (
          <p className="rounded-lg bg-successsoft px-3 py-2 text-sm text-success">
            If this email has an account, a code is on its way
          </p>
        )}

        {!sent ? (
          <button className="btn btn-primary w-full" onClick={sendCode} disabled={busy || !email}>
            {busy ? "Sending…" : "Send reset code"}
          </button>
        ) : (
          <button className="btn btn-primary w-full" onClick={reset} disabled={busy}>
            {busy ? "Resetting…" : "Reset password"}
          </button>
        )}

        <p className="text-center text-sm text-muted">
          <Link href="/login" className="text-accent hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </AuthCard>
  );
}
