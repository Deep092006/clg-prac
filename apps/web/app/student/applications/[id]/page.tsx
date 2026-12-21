// one application in detail: where it stands and its full story, in clay
"use client";

import { CSSProperties, ReactNode, use, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError, isNotFound } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { ErrorState, Loading, StatusBadge } from "@/components/astryx-ui";
import { CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  butter: "#FFE29A",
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
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="clay-btn"
      onClick={onClick}
      disabled={disabled}
      style={{
        ...clay(C.white, 999),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 48,
        padding: "12px 26px",
        fontFamily: fredoka,
        fontWeight: 600,
        fontSize: 16,
        color: C.ink,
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

export default function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [app, setApp] = useState<ApplicationSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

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
          <CompanyTile name={app.drive.company} size={64} />
          <div className="min-w-[240px] flex-1">
            <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 32, lineHeight: 1.15 }}>{app.drive.company}</h1>
            <p style={{ fontSize: 15, color: C.muted, marginTop: 4 }}>
              {app.drive.role_title} · {app.drive.title}
            </p>
            <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 16 }}>
              <PuffyChip bg={C.white} color={C.ink}>
                Applied {new Date(app.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </PuffyChip>
              <PuffyChip bg={C.butter} color="#6B4E00">
                Next step: {app.who_acts_next}
              </PuffyChip>
            </div>
          </div>
          <StatusBadge status={app.status} />
        </div>

        {canWithdraw && (
          <div style={{ marginTop: 22 }}>
            <PuffyButton onClick={withdraw} disabled={busy}>
              {busy ? "Withdrawing…" : "Withdraw application"}
            </PuffyButton>
          </div>
        )}
      </section>

      {/* timeline: puffy dots on a soft track */}
      <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "28px 32px", marginTop: 24 }}>
        <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Timeline</h2>
        <div style={{ marginTop: 22 }}>
          {(app.timeline ?? []).map((e, i) => (
            <div key={i} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className="flex shrink-0 items-center justify-center" style={dotStyle(e.type)} aria-hidden>
                  {dotMark(e.type)}
                </span>
                {i < (app.timeline ?? []).length - 1 && (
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
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>{eventLabels[e.type] ?? e.type}</p>
                {e.note && <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>{e.note}</p>}
                <p style={{ fontFamily: mono, fontSize: 12, color: C.muted, marginTop: 4 }}>
                  {new Date(e.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
