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
    formState: { errors, isSubmitting },
  } = useForm<SigninInput>({ resolver: zodResolver(signinSchema) });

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
        <p role="status" className="mb-4 rounded-lg bg-surface2 px-3 py-2 text-sm text-muted">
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
          <p role="alert" className="rounded-lg bg-dangersoft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>

        <div className="flex justify-between text-sm">
          <Link href="/forgot-password" className="inline-block py-2 text-accent hover:underline">
            Forgot password?
          </Link>
          <Link href="/signup" className="inline-block py-2 text-accent hover:underline">
            Create account
          </Link>
        </div>
      </form>

      <div className="mt-6 rounded-lg bg-surface2 p-3 text-xs text-muted">
        <p className="font-medium text-ink">Demo students — password Student@1234</p>
        <ul className="mt-2 space-y-1">
          <li>student@demo.edu — Placed, accepted offer</li>
          <li>fresh@demo.edu — Fresh starter, no applications yet</li>
          <li>rounds@demo.edu — In rounds, interviews going on</li>
          <li>offer@demo.edu — Offer pending, decide accept/decline</li>
        </ul>
        <p className="mt-2">Department: dept@demo.edu / Dept@1234</p>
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
