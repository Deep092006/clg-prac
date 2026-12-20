"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { get, post, apiError } from "@/lib/api";
import { DriveSummary, packageText } from "@/lib/types";
import { EligibleBadge, Loading, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function DriveDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [drive, setDrive] = useState<DriveSummary | null>(null);
  const [showConsent, setShowConsent] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pack, setPack] = useState<any[]>([]);

  useEffect(() => {
    get<DriveSummary>(`/student/drives/${id}`).then(setDrive).catch(() => {});
  }, [id]);

  // company prep pack: resources the department tagged for this company
  useEffect(() => {
    if (!drive) return;

    get<any>(`/student/prepare/resources?company_id=${drive.company.id}`)
      .then((d) => setPack(d.resources))
      .catch(() => setPack([]));
  }, [drive]);

  async function apply() {
    setBusy(true);
    try {
      await post(`/student/drives/${id}/apply`, { accept_drive_share: true });
      setApplied(true);
      setShowConsent(false);
      toast("Application submitted");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!drive) return <Loading />;

  return (
    <div>
      <Link href="/student/drives" className="text-sm text-accent hover:underline">
        ← All drives
      </Link>

      <div className="card mt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{drive.company.name}</h1>
            <p className="mt-1 text-muted">{drive.role_title} · {drive.title}</p>
          </div>
          <EligibleBadge eligible={drive.eligible} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
          <div>
            <p className="text-muted">Package</p>
            <p className="font-semibold">{packageText(drive.package_min_lpa, drive.package_max_lpa)}</p>
          </div>
          <div>
            <p className="text-muted">Work mode</p>
            <p className="font-semibold">{drive.work_mode}</p>
          </div>
          <div>
            <p className="text-muted">Location</p>
            <p className="font-semibold">{drive.location ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted">Openings</p>
            <p className="font-semibold">{drive.openings ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted">Deadline</p>
            <p className="font-semibold">{drive.deadline_ist}</p>
          </div>
          <div>
            <p className="text-muted">Time left</p>
            <p className="font-semibold">{drive.time_left}</p>
          </div>
          <div>
            <p className="text-muted">Skill match</p>
            <p className="font-semibold">{drive.match.text}</p>
          </div>
          <div>
            <p className="text-muted">Resume</p>
            <p className="font-semibold">{drive.resume_required ? "Required" : "Optional"}</p>
          </div>
        </div>

        {drive.description && (
          <div className="mt-5 border-t border-border pt-4">
            <p className="font-semibold">About this role</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{drive.description}</p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {drive.skills.map((s) => (
            <span key={s.id} className="badge bg-surface2 text-muted">{s.name}</span>
          ))}
        </div>
      </div>

      {/* company prep pack */}
      {pack.length > 0 && (
        <div className="card mt-4">
          <h2 className="text-lg font-bold">Prep for {drive.company.name}</h2>
          <p className="mt-1 text-sm text-muted">
            Resources your department picked for this company.
          </p>

          <div className="mt-3 space-y-2">
            {pack.map((r) => (
              <div key={r.id} className="flex items-start gap-2 text-sm">
                <span>{r.status === "DONE" ? "✓" : "•"}</span>
                <div>
                  <a href={r.url} target="_blank" rel="noreferrer" className="font-semibold text-accent">
                    {r.title} ↗
                  </a>
                  {r.description && <p className="text-muted">{r.description}</p>}
                </div>
              </div>
            ))}
          </div>

          <Link href="/student/prepare" className="mt-3 inline-block text-sm font-semibold text-accent">
            Open full Prepare library →
          </Link>
        </div>
      )}

      <div className="card mt-4 flex flex-wrap items-center gap-3">
        <div>
          <p className="font-bold">Resume fit check</p>
          <p className="text-sm text-muted">
            Dekho tumhara resume is role ke against kaisa khada hai — score,
            missing skills aur bullet fixes ke saath.
          </p>
        </div>
        <Link href="/student/ats-checker" className="btn btn-primary ml-auto">
          ATS check karo →
        </Link>
        <Link href="/student/mock-interview" className="btn btn-ghost">
          Mock interview do →
        </Link>
      </div>

      {/* eligibility in words */}
      <div className="card mt-4">
        <h2 className="text-lg font-bold">Your eligibility</h2>
        <div className="mt-3 space-y-2">
          {drive.reasons.map((r) => (
            <div key={r.rule} className="flex items-center gap-3 text-sm">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ background: r.passed ? "var(--success)" : "var(--danger)" }}
              >
                {r.passed ? "✓" : "✗"}
              </span>
              <span>{r.message}</span>
            </div>
          ))}
        </div>

        <div className="mt-6">
          {applied ? (
            <div className="flex items-center gap-3">
              <StatusBadge status="APPLIED" />
              <Link href="/student/applications" className="btn btn-ghost">
                Track application
              </Link>
            </div>
          ) : drive.can_apply ? (
            <button className="btn btn-primary" onClick={() => setShowConsent(true)}>
              Apply now
            </button>
          ) : (
            <p className="text-sm text-muted">
              {drive.status !== "PUBLISHED"
                ? "This drive is closed."
                : drive.time_left === "Deadline passed"
                  ? "The deadline has passed."
                  : "Fix the items above in your profile, then apply."}
            </p>
          )}
        </div>
      </div>

      {/* consent modal */}
      {showConsent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="card w-full max-w-md">
            <h2 className="text-lg font-bold">Share your profile?</h2>
            <p className="mt-2 text-sm text-muted">
              {drive.company.name} will see your profile snapshot and resume for
              this drive. Your details stay frozen as they are right now, even
              if you edit your profile later.
            </p>

            <label className="mt-4 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>I agree to share my profile with {drive.company.name} for this drive</span>
            </label>

            <div className="mt-6 flex gap-2">
              <button className="btn btn-ghost flex-1" onClick={() => setShowConsent(false)}>
                Cancel
              </button>
              <button className="btn btn-primary flex-1" disabled={!agreed || busy} onClick={apply}>
                {busy ? "Applying…" : "Apply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
