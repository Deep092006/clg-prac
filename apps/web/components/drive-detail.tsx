"use client";

// shared drive detail: dept, company (own drive) and admin all use this.
// basePath decides where back/edit/import links go.
// design: figma 05 Hi-fi — Admin, drive detail desktop 94:4326 / mobile 94:4538
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, Download, FileSpreadsheet, Pencil } from "lucide-react";
import { api, get, post, apiError } from "@/lib/api";
import { Applicant, DeptDrive, packageText } from "@/lib/types";
import { Loading } from "@/components/ui";
import { CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";
import {
  Chip,
  SectionTitle,
  cardStyle,
  claySmallShadow,
  deepViolet,
  fredoka,
  ink,
  inputStyle,
  labelStyle,
  lavender,
  muted,
  primaryBtn,
  softBtn,
} from "@/components/admin-clay";
import { DriveStatusChip, deadlineParts } from "@/components/admin-drives-list";

interface Round {
  id: string;
  name: string;
  scheduled_at: string | null;
  results: { pass: number; fail: number; absent: number };
}

export function DriveDetail({ id, basePath }: { id: string; basePath: string }) {
  const toast = useToast();
  const [drive, setDrive] = useState<DeptDrive | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [roundsFailed, setRoundsFailed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roundName, setRoundName] = useState("");
  const [offerFor, setOfferFor] = useState<Applicant | null>(null);
  const [offerPackage, setOfferPackage] = useState("");
  const [offerDays, setOfferDays] = useState("7");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [openSection, setOpenSection] = useState("applicants");
  const [busy, setBusy] = useState(false);

  function load() {
    get<DeptDrive>(`/dept/drives/${id}`).then(setDrive).catch(() => {});
    get<Applicant[]>(`/dept/drives/${id}/applicants`).then(setApplicants).catch(() => {});
    loadRounds();
  }

  // rounds can fail alone: the rest of the page stays usable (figma note)
  function loadRounds() {
    setRoundsFailed(false);
    get<Round[]>(`/dept/drives/${id}/rounds`)
      .then(setRounds)
      .catch(() => setRoundsFailed(true));
  }

  useEffect(load, [id]);

  async function lifecycle(action: "publish" | "close" | "cancel" | "clone") {
    const body = action === "cancel" ? { reason: cancelReason } : undefined;
    setBusy(true);
    try {
      await post(`/dept/drives/${id}/${action}`, body);
      toast(`Drive ${action === "clone" ? "cloned" : action + "ed"}`);
      setCancelOpen(false);
      setCancelReason("");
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
      setRejectOpen(false);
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
  const parts = deadlineParts(drive.apply_deadline);
  const count = (s: string) => applicants.filter((a) => a.status === s).length;

  const stats: [number, string, string?][] = [
    [applicants.length, "Applicants"],
    [count("APPLIED"), "Waiting shortlist", "#6B4E00"],
    [count("SHORTLISTED"), "Shortlisted"],
    [count("IN_ROUNDS"), "In rounds"],
    [count("OFFERED"), "Offers open"],
    [count("ACCEPTED"), "Accepted"],
    [count("REJECTED"), "Rejected"],
  ];

  // mobile accordion header: tap to open, desktop always shows the section
  function sectionHead(key: string, title: string, right?: React.ReactNode) {
    return (
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpenSection(openSection === key ? "" : key)}
          aria-expanded={openSection === key}
          className="flex min-h-11 items-center gap-2 lg:pointer-events-none"
          style={{
            background: "none",
            border: "none",
            padding: 0,
            cursor: "pointer",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 21,
            color: ink,
            textAlign: "left",
          }}
        >
          {title}
          <ChevronDown
            size={20}
            className="lg:hidden"
            style={{
              transform: openSection === key ? "rotate(180deg)" : "none",
              transition: "transform 0.2s ease",
            }}
          />
        </button>
        {right}
      </div>
    );
  }

  const sectionBody = (key: string) =>
    openSection === key ? "block" : "hidden lg:block";

  // small round action buttons on an applicant row
  function applicantActions(a: Applicant) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {(a.status === "SHORTLISTED" || a.status === "IN_ROUNDS") &&
          rounds.map((r) => (
            <span key={r.id} className="flex gap-1.5">
              <button
                style={{ ...softBtn, minHeight: 44, padding: "0 14px", fontSize: 13 }}
                onClick={() => markResult(r.id, a.id, "PASS")}
              >
                {r.name} ✓
              </button>
              <button
                style={{ ...softBtn, minHeight: 44, padding: "0 14px", fontSize: 13, color: "#9A3F0E", background: "#FFE9E1" }}
                onClick={() => markResult(r.id, a.id, "FAIL")}
                aria-label={`Mark ${a.student.name} fail in ${r.name}`}
              >
                ✗
              </button>
            </span>
          ))}
        {(a.status === "SHORTLISTED" || a.status === "IN_ROUNDS") && (
          <button
            style={{ ...primaryBtn, minHeight: 44, padding: "0 16px", fontSize: 14 }}
            onClick={() => setOfferFor(a)}
          >
            Offer
          </button>
        )}
        {a.resume_file_id && (
          <button
            style={{ ...softBtn, minHeight: 44, padding: "0 14px", fontSize: 13 }}
            onClick={() => downloadResume(a)}
          >
            Resume
          </button>
        )}
      </div>
    );
  }

  // what happens next for this applicant (figma "next action" column)
  function nextAction(a: Applicant) {
    if (a.flag) return "No longer eligible — review, never auto-reject";
    if (a.status === "APPLIED") return "Shortlist or reject";
    if (a.status === "SHORTLISTED" || a.status === "IN_ROUNDS") return "Mark round result";
    if (a.status === "OFFERED") return "Waiting on student";
    if (a.status === "ACCEPTED") return "Paperwork";
    return "—";
  }

  return (
    <div style={{ color: ink, paddingBottom: selected.length > 0 ? 110 : 24 }}>
      <Link
        href={`${basePath}/drives`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          minHeight: 44,
          padding: "0 18px",
          borderRadius: 999,
          background: "#FFFFFF",
          boxShadow: claySmallShadow,
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 14.5,
          color: ink,
          textDecoration: "none",
        }}
      >
        ← Drives
      </Link>

      {/* hero */}
      <section style={{ ...cardStyle, marginTop: 16 }}>
        <div className="flex flex-wrap items-start gap-4">
          <CompanyTile name={drive.company.name} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 30, lineHeight: 1.15 }}>
                {drive.company.name}
              </h1>
              <DriveStatusChip status={drive.status} />
            </div>
            <p style={{ fontSize: 14.5, color: muted, marginTop: 4 }}>
              {drive.role_title} · {drive.title}
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: deepViolet }}>
                {packageText(drive.package_min_lpa, drive.package_max_lpa)}
              </span>
              <span style={{ fontSize: 13, color: muted }}>
                {drive.work_mode}
                {drive.location ? ` · ${drive.location}` : ""}
                {drive.min_cgpa ? ` · CGPA ${drive.min_cgpa}+` : ""}
                {drive.resume_required ? " · Resume required" : ""}
              </span>
            </p>
          </div>
          <div
            style={{
              borderRadius: 22,
              background: "#FFF6DE",
              boxShadow: claySmallShadow,
              padding: "14px 18px",
              textAlign: "right",
            }}
          >
            <p style={{ fontSize: 13.5, fontWeight: 700, color: "#6B4E00" }}>
              Closes {parts.day}, {parts.time} IST
            </p>
            <p style={{ fontSize: 11.5, color: "#6B4E00", marginTop: 2 }}>{parts.left}</p>
          </div>
        </div>

        {/* drive actions */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          {drive.status === "DRAFT" && (
            <button style={{ ...primaryBtn, minHeight: 48 }} onClick={() => lifecycle("publish")} disabled={busy}>
              Publish drive
            </button>
          )}
          <Link href={`${basePath}/drives/${id}/edit`} style={{ ...softBtn, minHeight: 48 }}>
            <Pencil size={16} /> Edit
          </Link>
          <button style={{ ...softBtn, minHeight: 48 }} onClick={() => download("applicants.xlsx")}>
            <FileSpreadsheet size={16} /> Export Excel
          </button>
          <button style={{ ...softBtn, minHeight: 48 }} onClick={() => download("resumes.zip")}>
            <Download size={16} /> Resumes ZIP
          </button>
          <button style={{ ...softBtn, minHeight: 48 }} onClick={() => lifecycle("clone")} disabled={busy}>
            Clone
          </button>
          {drive.status === "PUBLISHED" && (
            <button style={{ ...softBtn, minHeight: 48 }} onClick={() => lifecycle("close")} disabled={busy}>
              Close drive
            </button>
          )}
          {drive.status !== "CANCELLED" && drive.status !== "CLOSED" && (
            <button
              style={{ ...softBtn, minHeight: 48, background: "#FFE9E1", color: "#9A3F0E" }}
              onClick={() => setCancelOpen(true)}
              disabled={busy}
            >
              Cancel…
            </button>
          )}
        </div>
      </section>

      {/* stats strip */}
      <section style={{ ...cardStyle, marginTop: 20, padding: "20px 24px" }}>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 lg:grid-cols-7">
          {stats.map(([value, label, color]) => (
            <div key={label}>
              <p
                style={{
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 30,
                  lineHeight: 1.1,
                  color: color ?? ink,
                }}
              >
                {value}
              </p>
              <p style={{ fontSize: 11.5, fontWeight: 600, color: muted, marginTop: 2 }}>
                {label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* rounds */}
      <section style={{ ...cardStyle, marginTop: 20 }}>
        {sectionHead(
          "rounds",
          "Interview rounds",
          rounds.length > 0 ? (
            <Chip tint="#EAF5FF" color="#1D4E79">
              {rounds.filter((r) => r.scheduled_at).length} scheduled
            </Chip>
          ) : undefined,
        )}
        <div className={sectionBody("rounds")}>
          {roundsFailed ? (
            <div
              className="flex flex-wrap items-center justify-between gap-3"
              style={{ borderRadius: 22, background: "#FFE9E1", padding: "16px 20px" }}
            >
              <p style={{ fontSize: 13.5, color: "#9A3F0E" }}>
                Applicants loaded · Rounds could not load. The rest of the page stays usable.
              </p>
              <button style={{ ...primaryBtn, minHeight: 44, fontSize: 14 }} onClick={loadRounds}>
                Retry rounds
              </button>
            </div>
          ) : rounds.length === 0 ? (
            <p style={{ fontSize: 13.5, color: muted }}>
              No rounds yet. Add the first round below so students can plan.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {rounds.map((r) => (
                <div
                  key={r.id}
                  style={{
                    borderRadius: 24,
                    background: "#FBFAFF",
                    boxShadow: claySmallShadow,
                    padding: 18,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p style={{ fontSize: 13.5, fontWeight: 700 }}>{r.name}</p>
                    {r.scheduled_at ? (
                      <Chip tint="#EAF5FF" color="#1D4E79">Scheduled</Chip>
                    ) : (
                      <Chip tint="#FFF6DE" color="#6B4E00">Needs date</Chip>
                    )}
                  </div>
                  <p style={{ fontSize: 11.5, color: muted, marginTop: 6, lineHeight: 1.5 }}>
                    {r.scheduled_at
                      ? new Date(r.scheduled_at).toLocaleString("en-IN", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: "Asia/Kolkata",
                        }) + " IST"
                      : "Not scheduled yet — add a date so students can plan"}
                  </p>
                  <p style={{ fontSize: 12.5, marginTop: 10 }}>
                    {r.results.pass} pass · {r.results.fail} fail · {r.results.absent} absent
                  </p>
                  <Link
                    href={`${basePath}/drives/${id}/rounds/${r.id}/import`}
                    style={{ ...softBtn, minHeight: 44, marginTop: 14, fontSize: 14 }}
                  >
                    Import results
                  </Link>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              style={{ ...inputStyle, maxWidth: 340 }}
              placeholder="Round name, e.g. Technical"
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              aria-label="Round name"
            />
            <button style={{ ...primaryBtn, minHeight: 52 }} onClick={addRound}>
              Add round
            </button>
          </div>
        </div>
      </section>

      {/* applicants */}
      <section style={{ ...cardStyle, marginTop: 20 }}>
        {sectionHead(
          "applicants",
          `Applicants (${applicants.length})`,
          selected.length > 0 ? (
            <Chip tint="#FFF6DE" color="#6B4E00">{selected.length} selected</Chip>
          ) : undefined,
        )}
        <div className={sectionBody("applicants")}>
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <select
              style={{ ...inputStyle, width: "auto", minHeight: 48, height: 48, borderRadius: 999, padding: "0 18px" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by stage"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s === "ALL" ? "All stages" : s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            <button
              style={{ ...primaryBtn, minHeight: 48, opacity: busy || selected.length === 0 ? 0.55 : 1 }}
              onClick={() => bulk("shortlist")}
              disabled={busy || selected.length === 0}
            >
              Shortlist ({selected.length})
            </button>
            <button
              style={{
                ...softBtn,
                minHeight: 48,
                background: "#FFE9E1",
                color: "#9A3F0E",
                opacity: busy || selected.length === 0 ? 0.55 : 1,
              }}
              onClick={() => setRejectOpen(true)}
              disabled={busy || selected.length === 0}
            >
              Reject…
            </button>
          </div>

          {visible.length === 0 ? (
            <div style={{ textAlign: "center", padding: "28px 12px" }}>
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>
                No applicants yet
              </p>
              <p style={{ fontSize: 13.5, color: muted, marginTop: 6 }}>
                Students will appear here after they apply.
              </p>
            </div>
          ) : (
            <>
              {/* desktop table */}
              <div className="hidden lg:block">
                <div
                  className="grid items-center gap-4 px-4 pb-3"
                  style={{
                    gridTemplateColumns: "36px 1.7fr 0.5fr 0.8fr 0.9fr 1.3fr",
                    fontSize: 12,
                    fontWeight: 600,
                    color: muted,
                  }}
                >
                  <span />
                  <span>Student</span>
                  <span>CGPA</span>
                  <span>Skills match</span>
                  <span>Stage</span>
                  <span>Next action</span>
                </div>
                <div className="space-y-2">
                  {visible.map((a, i) => (
                    <div
                      key={a.id}
                      className="grid items-center gap-4 px-4 py-3"
                      style={{
                        gridTemplateColumns: "36px 1.7fr 0.5fr 0.8fr 0.9fr 1.3fr",
                        borderRadius: 20,
                        background: i % 2 === 0 ? lavender : "transparent",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(a.id)}
                        onChange={() => toggleSelect(a.id)}
                        aria-label={`Select ${a.student.name}`}
                        style={{ width: 20, height: 20, accentColor: "#6A45E8" }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate" style={{ fontSize: 13.5, fontWeight: 700 }}>
                          {a.student.name}
                        </span>
                        <span className="block truncate" style={{ fontSize: 11, color: muted }}>
                          {a.department ?? "—"} · {a.batch ?? "—"} · {a.student.email}
                        </span>
                        {(a.snapshot?.skills?.length ?? 0) > 0 && (
                          <span className="block truncate" style={{ fontSize: 11, color: muted }}>
                            Skills: {a.snapshot!.skills.join(" · ")}
                          </span>
                        )}
                        {a.flag && (
                          <span className="mt-1 inline-block">
                            <Chip tint="#FFF6DE" color="#6B4E00">No longer eligible</Chip>
                          </span>
                        )}
                      </span>
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{a.cgpa ?? "—"}</span>
                      <span style={{ fontSize: 12.5 }}>{a.match}</span>
                      <span>
                        <DriveStatusChip status={a.status} />
                      </span>
                      <span>
                        <span className="mb-1.5 block" style={{ fontSize: 12, color: muted }}>
                          {nextAction(a)}
                        </span>
                        {applicantActions(a)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* mobile cards */}
              <div className="space-y-3 lg:hidden">
                {visible.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      borderRadius: 24,
                      background: "#FBFAFF",
                      boxShadow: claySmallShadow,
                      padding: 16,
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(a.id)}
                        onChange={() => toggleSelect(a.id)}
                        aria-label={`Select ${a.student.name}`}
                        style={{ width: 22, height: 22, marginTop: 2, accentColor: "#6A45E8" }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate" style={{ fontSize: 15, fontWeight: 700 }}>
                          {a.student.name}
                        </p>
                        <p className="truncate" style={{ fontSize: 12, color: muted }}>
                          {a.department ?? "—"} · {a.batch ?? "—"} · CGPA {a.cgpa ?? "—"}
                        </p>
                        <p style={{ fontSize: 12, color: muted, marginTop: 2 }}>
                          {a.match} · {nextAction(a)}
                        </p>
                        {(a.snapshot?.skills?.length ?? 0) > 0 && (
                          <p className="truncate" style={{ fontSize: 12, color: muted, marginTop: 2 }}>
                            Skills: {a.snapshot!.skills.join(" · ")}
                          </p>
                        )}
                      </div>
                      <DriveStatusChip status={a.status} />
                    </div>
                    {a.flag && (
                      <div className="mt-3">
                        <Chip tint="#FFF6DE" color="#6B4E00">No longer eligible — review</Chip>
                      </div>
                    )}
                    <div className="mt-3">{applicantActions(a)}</div>
                  </div>
                ))}
              </div>
            </>
          )}

        </div>
      </section>

      {/* mobile sticky primary when students are selected */}
      {selected.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 px-5 pb-5 lg:hidden"
          style={{ pointerEvents: "none" }}
        >
          <button
            style={{ ...primaryBtn, width: "100%", minHeight: 56, pointerEvents: "auto" }}
            onClick={() => bulk("shortlist")}
            disabled={busy}
          >
            Shortlist {selected.length} selected
          </button>
        </div>
      )}

      {/* cancel dialog */}
      {cancelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          style={{ background: "rgba(43,33,69,0.45)" }}
          role="dialog"
          aria-modal="true"
          aria-label="Cancel this drive"
        >
          <div style={{ ...cardStyle, width: "100%", maxWidth: 460 }}>
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: "#9A3F0E" }}>
              Cancel this drive?
            </h2>
            <p style={{ fontSize: 13.5, color: muted, marginTop: 10, lineHeight: 1.55 }}>
              {applicants.length} applicants will see the drive as cancelled.
              History stays for audit — nothing is deleted.
            </p>
            <div className="mt-5">
              <label style={labelStyle} htmlFor="cancel-reason">Reason *</label>
              <input
                id="cancel-reason"
                style={inputStyle}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Why is this drive cancelled?"
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button style={{ ...softBtn, flex: 1 }} onClick={() => setCancelOpen(false)} disabled={busy}>
                Keep drive
              </button>
              <button
                style={{
                  ...primaryBtn,
                  flex: 1,
                  background: "#B34A00",
                  opacity: busy || !cancelReason.trim() ? 0.55 : 1,
                }}
                onClick={() => lifecycle("cancel")}
                disabled={busy || !cancelReason.trim()}
              >
                Cancel drive
              </button>
            </div>
          </div>
        </div>
      )}

      {/* reject dialog */}
      {rejectOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          style={{ background: "rgba(43,33,69,0.45)" }}
          role="dialog"
          aria-modal="true"
          aria-label="Reject selected students"
        >
          <div style={{ ...cardStyle, width: "100%", maxWidth: 460 }}>
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: "#9A3F0E" }}>
              Reject {selected.length} student{selected.length === 1 ? "" : "s"}?
            </h2>
            <p style={{ fontSize: 13.5, color: muted, marginTop: 10, lineHeight: 1.55 }}>
              They will see this application as rejected for {drive.company.name}.
              This cannot be undone from here.
            </p>
            <div className="mt-6 flex gap-3">
              <button style={{ ...softBtn, flex: 1 }} onClick={() => setRejectOpen(false)} disabled={busy}>
                Keep them
              </button>
              <button
                style={{ ...primaryBtn, flex: 1, background: "#B34A00", opacity: busy ? 0.55 : 1 }}
                onClick={() => bulk("reject")}
                disabled={busy}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* offer modal */}
      {offerFor && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          style={{ background: "rgba(43,33,69,0.45)" }}
          role="dialog"
          aria-modal="true"
          aria-label={`Offer to ${offerFor.student.name}`}
        >
          <div style={{ ...cardStyle, width: "100%", maxWidth: 460 }}>
            <SectionTitle>Offer to {offerFor.student.name}</SectionTitle>
            <div className="space-y-4">
              <div>
                <label style={labelStyle} htmlFor="offer-package">Package (LPA)</label>
                <input
                  id="offer-package"
                  style={inputStyle}
                  type="number"
                  step="0.1"
                  value={offerPackage}
                  onChange={(e) => setOfferPackage(e.target.value)}
                  placeholder="12"
                />
              </div>
              <div>
                <label style={labelStyle} htmlFor="offer-days">Expires in (days)</label>
                <input
                  id="offer-days"
                  style={inputStyle}
                  type="number"
                  value={offerDays}
                  onChange={(e) => setOfferDays(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button style={{ ...softBtn, flex: 1 }} onClick={() => setOfferFor(null)}>
                Cancel
              </button>
              <button
                style={{ ...primaryBtn, flex: 1, opacity: busy || !offerPackage ? 0.55 : 1 }}
                onClick={issueOffer}
                disabled={busy || !offerPackage}
              >
                {busy ? "Issuing…" : "Issue offer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
