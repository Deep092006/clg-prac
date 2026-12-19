"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { verifyOtpSchema, VerifyOtpInput } from "@placepath/shared";
import { api, post, setAccessToken, apiError } from "@/lib/api";
import { roleHome } from "@/lib/auth";
import { useAuth } from "@/lib/auth";
import { AuthCard } from "@/components/auth-card";
import { FieldError, Label } from "@/components/ui";

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshUser } = useAuth();
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: params.get("email") ?? "" },
  });

  async function onSubmit(data: VerifyOtpInput) {
    setError("");
    try {
      const res = await api.post("/auth/verify-otp", data);
      setAccessToken(res.data.data.access_token);
      await refreshUser();
      const me = await api.get("/auth/me");
      router.push(roleHome(me.data.data.user.role));
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function resend() {
    const email = params.get("email") ?? "";
    try {
      await post("/auth/resend-otp", { email });
      setResent(true);
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <AuthCard title="Verify your email" subtitle="Enter the 6-digit code sent to your email">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Email</Label>
          <input className="input" type="email" {...register("email")} />
          <FieldError message={errors.email?.message} />
        </div>

        <div>
          <Label>Code</Label>
          <input
            className="input text-center text-lg tracking-[0.4em]"
            placeholder="123456"
            maxLength={6}
            {...register("code")}
          />
          <FieldError message={errors.code?.message} />
        </div>

        {error && (
          <p className="rounded-lg bg-dangersoft px-3 py-2 text-sm text-danger">{error}</p>
        )}
        {resent && (
          <p className="rounded-lg bg-successsoft px-3 py-2 text-sm text-success">
            New code sent
          </p>
        )}

        <button className="btn btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Verifying…" : "Verify"}
        </button>

        <button type="button" onClick={resend} className="w-full text-sm text-accent hover:underline">
          Resend code
        </button>
      </form>
    </AuthCard>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
