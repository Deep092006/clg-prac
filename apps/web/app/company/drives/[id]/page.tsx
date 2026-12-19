"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { api, get, post, apiError } from "@/lib/api";
import { EmptyState, Loading, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

interface Candidate {
  id: string;
  student: { id: string; name: string };
  status: string;
  snapshot: {
    email: string;
    roll_number: string | null;
    department: { code: string } | null;
    batch: { name: string } | null;
    cgpa: number | null;
    active_backlogs: number | null;
    skills: string[];
    github_url: string | null;
    linkedin_url: string | null;
  };
  resume_file_id: string | null;
  applied_at: string;
}

export default function CandidatesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  function load() {
    get<Candidate[]>(`/company/drives/${id}/candidates`).then(setCandidates).catch(() => setCandidates([]));
  }

  useEffect(load, [id]);

  async function act(candidate: Candidate, action: "shortlist" | "reject") {
    try {
      await post(`/company/applications/${candidate.id}/${action}`);
      toast(action === "shortlist" ? "Candidate shortlisted" : "Candidate rejected");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  async function downloadResume(candidate: Candidate) {
    if (!candidate.resume_file_id) return;
    try {
      const res = await api.get(`/files/${candidate.resume_file_id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${candidate.snapshot.roll_number ?? candidate.student.name}-resume.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (!candidates) return <Loading />;

  return (
    <div>
      <Link href="/company/drives" className="text-sm text-accent hover:underline">
        ← My drives
      </Link>

      <h1 className="mt-4 text-2xl font-bold">Candidates ({candidates.length})</h1>
      <p className="mt-1 text-sm text-muted">Students who applied and agreed to share their profile</p>

      {candidates.length === 0 ? (
        <div className="mt-6"><EmptyState title="No candidates yet" /></div>
      ) : (
        <div className="mt-6 space-y-3">
          {candidates.map((c) => (
            <div key={c.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{c.student.name}</p>
                  <p className="text-sm text-muted">
                    {c.snapshot.department?.code} · {c.snapshot.batch?.name} · CGPA {c.snapshot.cgpa ?? "—"} · Backlogs {c.snapshot.active_backlogs ?? "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.status} />
                  <button className="btn btn-ghost" onClick={() => setOpen(open === c.id ? null : c.id)}>
                    {open === c.id ? "Hide" : "View profile"}
                  </button>
                </div>
              </div>

              {open === c.id && (
                <div className="mt-4 border-t border-border pt-4">
                  <div className="flex flex-wrap gap-2">
                    {c.snapshot.skills.map((s) => (
                      <span key={s} className="badge bg-surface2 text-muted">{s}</span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm">
                    <span className="text-muted">{c.snapshot.email}</span>
                    {c.snapshot.github_url && (
                      <a href={c.snapshot.github_url} target="_blank" className="text-accent hover:underline">GitHub</a>
                    )}
                    {c.snapshot.linkedin_url && (
                      <a href={c.snapshot.linkedin_url} target="_blank" className="text-accent hover:underline">LinkedIn</a>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {c.resume_file_id && (
                      <button className="btn btn-ghost" onClick={() => downloadResume(c)}>
                        Download resume
                      </button>
                    )}
                    {c.status === "APPLIED" && (
                      <button className="btn btn-primary" onClick={() => act(c, "shortlist")}>
                        Shortlist
                      </button>
                    )}
                    {["APPLIED", "SHORTLISTED", "IN_ROUNDS"].includes(c.status) && (
                      <button className="btn btn-danger" onClick={() => act(c, "reject")}>
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
