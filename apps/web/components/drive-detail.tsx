"use client";

// shared drive detail: dept, company (own drive) and admin all use this.
// basePath decides where back/edit/import links go.
// clean UX: one summary card, then tabs — Applicants | Rounds | Offers.
// one thing at a time, nothing stacked.
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Check,
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { api, get, post, patch, apiError } from "@/lib/api";
import { Applicant, DeptDrive, packageText } from "@/lib/types";
import { Loading } from "@/components/ui";
import { CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";
import {
  Chip,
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
  violet,
} from "@/components/admin-clay";
import { DriveStatusChip, deadlineParts } from "@/components/admin-drives-list";

interface Round {
  id: string;
  name: string;
  scheduled_at: string | null;
  results: { pass: number; fail: number; absent: number };
}

type Tab = "applicants" | "rounds" | "offers";

// "15 Jan 2027, 10:00 AM IST"
function roundWhen(iso: string) {
  const text = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
  return `${text.replace("am", "AM").replace("pm", "PM")} IST`;
}

// datetime-local value is IST wall time here, whatever the browser zone is
function istInputToIso(value: string) {
  return value ? new Date(`${value}:00+05:30`).toISOString() : null;
}

// saved instant back to an IST datetime-local value for editing
function isoToIstInput(iso: string | null) {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export function DriveDetail({ id, basePath }: { id: string; basePath: string }) {
  const toast = useToast();
  const [drive, setDrive] = useState<DeptDrive | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [roundsFailed, setRoundsFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("applicants");
  const [selected, setSelected] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [addRoundOpen, setAddRoundOpen] = useState(false);
  const [roundName, setRoundName] = useState("");
  const [roundWhenInput, setRoundWhenInput] = useState("");
  const [editRoundId, setEditRoundId] = useState("");
  const [editWhenInput, setEditWhenInput] = useState("");
  const [offerFor, setOfferFor] = useState<Applicant | null>(null);
  const [offerPackage, setOfferPackage] = useState("");
  const [offerDays, setOfferDays] = useState("7");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  function load() {
    get<DeptDrive>(`/dept/drives/${id}`).then(setDrive).catch(() => {});
    get<Applicant[]>(`/dept/drives/${id}/applicants`).then(setApplicants).catch(() => {});
    loadRounds();
  }

  // rounds can fail alone: the rest of the page stays usable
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
      setMoreOpen(false);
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
      await post(`/dept/drives/${id}/rounds`, {
        name: roundName,
        scheduled_at: istInputToIso(roundWhenInput) ?? undefined,
      });
      setRoundName("");
      setRoundWhenInput("");
      setAddRoundOpen(false);
      toast("Round added");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  // set, change or clear a round's date-time
  async function saveRoundWhen(roundId: string) {
    try {
      await patch(`/dept/rounds/${roundId}`, {
        scheduled_at: istInputToIso(editWhenInput),
      });
      setEditRoundId("");
      toast(editWhenInput ? "Round date saved" : "Round date cleared");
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
    setMoreOpen(false);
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

  const count = (s: string) => applicants.filter((a) => a.status === s).length;
  const offers = applicants.filter((a) =>
    ["OFFERED", "ACCEPTED", "DECLINED"].includes(a.status),
  );
  const statuses = ["ALL", ...Array.from(new Set(applicants.map((a) => a.status)))];
  const visible = applicants.filter((a) => {
    if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      a.student.name.toLowerCase().includes(q) ||
      a.student.email.toLowerCase().includes(q) ||
      (a.snapshot?.skills ?? []).some((s) => s.toLowerCase().includes(q))
    );
  });
  const parts = deadlineParts(drive.apply_deadline);

  const eligibility = [
    ...drive.departments.map((d) => d.code),
    ...drive.batches.map((b) => `Batch ${b.name}`),
    ...(drive.min_cgpa ? [`CGPA ${drive.min_cgpa}+`] : []),
    ...(drive.max_backlogs != null ? [`Backlogs ≤ ${drive.max_backlogs}`] : []),
    ...(drive.resume_required ? ["Resume required"] : []),
  ];

  const tabs: { key: Tab; label: string; badge: number }[] = [
    { key: "applicants", label: "Applicants", badge: applicants.length },
    { key: "rounds", label: "Rounds", badge: rounds.length },
    { key: "offers", label: "Offers", badge: offers.length },
  ];

  // one applicant row, same on desktop and mobile
  function applicantRow(a: Applicant) {
    const canAct = a.status === "SHORTLISTED" || a.status === "IN_ROUNDS";
    return (
      <div
        key={a.id}
        style={{
          borderRadius: 24,
          background: selected.includes(a.id) ? lavender : "#FBFAFF",
          boxShadow: claySmallShadow,
          padding: 18,
        }}
      >
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={selected.includes(a.id)}
            onChange={() => toggleSelect(a.id)}
            aria-label={`Select ${a.student.name}`}
            style={{ width: 22, height: 22, marginTop: 10, accentColor: violet, flexShrink: 0 }}
          />
          <span
            aria-hidden
            style={{
              width: 44, height: 44, borderRadius: "50%", flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: lavender, color: deepViolet,
              fontFamily: fredoka, fontWeight: 600, fontSize: 15,
            }}
          >
            {initials(a.student.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>
              {a.student.name}
            </p>
            <p style={{ fontSize: 13, color: muted, marginTop: 2, lineHeight: 1.45 }}>
              {a.department ?? "—"} · {a.batch ?? "—"} · CGPA {a.cgpa ?? "—"} · {a.match}
            </p>
            {(a.snapshot?.skills?.length ?? 0) > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {a.snapshot!.skills.slice(0, 6).map((s) => (
                  <Chip key={s} tint="#EAF5FF" color="#1D4E79">{s}</Chip>
                ))}
              </div>
            )}
            {a.flag && (
              <div className="mt-2">
                <Chip tint="#FFF6DE" color="#6B4E00">No longer eligible — review, never auto-reject</Chip>
              </div>
            )}
          </div>
          <DriveStatusChip status={a.status} />
        </div>

        {(canAct || a.resume_file_id) && (
          <div className="mt-4 flex flex-wrap gap-2" style={{ paddingLeft: 34 }}>
            {canAct &&
              rounds.map((r) => (
                <span key={r.id} className="flex gap-1.5">
                  <button
                    style={{ ...softBtn, minHeight: 44, padding: "0 16px", fontSize: 14 }}
                    onClick={() => markResult(r.id, a.id, "PASS")}
                  >
                    <Check size={15} /> {r.name}
                  </button>
                  <button
                    style={{ ...softBtn, minHeight: 44, padding: "0 14px", fontSize: 14, color: "#9A3F0E", background: "#FFE9E1" }}
                    onClick={() => markResult(r.id, a.id, "FAIL")}
                    aria-label={`Mark ${a.student.name} fail in ${r.name}`}
                  >
                    <X size={15} />
                  </button>
                </span>
              ))}
            {canAct && (
              <button
                style={{ ...primaryBtn, minHeight: 44, padding: "0 20px", fontSize: 15 }}
                onClick={() => setOfferFor(a)}
              >
                Give offer
              </button>
            )}
            {a.resume_file_id && (
              <button
                style={{ ...softBtn, minHeight: 44, padding: "0 16px", fontSize: 14 }}
                onClick={() => downloadResume(a)}
              >
                <Download size={15} /> Resume
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const menuItem: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 10, width: "100%",
    minHeight: 48, padding: "0 16px", borderRadius: 16, border: "none",
    background: "transparent", color: ink, fontSize: 15, fontWeight: 600,
    cursor: "pointer", textAlign: "left", textDecoration: "none",
  };

  return (
    <div style={{ color: ink, paddingBottom: selected.length > 0 ? 110 : 24, maxWidth: 980, margin: "0 auto" }}>
      <Link
        href={`${basePath}/drives`}
        style={{
          display: "inline-flex", alignItems: "center", minHeight: 44,
          padding: "0 18px", borderRadius: 999, background: "#FFFFFF",
          boxShadow: claySmallShadow, fontFamily: fredoka, fontWeight: 600,
          fontSize: 15, color: ink, textDecoration: "none",
        }}
      >
        ← Drives
      </Link>

      {/* summary card */}
      <section style={{ ...cardStyle, marginTop: 16, padding: "clamp(18px, 4vw, 28px)" }}>
        <div className="flex flex-wrap items-start gap-5">
          <CompanyTile name={drive.company.name} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 32, lineHeight: 1.15 }}>
                {drive.company.name}
              </h1>
              <DriveStatusChip status={drive.status} />
            </div>
            <p style={{ fontSize: 16, color: muted, marginTop: 4 }}>
              {drive.role_title} · {drive.title}
            </p>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, color: deepViolet }}>
                {packageText(drive.package_min_lpa, drive.package_max_lpa)}
              </span>
              <span style={{ fontSize: 14, color: muted }}>
                {drive.work_mode}
                {drive.location ? ` · ${drive.location}` : ""}
                {drive.openings ? ` · ${drive.openings} openings` : ""}
              </span>
            </p>
          </div>
          <div
            style={{
              borderRadius: 22, background: "#FFF6DE", boxShadow: claySmallShadow,
              padding: "14px 18px", textAlign: "right",
            }}
          >
            <p style={{ fontSize: 14, fontWeight: 700, color: "#6B4E00" }}>
              Closes {parts.day}, {parts.time} IST
            </p>
            <p style={{ fontSize: 12.5, color: "#6B4E00", marginTop: 2 }}>{parts.left}</p>
          </div>
        </div>

        {eligibility.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {eligibility.map((e) => (
              <Chip key={e} tint={lavender} color={deepViolet}>{e}</Chip>
            ))}
          </div>
        )}

        {/* one-line funnel */}
        <p style={{ fontSize: 14.5, color: muted, marginTop: 18 }}>
          <strong style={{ color: ink }}>{applicants.length}</strong> applicants
          {" · "}<strong style={{ color: ink }}>{count("SHORTLISTED") + count("IN_ROUNDS")}</strong> in process
          {" · "}<strong style={{ color: ink }}>{count("OFFERED")}</strong> offers open
          {" · "}<strong style={{ color: ink }}>{count("ACCEPTED")}</strong> accepted
        </p>

        {/* actions: one primary, rest quiet in More */}
        <div className="relative mt-6 flex flex-wrap gap-2.5">
          {drive.status === "DRAFT" ? (
            <button style={{ ...primaryBtn, minHeight: 52 }} onClick={() => lifecycle("publish")} disabled={busy}>
              Publish drive
            </button>
          ) : (
            <Link href={`${basePath}/drives/${id}/edit`} style={{ ...primaryBtn, minHeight: 52 }}>
              <Pencil size={16} /> Edit drive
            </Link>
          )}
          {drive.status === "DRAFT" && (
            <Link href={`${basePath}/drives/${id}/edit`} style={{ ...softBtn, minHeight: 52 }}>
              <Pencil size={16} /> Edit
            </Link>
          )}
          <button
            style={{ ...softBtn, minHeight: 52 }}
            onClick={() => setMoreOpen(!moreOpen)}
            aria-expanded={moreOpen}
          >
            <MoreHorizontal size={18} /> More
          </button>
          {moreOpen && (
            <div
              style={{
                position: "absolute", top: 60, left: 0, zIndex: 30, width: 260,
                borderRadius: 24, background: "#FFFFFF", boxShadow: claySmallShadow,
                padding: 8,
              }}
            >
              <button style={menuItem} onClick={() => download("applicants.xlsx")}>
                <FileSpreadsheet size={17} /> Export Excel
              </button>
              <button style={menuItem} onClick={() => download("resumes.zip")}>
                <Download size={17} /> Resumes ZIP
              </button>
              <button style={menuItem} onClick={() => lifecycle("clone")} disabled={busy}>
                <Plus size={17} /> Clone drive
              </button>
              {drive.status === "PUBLISHED" && (
                <button style={menuItem} onClick={() => lifecycle("close")} disabled={busy}>
                  <Check size={17} /> Close drive
                </button>
              )}
              {drive.status !== "CANCELLED" && drive.status !== "CLOSED" && (
                <button
                  style={{ ...menuItem, color: "#9A3F0E" }}
                  onClick={() => { setMoreOpen(false); setCancelOpen(true); }}
                  disabled={busy}
                >
                  <X size={17} /> Cancel drive…
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* tabs */}
      <div
        className="mt-6 flex gap-2"
        role="tablist"
        aria-label="Drive sections"
        style={{
          borderRadius: 999, background: "#FFFFFF", boxShadow: claySmallShadow,
          padding: 6,
        }}
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1, minHeight: 52, borderRadius: 999, border: "none",
              cursor: "pointer", fontFamily: fredoka, fontWeight: 600, fontSize: 16,
              background: tab === t.key ? violet : "transparent",
              color: tab === t.key ? "#FFFFFF" : muted,
              transition: "background 0.15s ease",
            }}
          >
            {t.label}
            <span style={{ opacity: 0.75, fontSize: 14 }}> · {t.badge}</span>
          </button>
        ))}
      </div>

      {/* applicants tab */}
      {tab === "applicants" && (
        <section style={{ ...cardStyle, marginTop: 20, padding: "clamp(18px, 4vw, 28px)" }}>
          <div className="flex flex-wrap items-center gap-3">
            <label
              className="flex min-w-0 flex-1 items-center gap-2"
              style={{
                minHeight: 52, borderRadius: 999, border: "1.5px solid #C9BDF2",
                padding: "0 18px", background: "#FFFFFF",
              }}
            >
              <Search size={18} color={muted} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or skill"
                aria-label="Search applicants"
                style={{
                  border: "none", outline: "none", flex: 1, minWidth: 0,
                  fontSize: 16, color: ink, background: "transparent",
                }}
              />
            </label>
            {selected.length > 0 && (
              <>
                <button
                  style={{ ...primaryBtn, minHeight: 52, opacity: busy ? 0.55 : 1 }}
                  onClick={() => bulk("shortlist")}
                  disabled={busy}
                >
                  Shortlist ({selected.length})
                </button>
                <button
                  style={{ ...softBtn, minHeight: 52, background: "#FFE9E1", color: "#9A3F0E", opacity: busy ? 0.55 : 1 }}
                  onClick={() => setRejectOpen(true)}
                  disabled={busy}
                >
                  Reject…
                </button>
              </>
            )}
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {statuses.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  minHeight: 44, padding: "0 18px", borderRadius: 999, border: "none",
                  cursor: "pointer", fontWeight: 600, fontSize: 14, whiteSpace: "nowrap",
                  background: statusFilter === s ? violet : lavender,
                  color: statusFilter === s ? "#FFFFFF" : deepViolet,
                }}
              >
                {s === "ALL" ? `All (${applicants.length})` : `${s.replaceAll("_", " ")} (${count(s)})`}
              </button>
            ))}
          </div>

          {selected.length === 0 && applicants.length > 0 && (
            <p style={{ fontSize: 13.5, color: muted, marginTop: 14 }}>
              Tick students to shortlist or reject them together.
            </p>
          )}

          <div className="mt-5 space-y-3">
            {visible.length === 0 ? (
              <div style={{ textAlign: "center", padding: "36px 12px" }}>
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
                  {applicants.length === 0 ? "No applicants yet" : "Nobody matches"}
                </p>
                <p style={{ fontSize: 14.5, color: muted, marginTop: 6 }}>
                  {applicants.length === 0
                    ? "Students will appear here after they apply."
                    : "Try a different search or stage."}
                </p>
              </div>
            ) : (
              visible.map(applicantRow)
            )}
          </div>
        </section>
      )}

      {/* rounds tab */}
      {tab === "rounds" && (
        <section style={{ ...cardStyle, marginTop: 20, padding: "clamp(18px, 4vw, 28px)" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>
                Interview rounds
              </h2>
              <p style={{ fontSize: 14, color: muted, marginTop: 2 }}>
                Students see these dates on the drive page.
              </p>
            </div>
            {!addRoundOpen && (
              <button style={{ ...primaryBtn, minHeight: 52 }} onClick={() => setAddRoundOpen(true)}>
                <Plus size={17} /> Add round
              </button>
            )}
          </div>

          {addRoundOpen && (
            <div
              className="mt-5"
              style={{ borderRadius: 24, background: lavender, padding: 20 }}
            >
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="flex-1">
                  <label style={labelStyle} htmlFor="round-name">Round name</label>
                  <input
                    id="round-name"
                    style={inputStyle}
                    placeholder="e.g. Technical"
                    value={roundName}
                    onChange={(e) => setRoundName(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="flex-1">
                  <label style={labelStyle} htmlFor="round-when">
                    Date &amp; time (IST, optional)
                  </label>
                  <input
                    id="round-when"
                    type="datetime-local"
                    style={inputStyle}
                    value={roundWhenInput}
                    onChange={(e) => setRoundWhenInput(e.target.value)}
                  />
                </div>
              </div>
              {roundWhenInput && istInputToIso(roundWhenInput)! < new Date().toISOString() && (
                <p style={{ fontSize: 13, color: "#6B4E00", marginTop: 10 }}>
                  This date is in the past — you can still add the round if it is correct.
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  style={{ ...primaryBtn, minHeight: 52, opacity: roundName.trim() ? 1 : 0.55 }}
                  onClick={addRound}
                  disabled={!roundName.trim()}
                >
                  Add round
                </button>
                <button
                  style={{ ...softBtn, minHeight: 52, background: "#FFFFFF" }}
                  onClick={() => setAddRoundOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {roundsFailed ? (
            <div
              className="mt-6 flex flex-wrap items-center justify-between gap-3"
              style={{ borderRadius: 22, background: "#FFE9E1", padding: "16px 20px" }}
            >
              <p style={{ fontSize: 14, color: "#9A3F0E" }}>
                Rounds could not load. The rest of the page stays usable.
              </p>
              <button style={{ ...primaryBtn, minHeight: 48, fontSize: 15 }} onClick={loadRounds}>
                Retry rounds
              </button>
            </div>
          ) : rounds.length === 0 && !addRoundOpen ? (
            <div style={{ textAlign: "center", padding: "36px 12px" }}>
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
                No rounds yet
              </p>
              <p style={{ fontSize: 14.5, color: muted, marginTop: 6 }}>
                Add the first round so students can plan.
              </p>
            </div>
          ) : (
            <div className="mt-7">
              {rounds.map((r, i) => (
                <div key={r.id} className="flex gap-4">
                  {/* timeline rail */}
                  <div className="flex flex-col items-center">
                    <span
                      aria-hidden
                      style={{
                        width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        background: r.scheduled_at ? violet : lavender,
                        color: r.scheduled_at ? "#FFFFFF" : deepViolet,
                        fontFamily: fredoka, fontWeight: 600, fontSize: 16,
                        boxShadow: claySmallShadow,
                      }}
                    >
                      {i + 1}
                    </span>
                    {i < rounds.length - 1 && (
                      <span aria-hidden style={{ width: 3, flex: 1, background: lavender, borderRadius: 999, margin: "6px 0" }} />
                    )}
                  </div>
                  <div
                    className="mb-5 min-w-0 flex-1"
                    style={{
                      borderRadius: 24, background: "#FBFAFF",
                      boxShadow: claySmallShadow, padding: 20,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>
                        {r.name}
                      </p>
                      {r.scheduled_at ? (
                        <Chip tint="#E4FAF0" color="#14532D">Scheduled</Chip>
                      ) : (
                        <Chip tint="#FFF6DE" color="#6B4E00">Needs date</Chip>
                      )}
                    </div>
                    <p
                      className="flex items-center gap-2"
                      style={{
                        fontSize: 16, marginTop: 8,
                        fontWeight: r.scheduled_at ? 700 : 400,
                        color: r.scheduled_at ? ink : muted,
                      }}
                    >
                      <CalendarClock size={18} color={r.scheduled_at ? deepViolet : muted} />
                      {r.scheduled_at ? roundWhen(r.scheduled_at) : "Date to be announced"}
                    </p>
                    <p style={{ fontSize: 13.5, color: muted, marginTop: 6 }}>
                      {r.results.pass} pass · {r.results.fail} fail · {r.results.absent} absent
                    </p>

                    {editRoundId === r.id ? (
                      <div className="mt-4">
                        <input
                          type="datetime-local"
                          style={{ ...inputStyle, maxWidth: 320 }}
                          value={editWhenInput}
                          onChange={(e) => setEditWhenInput(e.target.value)}
                          aria-label={`Date and time for ${r.name} (IST)`}
                          autoFocus
                        />
                        {editWhenInput && istInputToIso(editWhenInput)! < new Date().toISOString() && (
                          <p style={{ fontSize: 13, color: "#6B4E00", marginTop: 8 }}>
                            This date is in the past — save anyway if it is correct.
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button style={{ ...primaryBtn, minHeight: 48, fontSize: 15 }} onClick={() => saveRoundWhen(r.id)}>
                            Save date
                          </button>
                          <button style={{ ...softBtn, minHeight: 48, fontSize: 15 }} onClick={() => setEditRoundId("")}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          style={{ ...softBtn, minHeight: 48, fontSize: 15 }}
                          onClick={() => {
                            setEditRoundId(r.id);
                            setEditWhenInput(isoToIstInput(r.scheduled_at));
                          }}
                        >
                          <CalendarClock size={16} />
                          {r.scheduled_at ? "Change date" : "Add date"}
                        </button>
                        <Link
                          href={`${basePath}/drives/${id}/rounds/${r.id}/import`}
                          style={{ ...softBtn, minHeight: 48, fontSize: 15 }}
                        >
                          Import results
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* offers tab */}
      {tab === "offers" && (
        <section style={{ ...cardStyle, marginTop: 20, padding: "clamp(18px, 4vw, 28px)" }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Offers</h2>
          <p style={{ fontSize: 14, color: muted, marginTop: 2 }}>
            {count("OFFERED")} waiting on student · {count("ACCEPTED")} accepted
            {count("DECLINED") > 0 ? ` · ${count("DECLINED")} declined` : ""}
          </p>
          <div className="mt-6 space-y-3">
            {offers.length === 0 ? (
              <div style={{ textAlign: "center", padding: "36px 12px" }}>
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
                  No offers yet
                </p>
                <p style={{ fontSize: 14.5, color: muted, marginTop: 6 }}>
                  Shortlist a student, then tap “Give offer” on their row.
                </p>
                <button
                  style={{ ...primaryBtn, minHeight: 52, marginTop: 18 }}
                  onClick={() => setTab("applicants")}
                >
                  Go to applicants
                </button>
              </div>
            ) : (
              offers.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center gap-4"
                  style={{
                    borderRadius: 24, background: "#FBFAFF",
                    boxShadow: claySmallShadow, padding: 18,
                  }}
                >
                  <span
                    aria-hidden
                    style={{
                      width: 44, height: 44, borderRadius: "50%",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: a.status === "ACCEPTED" ? "#E4FAF0" : lavender,
                      color: a.status === "ACCEPTED" ? "#14532D" : deepViolet,
                      fontFamily: fredoka, fontWeight: 600, fontSize: 15,
                    }}
                  >
                    {initials(a.student.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate" style={{ fontSize: 16, fontWeight: 700 }}>
                      {a.student.name}
                    </p>
                    <p style={{ fontSize: 13.5, color: muted, marginTop: 2 }}>
                      {a.status === "OFFERED" && "Waiting on student to accept"}
                      {a.status === "ACCEPTED" && "Placed — paperwork next"}
                      {a.status === "DECLINED" && "Student declined this offer"}
                    </p>
                  </div>
                  <DriveStatusChip status={a.status} />
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* mobile sticky shortlist */}
      {selected.length > 0 && tab === "applicants" && (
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
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22, color: "#9A3F0E" }}>
              Cancel this drive?
            </h2>
            <p style={{ fontSize: 14.5, color: muted, marginTop: 10, lineHeight: 1.55 }}>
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
                  ...primaryBtn, flex: 1, background: "#B34A00",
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
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22, color: "#9A3F0E" }}>
              Reject {selected.length} student{selected.length === 1 ? "" : "s"}?
            </h2>
            <p style={{ fontSize: 14.5, color: muted, marginTop: 10, lineHeight: 1.55 }}>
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
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22, marginBottom: 20 }}>
              Offer to {offerFor.student.name}
            </h2>
            <div className="space-y-4">
              <div>
                <label style={labelStyle} htmlFor="offer-package">Package (LPA)</label>
                <input
                  id="offer-package"
                  style={inputStyle}
                  type="text"
                  inputMode="decimal"
                  value={offerPackage}
                  onChange={(e) => setOfferPackage(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="12"
                />
              </div>
              <div>
                <label style={labelStyle} htmlFor="offer-days">Expires in (days)</label>
                <input
                  id="offer-days"
                  style={inputStyle}
                  type="text"
                  inputMode="numeric"
                  value={offerDays}
                  onChange={(e) => setOfferDays(e.target.value.replace(/[^0-9]/g, ""))}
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
