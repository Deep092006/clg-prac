"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { get, post, apiError } from "@/lib/api";
import { useAuth, roleHome } from "@/lib/auth";
import { useToast } from "@/components/toast";
import { Loading } from "@/components/ui";

interface ConsentText {
  id: string;
  type: string;
  version: number;
  body: string;
}

export default function TermsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [texts, setTexts] = useState<ConsentText[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);

  // wait for auth to finish: the texts call needs the token
  useEffect(() => {
    if (loading || !user) return;
    get<ConsentText[]>("/consent-texts/current")
      .then(setTexts)
      .catch(() => {});
  }, [user, loading]);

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

  if (texts.length === 0) return <Loading />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold">Updated terms</h1>
      <p className="mt-1 text-sm text-muted">
        Please read and accept the latest terms to continue.
      </p>

      <div className="mt-6 space-y-4">
        {texts.map((t) => (
          <div key={t.id} className="card">
            <p className="font-semibold">
              {t.type === "TERMS" ? "Terms of Service" : t.type === "PRIVACY" ? "Privacy Policy" : t.type}{" "}
              <span className="text-sm font-normal text-muted">v{t.version}</span>
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{t.body}</p>
          </div>
        ))}
      </div>

      <label className="mt-6 flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>I have read and accept these terms</span>
      </label>

      <button
        className="btn btn-primary mt-4 w-full"
        disabled={!agreed || busy}
        onClick={accept}
      >
        {busy ? "Saving…" : "Accept and continue"}
      </button>
    </div>
  );
}
