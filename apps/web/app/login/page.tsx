"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signinSchema, SigninInput } from "@placepath/shared";
import { useAuth, roleHome } from "@/lib/auth";
import { apiError } from "@/lib/api";
import { AuthCard } from "@/components/auth-card";
import { FieldError, Label } from "@/components/ui";

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");

  // bounced here by an expired session: explain it, unsaved work is kept
  const sessionExpired = params.get("reason") === "session";

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SigninInput>({ resolver: zodResolver(signinSchema) });

  const [demoBusy, setDemoBusy] = useState("");

  // demo rows fill the form on tap, so trying a scenario is one click
  function fillDemo(email: string, password: string) {
    setValue("email", email, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
    setError("");
  }

  // one tap demo login, one account per role
  async function demoLogin(role: string, email: string, password: string) {
    fillDemo(email, password);
    setDemoBusy(role);
    try {
      const user = await login(email, password);
      router.push(roleHome(user.role));
    } catch (err) {
      setError(apiError(err));
      setDemoBusy("");
    }
  }

  async function onSubmit(data: SigninInput) {
    setError("");
    try {
      const user = await login(data.email, data.password);
      router.push(roleHome(user.role));
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to your PlacePath account">
      {sessionExpired && (
        <p
          role="status"
          style={{
            marginBottom: 16,
            borderRadius: 16,
            background: "#EAF5FF",
            color: "#1D4E79",
            padding: "12px 16px",
            fontSize: 13.5,
            lineHeight: 1.5,
            boxShadow: "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08)",
          }}
        >
          Your session expired — log in again to continue
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            className="input"
            type="email"
            placeholder="you@college.edu"
            {...register("email")}
            id="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          <FieldError id="email-error" message={errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <input
            className="input"
            type="password"
            placeholder="Your password"
            {...register("password")}
            id="password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <FieldError id="password-error" message={errors.password?.message} />
        </div>

        {error && (
          <p
            role="alert"
            style={{
              borderRadius: 16,
              background: "#FFE9E1",
              color: "#7A2E14",
              padding: "12px 16px",
              fontSize: 13.5,
              lineHeight: 1.5,
              boxShadow: "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08)",
            }}
          >
            {error}
          </p>
        )}

        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>

        <div className="flex justify-between" style={{ fontSize: 14 }}>
          <Link
            href="/forgot-password"
            className="inline-flex items-center hover:underline"
            style={{ minHeight: 44, color: "#5F3FE0", fontWeight: 700 }}
          >
            Forgot password?
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center hover:underline"
            style={{ minHeight: 44, color: "#5F3FE0", fontWeight: 700 }}
          >
            Create account
          </Link>
        </div>
      </form>

      {/* demo accounts: tap a row to fill the form */}
      <div
        style={{
          marginTop: 22,
          borderRadius: 24,
          background: "#F1EDFF",
          padding: "18px 20px",
          boxShadow:
            "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 8px 10px 18px rgba(90,70,180,0.14)",
        }}
      >
        <p
          style={{
            fontFamily: "var(--font-fredoka), sans-serif",
            fontWeight: 600,
            fontSize: 14.5,
            color: "#2B2145",
          }}
        >
          Try a demo account
        </p>
        <div
          style={{
            marginTop: 10,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
          }}
        >
          {[
            ["Student", "student@demo.edu", "Student@1234"],
            ["Department", "dept@demo.edu", "Dept@1234"],
            ["Company", "hr@technova.demo", "Company@1234"],
            ["Admin", "admin@placepath.local", "Admin@1234"],
          ].map(([role, email, password]) => (
            <button
              key={role}
              type="button"
              disabled={demoBusy !== ""}
              onClick={() => demoLogin(role, email, password)}
              style={{
                minHeight: 44,
                padding: "8px 12px",
                borderRadius: 999,
                background: "#FFFFFF",
                border: "none",
                cursor: demoBusy ? "wait" : "pointer",
                fontSize: 13.5,
                fontWeight: 700,
                color: "#2B2145",
                boxShadow:
                  "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
              }}
            >
              {demoBusy === role ? "Logging in…" : role}
            </button>
          ))}
        </div>
        <p
          style={{
            marginTop: 16,
            fontFamily: "var(--font-fredoka), sans-serif",
            fontWeight: 600,
            fontSize: 14.5,
            color: "#2B2145",
          }}
        >
          Demo students — password Student@1234
        </p>
        <div style={{ marginTop: 10, display: "grid", gap: 4 }}>
          {[
            ["student@demo.edu", "Placed, accepted offer"],
            ["fresh@demo.edu", "Fresh starter, no applications yet"],
            ["rounds@demo.edu", "In rounds, interviews going on"],
            ["offer@demo.edu", "Offer pending, decide accept/decline"],
          ].map(([email, label]) => (
            <button
              key={email}
              type="button"
              onClick={() => fillDemo(email, "Student@1234")}
              className="text-left hover:underline"
              style={{
                minHeight: 44,
                padding: "8px 8px",
                borderRadius: 12,
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: 13,
                lineHeight: 1.45,
                color: "#655691",
              }}
            >
              <span style={{ fontWeight: 700, color: "#2B2145" }}>{email}</span> — {label}
            </button>
          ))}
        </div>
      </div>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
