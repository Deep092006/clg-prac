"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, SignupInput } from "@placepath/shared";
import { post, apiError } from "@/lib/api";
import { AuthCard } from "@/components/auth-card";
import { FieldError, Label } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) });

  async function onSubmit(data: SignupInput) {
    setError("");
    try {
      await post("/auth/signup", data);
      router.push(`/verify-otp?email=${encodeURIComponent(data.email)}`);
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="Students sign up with their college code">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Full name</Label>
          <input className="input" placeholder="Your full name" {...register("full_name")} />
          <FieldError message={errors.full_name?.message} />
        </div>

        <div>
          <Label>College code</Label>
          <input className="input" placeholder="e.g. DEMO" {...register("college_code")} />
          <FieldError message={errors.college_code?.message} />
        </div>

        <div>
          <Label>Email</Label>
          <input className="input" type="email" placeholder="you@college.edu" {...register("email")} />
          <FieldError message={errors.email?.message} />
        </div>

        <div>
          <Label>Password</Label>
          <input className="input" type="password" placeholder="At least 8 characters" {...register("password")} />
          <FieldError message={errors.password?.message} />
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" {...register("accept_terms")} />
          <span>I accept the Terms and Privacy Policy</span>
        </label>
        <FieldError message={errors.accept_terms?.message} />

        {error && (
          <p className="rounded-lg bg-dangersoft px-3 py-2 text-sm text-danger">{error}</p>
        )}

        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create account"}
        </button>

        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
