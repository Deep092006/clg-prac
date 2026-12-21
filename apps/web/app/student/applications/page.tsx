// my applications: every application with its place in the journey, in clay
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { get, apiError} from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { ErrorState, Loading, StatusBadge } from "@/components/astryx-ui";
import { CompanyTile, JourneyStage } from "@/components/vibe";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  butterTint: "#FFF6DE",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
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

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link
      href={href}
      className="clay-btn"
      style={{
        ...clay(C.violet, 999, true),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 48,
        padding: "12px 26px",
        fontFamily: fredoka,
        fontWeight: 600,
        fontSize: 16,
        color: "#FFFFFF",
        textDecoration: "none",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Link>
  );
}

// journey as puffy blobs on a soft track, same as home
function ClayJourney({ stages }: { stages: JourneyStage[] }) {
  return (
    <div className="relative" style={{ marginTop: 4 }}>
      {/* soft track behind the blobs */}
      <span
        aria-hidden
        className="absolute"
        style={{
          left: "12%",
          right: "12%",
          top: 21,
          height: 10,
          borderRadius: 999,
          background: C.lavenderPale,
          boxShadow: "inset 3px 3px 6px rgba(43,33,69,0.08)",
        }}
      />
      <div className="relative flex">
        {stages.map((stage, i) => {
          const isCurrent = stage.state === "current";
          const isDone = stage.state === "done";
          return (
            <div key={stage.label} className="flex flex-1 flex-col items-center text-center">
              <span
                className="flex items-center justify-center"
                style={{
                  width: isCurrent ? 52 : 44,
                  height: isCurrent ? 52 : 44,
                  borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                  background: isDone
                    ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)"
                    : isCurrent
                      ? "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)"
                      : C.lavenderPale,
                  boxShadow: isCurrent
                    ? "inset 6px 6px 10px rgba(255,255,255,0.4), inset -6px -6px 10px rgba(0,0,0,0.18), 10px 14px 20px rgba(90,70,180,0.35)"
                    : "inset 5px 5px 9px rgba(255,255,255,0.65), inset -5px -5px 9px rgba(43,33,69,0.08), 7px 9px 14px rgba(90,70,180,0.16)",
                  color: stage.state === "todo" ? C.muted : "#FFFFFF",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: isCurrent ? 19 : 16,
                }}
              >
                {isDone ? "✓" : i + 1}
              </span>
              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14, marginTop: 10 }}>
                {stage.label}
              </span>
              <span style={{ fontSize: 12, color: C.muted }}>{stage.detail}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// where this application stands, in journey words
function stagesFor(a: ApplicationSummary): JourneyStage[] {
  const s = a.status;
  const applied: JourneyStage = {
    label: "Applied",
    detail: "Sent",
    state: "done",
  };
  const review: JourneyStage = {
    label: "Review",
    detail:
      s === "APPLIED"
        ? "With the cell"
        : s === "REJECTED"
          ? "Not selected"
          : s === "WITHDRAWN"
            ? "Withdrawn"
            : "Cleared",
    state:
      s === "APPLIED"
        ? "current"
        : s === "REJECTED" || s === "WITHDRAWN"
          ? "todo"
          : "done",
  };
  const rounds: JourneyStage = {
    label: "Rounds",
    detail:
      s === "IN_ROUNDS"
        ? a.next_round
          ? `Next: ${a.next_round.name}`
          : "In progress"
        : s === "SHORTLISTED"
          ? "Shortlisted"
          : s === "OFFERED" || s === "ACCEPTED" || s === "DECLINED"
            ? "Cleared"
            : "Ahead",
    state:
      s === "IN_ROUNDS" || s === "SHORTLISTED"
        ? "current"
        : s === "OFFERED" || s === "ACCEPTED" || s === "DECLINED"
          ? "done"
          : "todo",
  };
  const offer: JourneyStage = {
    label: "Offer",
    detail:
      s === "ACCEPTED"
        ? "Accepted"
        : s === "OFFERED"
          ? "Waiting on you"
          : s === "DECLINED"
            ? "Declined"
            : "The goal",
    state: s === "ACCEPTED" ? "done" : s === "OFFERED" ? "current" : "todo",
  };
  return [applied, review, rounds, offer];
}

function nextLine(a: ApplicationSummary) {
  if (a.who_acts_next === "You") {
    return a.status === "OFFERED"
      ? "Your move: respond to the offer."
      : "Your move: check the application page.";
  }
  if (a.who_acts_next === "Nobody") return "Nothing pending on this one.";
  return `With the placement cell — results usually land after the ${a.drive.deadline_ist.split(",")[0]} deadline.`;
}

// card tint follows how alive the application is
function cardTint(a: ApplicationSummary) {
  if (a.status === "OFFERED" || a.status === "ACCEPTED") return C.mintTint;
  if (a.status === "REJECTED" || a.status === "WITHDRAWN" || a.status === "DECLINED") return C.lavenderPale;
  return C.white;
}

export default function ApplicationsPage() {
  const [apps, setApps] = useState<ApplicationSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  function load() {
    setLoadError(null);
    get<ApplicationSummary[]>("/student/applications")
      .then(setApps)
      .catch((err) => setLoadError(apiError(err)));
  }

  useEffect(load, []);

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your applications"
        message="This is on us, not you — your applications are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!apps) return <Loading />;

  const live = apps.filter((a) => a.status !== "REJECTED" && a.status !== "WITHDRAWN" && a.status !== "DECLINED");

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
        .clay-row { transition: transform .2s ${SPRING}; }
        .clay-row:hover { transform: translateY(-3px); }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn, .clay-row { transition: none !important; }
        }
      `}</style>

      <div className="clay-pop">
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>My applications</h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6, maxWidth: 560, lineHeight: 1.55 }}>
          {apps.length === 0
            ? "Every application you send will live here, with its next step in plain words."
            : `${live.length} live, ${apps.length - live.length} closed. Waiting is part of the season — each card tells you whose move it is.`}
        </p>
      </div>

      {apps.length === 0 ? (
        <div className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "40px 36px", textAlign: "center", marginTop: 24 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Your first application starts here</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
            Pick a drive that matches your profile and apply. After that, this page tracks every step for you.
          </p>
          <div style={{ marginTop: 20 }}>
            <PuffyButton href="/student/drives">Browse drives</PuffyButton>
          </div>
        </div>
      ) : (
        <div className="clay-pop clay-pop-1 space-y-5" style={{ marginTop: 24 }}>
          {apps.map((a) => {
            const closed = a.status === "REJECTED" || a.status === "WITHDRAWN" || a.status === "DECLINED";
            return (
              <Link key={a.id} href={`/student/applications/${a.id}`} className="clay-row block" style={{ textDecoration: "none", color: C.ink }}>
                <div style={{ ...clay(cardTint(a), 32), padding: "24px 26px", opacity: closed ? 0.82 : 1 }}>
                  <div className="flex flex-wrap items-start gap-4">
                    <CompanyTile name={a.drive.company} size={48} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, lineHeight: 1.3 }}>
                        {a.drive.company} — {a.drive.role_title}
                      </p>
                      <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>{nextLine(a)}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <div style={{ marginTop: 20 }}>
                    <ClayJourney stages={stagesFor(a)} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
