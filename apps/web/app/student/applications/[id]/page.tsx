// one application in detail: where it stands and its full story, in clay
"use client";

import { CSSProperties, ReactNode, use, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError, isNotFound } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  peachTint: "#FFE9E1",
  peachText: "#7A2E14",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  mintText: "#14532D",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  butterText: "#6B4E00",
  skyTint: "#EAF5FF",
  skyText: "#1D4E79",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const mono = "var(--font-mono), monospace";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 32, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

// smaller clay recipe for chips and small pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// little puffy chip for facts
function PuffyChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "7px 14px",
        fontSize: 13,
        fontWeight: 700,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// soft puffy button: squashes when pressed, like real clay
function PuffyButton({
  children,
  onClick,
  disabled,
  variant = "white",
  width,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: "white" | "violet";
  width?: number;
}) {
  const isViolet = variant === "violet";
  return (
    <button
      type="button"
      className="clay-btn"
      onClick={onClick}
      disabled={disabled}
      style={{
        ...clay(isViolet ? C.violet : C.white, 999, isViolet),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        width,
        maxWidth: "100%",
        minHeight: 48,
        padding: "12px 26px",
        fontFamily: fredoka,
        fontWeight: 600,
        fontSize: 16,
        color: isViolet ? C.white : C.ink,
        cursor: disabled ? "wait" : "pointer",
        border: "none",
        whiteSpace: "nowrap",
        opacity: disabled ? 0.65 : 1,
      }}
    >
      {children}
    </button>
  );
}

// status pill in the hero corner, colors follow the design
const statusPills: Record<string, { bg: string; color: string; label: string }> = {
  IN_ROUNDS: { bg: C.butter, color: C.butterText, label: "In rounds" },
  SHORTLISTED: { bg: C.lavender, color: C.violetDeep, label: "Shortlisted" },
  APPLIED: { bg: C.skyTint, color: C.skyText, label: "Applied" },
  OFFERED: { bg: C.mint, color: C.mintText, label: "Offer received" },
  ACCEPTED: { bg: C.mint, color: C.mintText, label: "Placed" },
  REJECTED: { bg: C.peachTint, color: C.peachText, label: "Not selected" },
  WITHDRAWN: { bg: C.lavenderPale, color: C.muted, label: "Withdrawn" },
  DECLINED: { bg: C.peachTint, color: C.peachText, label: "Offer declined" },
};

function StatusPill({ status }: { status: string }) {
  const pill = statusPills[status] ?? { bg: C.lavenderPale, color: C.muted, label: status };
  return (
    <span
      style={{
        ...claySmall(pill.bg),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        height: 34,
        minWidth: 132,
        padding: "0 20px",
        fontSize: 13,
        fontWeight: 700,
        color: pill.color,
        whiteSpace: "nowrap",
      }}
    >
      {pill.label}
    </span>
  );
}

// timeline dot color follows whether the moment was good news
function dotStyle(type: string): CSSProperties {
  const good = ["APPLIED", "SHORTLISTED", "ATTENDANCE_CONFIRMED", "ROUND_PASSED", "OFFER_ISSUED", "OFFER_ACCEPTED"].includes(type);
  const bad = ["REJECTED", "ROUND_FAILED", "ROUND_ABSENT", "OFFER_REVOKED", "OFFER_EXPIRED"].includes(type);
  return {
    width: 34,
    height: 34,
    borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
    background: good
      ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)"
      : bad
        ? "radial-gradient(circle at 32% 26%, #FFD9CC, #FFB59E 60%, #E8764F)"
        : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)",
    boxShadow:
      "inset 4px 4px 7px rgba(255,255,255,0.4), inset -4px -4px 7px rgba(0,0,0,0.15), 6px 8px 12px rgba(90,70,180,0.22)",
    color: "#FFFFFF",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 14,
  };
}

// good moments get a tick, the rest a soft dot
function dotMark(type: string) {
  const good = ["APPLIED", "SHORTLISTED", "ATTENDANCE_CONFIRMED", "ROUND_PASSED", "OFFER_ISSUED", "OFFER_ACCEPTED"].includes(type);
  return good ? "✓" : "•";
}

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

// friendly note under a timeline event when the api sends none
function eventNote(type: string, note: string | null, company: string) {
  if (note) return note;
  if (type === "APPLIED") return `Profile snapshot and resume shared with ${company}.`;
  if (type === "SHORTLISTED") return "You cleared the profile review. Rounds are next.";
  if (type === "ROUND_PASSED") return "You cleared this round.";
  if (type === "ATTENDANCE_CONFIRMED") return "You confirmed you'll be there.";
  return null;
}

// "18 Dec 2026, 6:42 PM IST" for a timeline moment
function formatEventAt(iso: string) {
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

// the api sends round dates ready-made like "23 Dec 2026, 10:00 AM IST";
// parse the pieces back so we can add the weekday and count prep days
const monthNumbers: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

function parseRoundDate(text: string | null) {
  if (!text) return null;
  const match = text.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4}),\s+(\d{1,2}):(\d{2})\s+(AM|PM)/);
  if (!match) return null;
  const month = monthNumbers[match[2]];
  if (month === undefined) return null;
  return {
    day: Number(match[1]),
    month,
    monthName: match[2],
    year: Number(match[3]),
    time: `${match[4]}:${match[5]} ${match[6]}`,
  };
}

// weekday of a calendar date, safe from timezone shifts
function weekdayOf(year: number, month: number, day: number, style: "short" | "long") {
  return new Intl.DateTimeFormat("en-IN", { weekday: style, timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month, day, 12)),
  );
}

// "Wed 23 Dec, 10:00 AM IST" for the action card title
function roundTitleDate(text: string | null) {
  const parsed = parseRoundDate(text);
  if (!parsed) return null;
  return `${weekdayOf(parsed.year, parsed.month, parsed.day, "short")} ${parsed.day} ${parsed.monthName}, ${parsed.time} IST`;
}

// "Wed 23 Dec 2026, 10:00 AM IST" for the timeline note
function roundNoteDate(text: string | null) {
  const parsed = parseRoundDate(text);
  if (!parsed) return null;
  return `${weekdayOf(parsed.year, parsed.month, parsed.day, "short")} ${parsed.day} ${parsed.monthName} ${parsed.year}, ${parsed.time} IST`;
}

// "2 days to prep" counting from today in IST; null when past or unknown
function prepCountdown(text: string | null) {
  const parsed = parseRoundDate(text);
  if (!parsed) return null;

  const todayParts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(new Date());
  const part = (name: string) => Number(todayParts.find((p) => p.type === name)?.value);

  const roundDay = Date.UTC(parsed.year, parsed.month, parsed.day);
  const today = Date.UTC(part("year"), part("month") - 1, part("day"));
  const days = Math.round((roundDay - today) / 86400000);

  if (days < 0) return null;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days to prep`;
}

// one prep resource row from the prepare library
interface PrepRow {
  id: string;
  title: string;
  status: string;
  companyName: string | null;
}

export default function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [app, setApp] = useState<ApplicationSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [prep, setPrep] = useState<PrepRow[]>([]);
  const [counts, setCounts] = useState<{ total: number; inRounds: number; offers: number } | null>(null);

  function load() {
    setLoadError(null);
    setNotFound(false);

    get<ApplicationSummary>(`/student/applications/${id}`)
      .then(setApp)
      .catch((err) => {
        // a bad id is a dead end, not a loading screen
        if (isNotFound(err)) setNotFound(true);
        else setLoadError(apiError(err));
      });

    // footer counts come from the full list; a failure just hides the note
    get<ApplicationSummary[]>("/student/applications")
      .then((list) =>
        setCounts({
          total: list.length,
          inRounds: list.filter((a) => a.status === "IN_ROUNDS" || a.status === "SHORTLISTED").length,
          offers: list.filter((a) => a.status === "OFFERED" || a.status === "ACCEPTED").length,
        }),
      )
      .catch(() => setCounts(null));
  }

  useEffect(load, [id]);

  // prep pack for this company, same resources the drive page shows
  useEffect(() => {
    if (!app) return;
    const company = app.drive.company.trim().toLowerCase();

    get<{ resources: PrepRow[] }>("/student/prepare/resources")
      .then((d) =>
        setPrep(
          (d.resources ?? [])
            .filter((r) => (r.companyName ?? "").trim().toLowerCase() === company)
            .slice(0, 3),
        ),
      )
      .catch(() => setPrep([]));
  }, [app]);

  async function withdraw(message = "Withdraw this application? The company will lose access to your profile.") {
    if (!confirm(message)) return;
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

  // same confirm flow as home: server says yes first, then we reload
  async function confirmAttendance() {
    if (!app?.next_round) return;
    setConfirming(true);
    try {
      await post(`/student/applications/${id}/confirm-attendance`, {
        round_id: app.next_round.id,
      });
      toast("Attendance confirmed — see you there");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setConfirming(false);
    }
  }

  if (notFound) {
    return (
      <ErrorState
        detail={loadError}
        title="This application isn't available"
        message="The link may be wrong, or this application no longer exists. Your other applications are still here."
        actionLabel="Back to applications"
        actionHref="/student/applications"
      />
    );
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load this application"
        message="This is on us, not you — your application is safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!app) return <Loading />;

  const canWithdraw = !["ACCEPTED", "REJECTED", "WITHDRAWN", "DECLINED"].includes(app.status);
  const company = app.drive.company;
  const round = app.next_round;
  const roundDate = round ? roundTitleDate(round.scheduled_at_ist) : null;
  const countdown = round ? prepCountdown(round.scheduled_at_ist) : null;
  const parsedRound = round ? parseRoundDate(round.scheduled_at_ist) : null;
  const prepHeading = parsedRound
    ? `Prep for ${weekdayOf(parsedRound.year, parsedRound.month, parsedRound.day, "long")}`
    : `Prep for ${company}`;
  const appliedShort = new Date(app.applied_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });

  // timeline events, with the upcoming round added at the end
  const events = (app.timeline ?? []).map((e) => ({
    type: e.type,
    title: eventLabels[e.type] ?? e.type,
    note: eventNote(e.type, e.note, company),
    at: formatEventAt(e.at) as string | null,
  }));
  if (round) {
    const noteDate = roundNoteDate(round.scheduled_at_ist);
    events.push({
      type: "SCHEDULED",
      title: `${round.name} scheduled`,
      note: `${noteDate ?? "Date to be announced"}${round.attendance_confirmed ? " · Attendance confirmed" : ""}`,
      at: null,
    });
  }

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .clay-btn { transition: transform .18s ${SPRING}, box-shadow .18s ease; }
        .clay-btn:hover { transform: translateY(-2px) scale(1.02); }
        .clay-btn:active {
          transform: scale(.96);
          box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2) !important;
        }
        .appdetail-grid { display: flex; gap: 24px; align-items: flex-start; margin-top: 24px; }
        .appdetail-rail { width: 396px; flex-shrink: 0; }
        @media (max-width: 1180px) {
          .appdetail-grid { flex-direction: column; }
          .appdetail-rail { width: 100%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn { transition: none !important; }
        }
      `}</style>

      <Link
        href="/student/applications"
        className="clay-btn"
        style={{
          ...claySmall(C.white),
          display: "inline-flex",
          alignItems: "center",
          minHeight: 40,
          padding: "8px 18px",
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 14.5,
          color: C.ink,
          textDecoration: "none",
        }}
      >
        ← My applications
      </Link>

      {/* company hero: soft lavender with peach and mint glows, like drive detail */}
      <section
        className="clay-pop"
        style={{
          background:
            "radial-gradient(520px 280px at 92% -40px, rgba(255,181,158,0.55), transparent 65%), radial-gradient(420px 240px at -40px 110%, rgba(155,232,200,0.45), transparent 65%), #EAE4FF",
          borderRadius: 36,
          boxShadow:
            "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
          padding: "30px 32px",
          marginTop: 16,
        }}
      >
        <div className="flex flex-wrap items-start gap-5">
          <CompanyTile name={company} size={64} />
          <div className="min-w-[240px] flex-1">
            <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>{company}</h1>
            <p style={{ fontSize: 15.5, color: C.muted, marginTop: 4 }}>
              {app.drive.role_title} · {app.drive.title}
            </p>
            <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 16 }}>
              <PuffyChip bg={C.white} color={C.ink}>
                Applied {new Date(app.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
              </PuffyChip>
              <PuffyChip bg={C.butter} color={C.butterText}>
                {app.next_round && !app.next_round.attendance_confirmed
                  ? "Next step: you confirm"
                  : `Next step: ${app.who_acts_next}`}
              </PuffyChip>
            </div>
          </div>
          <StatusPill status={app.status} />
        </div>
      </section>

      {/* next round: confirm the slot, or tell the cell you can't make it */}
      {round && (
        <section className="clay-pop clay-pop-1" style={{ ...clay(C.butterTint, 36), padding: "26px 32px", marginTop: 24 }}>
          <div className="flex flex-wrap items-start gap-5">
            <span
              aria-hidden
              className="flex shrink-0 items-center justify-center"
              style={{
                ...clay(C.butter, 999),
                width: 56,
                height: 56,
                borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                fontSize: 20,
                color: C.butterText,
              }}
            >
              ◷
            </span>
            <div className="min-w-[260px] flex-1">
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 21, lineHeight: 1.25 }}>
                {round.name} — {roundDate ?? "date to be announced"}
              </h2>
              <p style={{ fontSize: 14, color: C.butterText, marginTop: 6, lineHeight: 1.55 }}>
                {round.attendance_confirmed
                  ? "You're confirmed. The panel is holding your slot — good luck."
                  : "Confirm so the panel holds your slot; you can still withdraw later."}
              </p>
              {round.attendance_confirmed ? (
                <div style={{ marginTop: 16 }}>
                  <PuffyChip bg={C.mint} color={C.mintText}>✓ You&apos;re confirmed</PuffyChip>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3" style={{ marginTop: 16 }}>
                  <PuffyButton variant="violet" width={196} onClick={confirmAttendance} disabled={confirming}>
                    {confirming ? "Confirming…" : "I'll be there ✓"}
                  </PuffyButton>
                  <PuffyButton
                    width={252}
                    disabled={busy}
                    onClick={() =>
                      withdraw("Can't make it? Withdrawing tells the placement cell and removes the company's access to your profile.")
                    }
                  >
                    {busy ? "Withdrawing…" : "Can't make it? Tell the cell"}
                  </PuffyButton>
                </div>
              )}
            </div>
            {countdown && (
              <span style={{ fontSize: 13.5, fontWeight: 700, color: C.butterText, alignSelf: "center", whiteSpace: "nowrap" }}>
                {countdown}
              </span>
            )}
          </div>
        </section>
      )}

      <div className="appdetail-grid">
        {/* timeline: puffy dots on a soft track */}
        <section className="clay-pop clay-pop-2" style={{ ...clay(C.white, 36), padding: "28px 32px", flex: 1, minWidth: 0, width: "100%" }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Timeline</h2>
          <div style={{ marginTop: 22 }}>
            {events.map((e, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="flex shrink-0 items-center justify-center" style={dotStyle(e.type)} aria-hidden>
                    {dotMark(e.type)}
                  </span>
                  {i < events.length - 1 && (
                    <span
                      aria-hidden
                      className="flex-1"
                      style={{
                        width: 10,
                        minHeight: 18,
                        borderRadius: 999,
                        background: C.lavenderPale,
                        boxShadow: "inset 2px 2px 4px rgba(43,33,69,0.08)",
                        marginTop: 4,
                        marginBottom: 4,
                      }}
                    />
                  )}
                </div>
                <div style={{ paddingBottom: 22 }}>
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>{e.title}</p>
                  {e.note && <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>{e.note}</p>}
                  {e.at && (
                    <p style={{ fontFamily: mono, fontWeight: 700, fontSize: 11.5, color: C.muted, marginTop: 4 }}>{e.at}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* right rail: what the company sees, prep, and the way out */}
        <aside className="appdetail-rail clay-pop clay-pop-2" style={{ ...clay(C.white, 36), padding: "28px 32px" }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
            {app.status === "WITHDRAWN" ? "What they saw" : "What they see"}
          </h2>
          <p style={{ fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.6 }}>
            {app.status === "WITHDRAWN" ? (
              <>
                You withdrew, so {company} no longer has access to your profile. The snapshot they saw was
                frozen on {appliedShort}.
              </>
            ) : (
              <>
                Your profile snapshot and resume, frozen as they were on {appliedShort}. Editing your profile now
                won&apos;t change this application.
              </>
            )}
          </p>

          {prep.length > 0 && (
            <>
              <div aria-hidden style={{ height: 2, background: C.lavenderPale, borderRadius: 999, margin: "20px 0" }} />
              <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>{prepHeading}</h3>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                {prep.map((r) => (
                  <Link
                    key={r.id}
                    href="/student/prepare"
                    className="clay-btn"
                    style={{
                      ...clay(C.lavenderPale, 23),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      minHeight: 46,
                      padding: "8px 20px",
                      textDecoration: "none",
                      color: C.ink,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: fredoka,
                        fontWeight: 600,
                        fontSize: 14,
                        lineHeight: 1.35,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {r.title}
                    </span>
                    <span
                      style={{
                        ...claySmall(r.status === "DONE" ? C.mint : C.white),
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        height: 30,
                        minWidth: 72,
                        padding: "0 12px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: r.status === "DONE" ? C.mintText : C.muted,
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      {r.status === "DONE" ? "Done" : "To do"}
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}

          {canWithdraw && (
            <div style={{ marginTop: 24 }}>
              <PuffyButton width={252} onClick={() => withdraw()} disabled={busy}>
                {busy ? "Withdrawing…" : "Withdraw application"}
              </PuffyButton>
              <p style={{ fontSize: 12.5, color: C.muted, marginTop: 12, lineHeight: 1.55 }}>
                Withdrawing removes {company}&apos; access to your profile. It can&apos;t be undone.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* counts stay in sync with My applications */}
      {counts && (
        <p style={{ textAlign: "center", fontSize: 13, color: C.muted, marginTop: 28, lineHeight: 1.6 }}>
          Counts stay in sync everywhere: {counts.total} applied · {counts.inRounds} in rounds · {counts.offers}{" "}
          offers. Status changes appear here and on My applications at the same time.
        </p>
      )}
    </div>
  );
}
