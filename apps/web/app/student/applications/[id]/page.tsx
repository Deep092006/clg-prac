"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { Loading, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

const eventLabels: Record<string, string> = {
  APPLIED: "Application submitted",
  SHORTLISTED: "Shortlisted",
  ATTENDANCE_CONFIRMED: "Attendance confirmed",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
  ROUND_PASSED: "Round cleared",
  ROUND_FAILED: "Round not cleared",
  ROUND_ABSENT: "Marked absent",
  OFFER_ISSUED: "Offer received",
  OFFER_ACCEPTED: "Offer accepted",
  OFFER_DECLINED: "Offer declined",
  OFFER_REVOKED: "Offer withdrawn",
  OFFER_EXPIRED: "Offer expired",
};

export default function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [app, setApp] = useState<ApplicationSummary | null>(null);
  const [busy, setBusy] = useState(false);

  function load() {
    get<ApplicationSummary>(`/student/applications/${id}`).then(setApp).catch(() => {});
  }

  useEffect(load, [id]);

  async function withdraw() {
    if (!confirm("Withdraw this application? The company will lose access to your profile.")) return;
    setBusy(true);
    try {
      await post(`/student/applications/${id}/withdraw`);
      toast("Application withdrawn");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!app) return <Loading />;

  const canWithdraw = !["ACCEPTED", "REJECTED", "WITHDRAWN", "DECLINED"].includes(app.status);

  return (
    <div>
      <Link href="/student/applications" className="text-sm text-accent hover:underline">
        ← My applications
      </Link>

      <div className="card mt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{app.drive.company}</h1>
            <p className="mt-1 text-muted">{app.drive.role_title} · {app.drive.title}</p>
          </div>
          <StatusBadge status={app.status} />
        </div>

        <p className="mt-4 text-sm text-muted">
          Applied on {new Date(app.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·
          Next step: <span className="font-semibold text-text">{app.who_acts_next}</span>
        </p>

        {canWithdraw && (
          <button className="btn btn-ghost mt-4" onClick={withdraw} disabled={busy}>
            {busy ? "Withdrawing…" : "Withdraw application"}
          </button>
        )}
      </div>

      <div className="card mt-4">
        <h2 className="text-lg font-bold">Timeline</h2>
        <div className="mt-4 space-y-0">
          {(app.timeline ?? []).map((e, i) => (
            <div key={i} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className="h-3 w-3 rounded-full bg-accent" />
                {i < (app.timeline ?? []).length - 1 && (
                  <span className="w-px flex-1 bg-border" />
                )}
              </div>
              <div className="pb-5">
                <p className="text-sm font-semibold">{eventLabels[e.type] ?? e.type}</p>
                {e.note && <p className="text-sm text-muted">{e.note}</p>}
                <p className="text-xs text-muted">
                  {new Date(e.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
