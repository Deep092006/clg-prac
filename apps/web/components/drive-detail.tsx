"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, get, post, apiError } from "@/lib/api";
import { Applicant, DeptDrive, packageText } from "@/lib/types";
import { EmptyState, Label, Loading, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

interface Round {
  id: string;
  name: string;
  scheduled_at: string | null;
  results: { pass: number; fail: number; absent: number };
}

// shared drive detail: dept, company (own drive) and admin all use this.
// basePath decides where back/edit/import links go.
export function DriveDetail({ id, basePath }: { id: string; basePath: string }) {
  const toast = useToast();
  const [drive, setDrive] = useState<DeptDrive | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roundName, setRoundName] = useState("");
  const [offerFor, setOfferFor] = useState<Applicant | null>(null);
  const [offerPackage, setOfferPackage] = useState("");
  const [offerDays, setOfferDays] = useState("7");
  const [busy, setBusy] = useState(false);

  function load() {
    get<DeptDrive>(`/dept/drives/${id}`).then(setDrive).catch(() => {});
    get<Applicant[]>(`/dept/drives/${id}/applicants`).then(setApplicants).catch(() => {});
    get<Round[]>(`/dept/drives/${id}/rounds`).then(setRounds).catch(() => {});
  }

  useEffect(load, [id]);

  async function lifecycle(action: "publish" | "close" | "cancel" | "clone") {
    let body: unknown = undefined;
    if (action === "cancel") {
      const reason = prompt("Reason for cancelling this drive?");
      if (!reason) return;
      body = { reason };
    }
    setBusy(true);
    try {
      await post(`/dept/drives/${id}/${action}`, body);
      toast(`Drive ${action === "clone" ? "cloned" : action + "ed"}`);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  function toggleSelect(appId: string) {
    setSelected((old) =>
      old.includes(appId) ? old.filter((x) => x !== appId) : [...old, appId],
    );
  }

  async function bulk(action: "shortlist" | "reject") {
    if (selected.length === 0) return;
    setBusy(true);
    try {
      const res = await post<{ shortlisted?: number; rejected?: number; skipped: number }>(
        `/dept/drives/${id}/${action}`,
        { application_ids: selected },
      );
      const done = res.shortlisted ?? res.rejected ?? 0;
      toast(`${done} ${action === "shortlist" ? "shortlisted" : "rejected"}, ${res.skipped} skipped`);
      setSelected([]);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function addRound() {
    if (!roundName.trim()) return;
    try {
      await post(`/dept/drives/${id}/rounds`, { name: roundName });
      setRoundName("");
      toast("Round added");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  async function markResult(roundId: string, appId: string, result: string) {
    try {
      await post(`/dept/rounds/${roundId}/results`, { application_id: appId, result });
      toast(`Marked ${result}`);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  async function issueOffer() {
    if (!offerFor || !offerPackage) return;
    setBusy(true);
    try {
      await post(`/dept/drives/${id}/offers`, {
        application_id: offerFor.id,
        package_lpa: Number(offerPackage),
        expires_in_days: Number(offerDays),
      });
      toast("Offer issued");
      setOfferFor(null);
      setOfferPackage("");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function download(kind: "applicants.xlsx" | "resumes.zip") {
    try {
      const res = await api.get(`/dept/drives/${id}/export/${kind}`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = kind;
      a.click();
      URL.revokeObjectURL(url);
      toast("Export downloaded");
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  async function downloadResume(a: Applicant) {
    if (!a.resume_file_id) return;
    try {
      const res = await api.get(`/files/${a.resume_file_id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${a.student.name}-resume.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (!drive) return <Loading />;

  const visible =
    statusFilter === "ALL"
      ? applicants
      : applicants.filter((a) => a.status === statusFilter);

  const statuses = ["ALL", ...Array.from(new Set(applicants.map((a) => a.status)))];

  return (
    <div>
      <Link href={`${basePath}/drives`} className="text-sm text-accent hover:underline">
        ← Drives
      </Link>

      <div className="card mt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{drive.company.name}</h1>
            <p className="mt-1 text-muted">{drive.role_title} · {drive.title}</p>
            <p className="mt-2 text-sm text-muted">
              {packageText(drive.package_min_lpa, drive.package_max_lpa)} · {drive.work_mode} ·
              Deadline {new Date(drive.apply_deadline).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST
            </p>
          </div>
          <StatusBadge status={drive.status} />
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {drive.status === "DRAFT" && (
            <button className="btn btn-primary" onClick={() => lifecycle("publish")} disabled={busy}>Publish</button>
          )}
          {drive.status === "PUBLISHED" && (
            <button className="btn btn-ghost" onClick={() => lifecycle("close")} disabled={busy}>Close drive</button>
          )}
          {drive.status !== "CANCELLED" && drive.status !== "CLOSED" && (
            <button className="btn btn-ghost" onClick={() => lifecycle("cancel")} disabled={busy}>Cancel</button>
          )}
          <button className="btn btn-ghost" onClick={() => lifecycle("clone")} disabled={busy}>Clone</button>
          <Link href={`${basePath}/drives/${id}/edit`} className="btn btn-ghost">Edit</Link>
          <button className="btn btn-ghost" onClick={() => download("applicants.xlsx")}>Export Excel</button>
          <button className="btn btn-ghost" onClick={() => download("resumes.zip")}>Export resumes ZIP</button>
        </div>
      </div>

      {/* rounds */}
      <div className="card mt-4">
        <h2 className="text-lg font-bold">Interview rounds</h2>
        <div className="mt-3 flex gap-2">
          <input
            className="input max-w-xs"
            placeholder="Round name, e.g. Technical"
            value={roundName}
            onChange={(e) => setRoundName(e.target.value)}
          />
          <button className="btn btn-primary" onClick={addRound}>Add round</button>
        </div>
        {rounds.length > 0 && (
          <div className="mt-4 space-y-2">
            {rounds.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="badge bg-accentsoft text-accent">
                  {r.name}: {r.results.pass} pass · {r.results.fail} fail · {r.results.absent} absent
                </span>
                <Link
                  href={`${basePath}/drives/${id}/rounds/${r.id}/import`}
                  className="btn btn-ghost"
                >
                  Import results
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* applicants */}
      <div className="card mt-4 p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
          <h2 className="text-lg font-bold">Applicants ({applicants.length})</h2>
          <div className="flex flex-wrap gap-2">
            <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              {statuses.map((s) => (
                <option key={s} value={s}>{s === "ALL" ? "All stages" : s}</option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={() => bulk("shortlist")} disabled={busy || selected.length === 0}>
              Shortlist ({selected.length})
            </button>
            <button className="btn btn-danger" onClick={() => bulk("reject")} disabled={busy || selected.length === 0}>
              Reject
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No applicants yet" hint="Students will appear here after they apply" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="px-5 py-3"></th>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">CGPA</th>
                  <th className="px-5 py-3 font-medium">Match</th>
                  <th className="px-5 py-3 font-medium">Stage</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((a) => (
                  <tr key={a.id} className="table-row">
                    <td className="px-5 py-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(a.id)}
                        onChange={() => toggleSelect(a.id)}
                      />
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold">{a.student.name}</p>
                      <p className="text-xs text-muted">{a.department} · {a.batch} · {a.student.email}</p>
                      {(a.snapshot?.skills?.length ?? 0) > 0 && (
                        <p className="text-xs text-muted">{a.snapshot!.skills.join(" · ")}</p>
                      )}
                      {a.flag && (
                        <span className="badge mt-1 bg-warningsoft text-warning">No longer eligible</span>
                      )}
                    </td>
                    <td className="px-5 py-3">{a.cgpa ?? "—"}</td>
                    <td className="px-5 py-3">{a.match}</td>
                    <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(a.status === "SHORTLISTED" || a.status === "IN_ROUNDS") &&
                          rounds.map((r) => (
                            <span key={r.id} className="flex gap-1">
                              <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => markResult(r.id, a.id, "PASS")}>
                                {r.name} ✓
                              </button>
                              <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => markResult(r.id, a.id, "FAIL")}>
                                ✗
                              </button>
                            </span>
                          ))}
                        {(a.status === "SHORTLISTED" || a.status === "IN_ROUNDS") && (
                          <button className="btn btn-primary px-2 py-1 text-xs" onClick={() => setOfferFor(a)}>
                            Offer
                          </button>
                        )}
                        {a.resume_file_id && (
                          <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => downloadResume(a)}>
                            Resume
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* offer modal */}
      {offerFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="card w-full max-w-md">
            <h2 className="text-lg font-bold">Offer to {offerFor.student.name}</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label>Package (LPA)</Label>
                <input className="input" type="number" step="0.1" value={offerPackage} onChange={(e) => setOfferPackage(e.target.value)} placeholder="12" />
              </div>
              <div>
                <Label>Expires in (days)</Label>
                <input className="input" type="number" value={offerDays} onChange={(e) => setOfferDays(e.target.value)} />
              </div>
            </div>
            <div className="mt-6 flex gap-2">
              <button className="btn btn-ghost flex-1" onClick={() => setOfferFor(null)}>Cancel</button>
              <button className="btn btn-primary flex-1" onClick={issueOffer} disabled={busy || !offerPackage}>
                {busy ? "Issuing…" : "Issue offer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
