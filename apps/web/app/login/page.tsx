"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signinSchema, SigninInput } from "@placepath/shared";
import { useAuth, roleHome } from "@/lib/auth";
import { apiError } from "@/lib/api";
import { AuthCard } from "@/components/auth-card";
import { FieldError, Label } from "@/components/ui";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");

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
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Email</Label>
          <input className="input" type="email" placeholder="you@college.edu" {...register("email")} />
          <FieldError message={errors.email?.message} />
        </div>

        <div>
          <Label>Password</Label>
          <input className="input" type="password" placeholder="Your password" {...register("password")} />
          <FieldError message={errors.password?.message} />
        </div>

        {error && (
          <p className="rounded-lg bg-dangersoft px-3 py-2 text-sm text-danger">{error}</p>
        )}

        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>

        <div className="flex justify-between text-sm">
          <Link href="/forgot-password" className="text-accent hover:underline">
            Forgot password?
          </Link>
          <Link href="/signup" className="text-accent hover:underline">
            Create account
          </Link>
        </div>
      </form>

      <div className="mt-6 rounded-lg bg-surface2 p-3 text-xs text-muted">
        Demo logins — Student: student@demo.edu / Student@1234 · Department:
        dept@demo.edu / Dept@1234
      </div>
    </AuthCard>
  );
}
