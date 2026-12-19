"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { acceptInviteSchema, AcceptInviteInput } from "@placepath/shared";
import { api, setAccessToken, apiError } from "@/lib/api";
import { roleHome, useAuth } from "@/lib/auth";
import { AuthCard } from "@/components/auth-card";
import { FieldError, Label } from "@/components/ui";

function AcceptForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshUser } = useAuth();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteInput>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { token: params.get("token") ?? "" },
  });

  async function onSubmit(data: AcceptInviteInput) {
    setError("");
    try {
      const res = await api.post("/auth/accept-invite", data);
      setAccessToken(res.data.data.access_token);
      await refreshUser();
      const me = await api.get("/auth/me");
      router.push(roleHome(me.data.data.user.role));
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <AuthCard title="Accept your invite" subtitle="Set your name and password to join PlacePath">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <input type="hidden" {...register("token")} />

        <div>
          <Label>Full name</Label>
          <input className="input" placeholder="Your full name" {...register("full_name")} />
          <FieldError message={errors.full_name?.message} />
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
          {isSubmitting ? "Joining…" : "Join PlacePath"}
        </button>
      </form>
    </AuthCard>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense>
      <AcceptForm />
    </Suspense>
  );
}
