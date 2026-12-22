// drive detail: the company, your fit, and one clear apply moment
// layout + values from Figma frame 70:485 (see figma-build/code-from-design)
"use client";

import { CSSProperties, ReactNode, use, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError, isNotFound } from "@/lib/api";
import { ApplicationSummary, DriveSummary, packageText } from "@/lib/types";
import { ErrorState, Loading, StatusBadge } from "@/components/astryx-ui";
import { Celebration, CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  skyTint: "#EAF5FF",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  mintText: "#14532D",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  butterText: "#6B4E00",
  peachTint: "#FFE9E1",
  peachText: "#7A2E14",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 36, deep = false): CSSProperties {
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

// little puffy chip, 34px tall like the design
function PuffyChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        minHeight: 34,
        padding: "7px 16px",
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

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({
  children,
  onClick,
  href,
  tone = "violet",
  disabled,
  minWidth,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "violet" | "soft";
  disabled?: boolean;
  minWidth?: number;
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    minWidth,
    padding: "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 16,
    color: tone === "violet" ? "#FFFFFF" : C.ink,
    cursor: disabled ? "wait" : "pointer",
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
    opacity: disabled ? 0.65 : 1,
  };
  if (href) {
    return (
      <Link href={href} className="clay-btn" style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

// "3 days left" -> rough hours, so the deadline chip can turn peach in time
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;

  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

// mobile accordion row, 72px tall like Figma frame 70:632
function MobileAccordion({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section style={{ ...clay(C.white, 28), padding: "14px 16px" }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center"
        style={{
          gap: 12,
          minHeight: 44,
          padding: 0,
          border: "none",
          background: "transparent",
          textAlign: "left",
          color: C.ink,
          cursor: "pointer",
        }}
      >
        <span className="min-w-0 flex-1">
          <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 15.5 }}>
            {title}
          </span>
          <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>{sub}</span>
        </span>
        <span aria-hidden style={{ fontSize: 16, color: C.muted }}>
          {open ? "⌃" : "⌄"}
        </span>
      </button>
      {open && <div style={{ marginTop: 12 }}>{children}</div>}
    </section>
  );
}

export default function DriveDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [drive, setDrive] = useState<DriveSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const [mySkillIds, setMySkillIds] = useState<string[]>([]);
  const [pack, setPack] = useState<any[]>([]);
  const [packError, setPackError] = useState(false);
  const [packLoaded, setPackLoaded] = useState(false);

  function load() {
    setLoadError(null);
    setNotFound(false);

    get<DriveSummary>(`/student/drives/${id}`)
      .then(setDrive)
      .catch((err) => {
        // a bad id is a dead end, not a loading screen
        if (isNotFound(err)) setNotFound(true);
        else setLoadError(apiError(err));
      });

    // my skills decide the "you have it" pills; applications decide applied state
    get<{ skills: { id: string }[] }>("/student/profile")
      .then((p) => setMySkillIds(p.skills.map((s) => s.id)))
      .catch(() => {});

    get<ApplicationSummary[]>("/student/applications")
      .then((apps) => {
        const mine = apps.find((a) => a.drive.id === id && a.status !== "WITHDRAWN");
        if (mine) setApplied(true);
      })
      .catch(() => {});
  }

  useEffect(load, [id]);

  // company prep pack: resources the department tagged for this company
  function loadPack(companyId: string) {
    setPackError(false);

    get<any>(`/student/prepare/resources?company_id=${companyId}`)
      .then((d) => {
        setPack(d.resources);
        setPackLoaded(true);
      })
      .catch(() => setPackError(true));
  }

  useEffect(() => {
    if (!drive) return;
    loadPack(drive.company.id);
  }, [drive]);

  async function apply() {
    setBusy(true);
    try {
      await post(`/student/drives/${id}/apply`, { accept_drive_share: true });
      setApplied(true);
      setJustApplied(true);
      setShowConsent(false);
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
        title="This drive isn't available"
        message="It may have closed, or the link is wrong. Your other drives and applications are still here."
        actionLabel="Back to drives"
        actionHref="/student/drives"
      />
    );
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load this drive"
        message="This is on us, not you — your applications are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!drive) return <Loading />;

  const closed = drive.status === "CLOSED" || drive.time_left === "Deadline passed";
  const firstFailedReason = drive.reasons.find((r) => !r.passed)?.message;
  const closedLabel =
    drive.status !== "PUBLISHED" ? "This drive is closed" : drive.time_left === "Deadline passed" ? "Deadline passed" : null;

  const facts: [string, string][] = [
    ["Package", packageText(drive.package_min_lpa, drive.package_max_lpa)],
    ["Work mode", drive.work_mode],
    ["Location", drive.location ?? "—"],
    ["Openings", drive.openings !== null ? String(drive.openings) : "—"],
    ["Deadline", drive.deadline_ist],
    ["Time left", drive.time_left],
    ["Resume", drive.resume_required ? "Required" : "Optional"],
  ];

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.98) translateY(8px); }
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

      {/* mobile layout, values from Figma frame 70:632 */}
      <div className="lg:hidden" style={{ paddingBottom: 76 }}>
        <div className="flex items-center justify-between" style={{ gap: 12 }}>
          <Link
            href="/student/drives"
            className="clay-btn"
            style={{
              ...claySmall(C.white),
              display: "inline-flex",
              alignItems: "center",
              minHeight: 44,
              padding: "8px 20px",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 15,
              color: C.violetDeep,
              textDecoration: "none",
            }}
          >
            ‹ All drives
          </Link>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>Drive detail</p>
        </div>

        {/* hero */}
        <section
          className="clay-pop"
          style={{
            ...clay(C.lavender, 32),
            background:
              "radial-gradient(420px 220px at 92% -40px, rgba(255,181,158,0.55), transparent 65%), radial-gradient(340px 200px at -40px 110%, rgba(155,232,200,0.45), transparent 65%), #EAE4FF",
            padding: 16,
            marginTop: 12,
          }}
        >
          <div className="flex items-start" style={{ gap: 12 }}>
            <CompanyTile name={drive.company.name} size={56} />
            <div className="min-w-0 flex-1">
              <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: 1.25 }}>
                {drive.company.name}
              </h1>
              <p style={{ fontSize: 15, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>
                {drive.role_title}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 16 }}>
            {applied ? (
              <PuffyChip bg={C.mintTint} color={C.mintText}>✓ Applied</PuffyChip>
            ) : drive.eligible ? (
              <PuffyChip bg={C.mintTint} color={C.mintText}>✓ Eligible</PuffyChip>
            ) : (
              <PuffyChip bg={C.peachTint} color={C.peachText}>✗ Not eligible yet</PuffyChip>
            )}
            {closed ? (
              <PuffyChip bg={C.peachTint} color={C.peachText}>
                {drive.status === "CLOSED" ? "Closed" : "Deadline passed"}
              </PuffyChip>
            ) : (
              <PuffyChip bg={C.skyTint} color="#1D4E79">
                {drive.time_left}
              </PuffyChip>
            )}
            {drive.package_min_lpa !== null && (
              <span
                className="ml-auto"
                style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, color: C.violetDeep }}
              >
                {packageText(drive.package_min_lpa, drive.package_max_lpa)}
              </span>
            )}
          </div>
        </section>

        {justApplied && (
          <section
            className="clay-pop relative overflow-hidden"
            style={{ ...clay("#E9F9EE", 32), padding: "24px 20px", marginTop: 16, textAlign: "center" }}
          >
            <Celebration />
            <div className="relative">
              <p style={{ fontSize: 32 }} aria-hidden>🎉</p>
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22, marginTop: 6 }}>
                Application in. Nicely done.
              </h2>
              <p style={{ fontSize: 14, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
                {drive.company.name} has your profile. Start the prep pack below — that&apos;s how shortlists happen.
              </p>
              <div className="flex flex-wrap justify-center" style={{ gap: 10, marginTop: 16 }}>
                <PuffyButton href="/student/applications">Track application</PuffyButton>
                <PuffyButton tone="soft" href="/student/prepare">Start preparing</PuffyButton>
              </div>
            </div>
          </section>
        )}

        {/* key facts, two columns */}
        <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 32), padding: 16, marginTop: 16 }}>
          <div className="grid grid-cols-2" style={{ gap: "18px 16px" }}>
            {(
              [
                ["Deadline", drive.deadline_ist],
                ["Mode · Place", drive.location ? `${drive.work_mode.charAt(0) + drive.work_mode.slice(1).toLowerCase()} · ${drive.location}` : drive.work_mode.charAt(0) + drive.work_mode.slice(1).toLowerCase()],
                ["Openings", drive.openings !== null ? String(drive.openings) : "—"],
                ["Resume", drive.resume_required ? "Required" : "Optional"],
              ] as [string, string][]
            ).map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p style={{ fontSize: 12.5, color: C.muted }}>{label}</p>
                <p style={{ fontSize: 14.5, fontWeight: 600, marginTop: 2, lineHeight: 1.4 }}>{value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* eligibility brief */}
        <section
          className="clay-pop clay-pop-1"
          style={{
            ...clay(drive.eligible ? C.mintTint : C.peachTint, 32),
            padding: 16,
            marginTop: 16,
          }}
        >
          <h2
            style={{
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 17,
              color: drive.eligible ? C.mintText : C.peachText,
            }}
          >
            {drive.eligible ? "✓ You clear every bar" : "✗ Not eligible yet"}
          </h2>
          <p
            style={{
              fontSize: 14,
              color: drive.eligible ? C.mintText : C.peachText,
              marginTop: 4,
              lineHeight: 1.5,
            }}
          >
            {drive.eligible
              ? "Department, batch, marks — all clear."
              : drive.reasons
                  .filter((r) => !r.passed)
                  .map((r) => r.message)
                  .join(" · ")}
          </p>
        </section>

        {/* skills brief */}
        {drive.skills.length > 0 && (
          <section className="clay-pop clay-pop-2" style={{ ...clay(C.white, 32), padding: 16, marginTop: 16 }}>
            <div className="flex items-center justify-between" style={{ gap: 12 }}>
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                Skills · {drive.match.matched} of {drive.match.total} listed
              </h2>
              <span className="flex shrink-0" style={{ gap: 5 }} aria-hidden>
                {Array.from({ length: drive.match.total }).map((_, i) => (
                  <span
                    key={i}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: i < drive.match.matched ? "#2FA97C" : C.lavender,
                    }}
                  />
                ))}
              </span>
            </div>
            {drive.skills.some((s) => mySkillIds.includes(s.id)) && (
              <p style={{ fontSize: 14.5, color: C.mintText, marginTop: 10, lineHeight: 1.5 }}>
                ✓ {drive.skills.filter((s) => mySkillIds.includes(s.id)).map((s) => s.name).join(" · ")}
              </p>
            )}
            {drive.skills.some((s) => !mySkillIds.includes(s.id)) && (
              <p style={{ fontSize: 14.5, color: C.butterText, marginTop: 4, lineHeight: 1.5 }}>
                ○ Still to learn:{" "}
                {drive.skills.filter((s) => !mySkillIds.includes(s.id)).map((s) => s.name).join(" · ")}
              </p>
            )}
          </section>
        )}

        {/* detail accordions keep the page short */}
        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          <MobileAccordion title="About the role" sub="See details — work, team & expectations">
            {drive.description ? (
              <p className="whitespace-pre-wrap" style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>
                {drive.description}
              </p>
            ) : (
              <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>
                {drive.role_title} at {drive.company.name} — {drive.title}.{" "}
                {drive.location ? `${drive.work_mode} in ${drive.location}.` : drive.work_mode}
              </p>
            )}
          </MobileAccordion>

          <MobileAccordion title="Rounds & process" sub="See details — assessment, then interviews">
            {(drive.rounds?.length ?? 0) > 0 && (
              <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
                {drive.rounds!.map((r, i) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between"
                    style={{ ...claySmall(C.white), borderRadius: 24, minHeight: 52, padding: "10px 16px", gap: 12 }}
                  >
                    <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14.5, color: C.ink }}>
                      {i + 1}. {r.name}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: r.scheduled_at_ist ? C.violetDeep : C.muted, textAlign: "right" }}>
                      {r.scheduled_at_ist ?? "Date to be announced"}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>
              Prep for {drive.company.name}
            </p>
            {packError ? (
              <div style={{ marginTop: 10 }}>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55 }}>
                  The resources picked for {drive.company.name} didn&apos;t load.
                </p>
                <button
                  type="button"
                  className="clay-btn"
                  onClick={() => loadPack(drive.company.id)}
                  style={{
                    ...claySmall(C.lavenderPale),
                    marginTop: 10,
                    minHeight: 44,
                    padding: "8px 18px",
                    border: "none",
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 14,
                    color: C.ink,
                    cursor: "pointer",
                  }}
                >
                  Try again
                </button>
              </div>
            ) : pack.length > 0 ? (
              <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
                {pack.slice(0, 3).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center"
                    style={{ ...claySmall(C.lavenderPale), borderRadius: 24, minHeight: 48, padding: "8px 12px 8px 16px", gap: 10 }}
                  >
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-0 flex-1"
                      style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14, color: C.ink, textDecoration: "none", lineHeight: 1.3 }}
                    >
                      {r.title}
                    </a>
                    <span
                      style={{
                        ...claySmall(r.status === "DONE" ? C.mint : C.white),
                        padding: "6px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        color: r.status === "DONE" ? C.mintText : C.muted,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.status === "DONE" ? "Done" : "To do"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 14, color: C.muted, marginTop: 10, lineHeight: 1.55 }}>
                {packLoaded
                  ? `No pack picked for ${drive.company.name} yet — the full library still has your back.`
                  : "Loading your prep pack…"}
              </p>
            )}
            <div className="flex flex-wrap" style={{ gap: 10, marginTop: 16 }}>
              <PuffyButton href="/student/ats-checker">ATS check →</PuffyButton>
              <PuffyButton tone="soft" href="/student/mock-interview">Mock interview →</PuffyButton>
            </div>
            <Link
              href="/student/prepare"
              style={{ display: "inline-block", marginTop: 14, fontSize: 14, fontWeight: 700, color: C.violetDeep, textDecoration: "none" }}
            >
              Open full Prepare library →
            </Link>
          </MobileAccordion>

          <MobileAccordion title="Full eligibility & criteria" sub="See details — every bar, checked">
            <div style={{ display: "grid", gap: 8 }}>
              {drive.reasons.map((r) => (
                <div
                  key={r.rule}
                  className="flex items-center"
                  style={{
                    gap: 12,
                    minHeight: 44,
                    padding: "8px 16px 8px 8px",
                    borderRadius: 999,
                    background: r.passed ? C.mintTint : C.peachTint,
                  }}
                >
                  <span
                    aria-hidden
                    className="flex shrink-0 items-center justify-center"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#FFFFFF",
                      background: r.passed
                        ? "radial-gradient(circle at 32% 28%, #7BE3A8, #2FA97C 70%)"
                        : "radial-gradient(circle at 32% 28%, #FFC4AC, #E0653A 70%)",
                    }}
                  >
                    {r.passed ? "✓" : "✗"}
                  </span>
                  <span style={{ fontSize: 14, color: r.passed ? C.mintText : C.peachText }}>{r.message}</span>
                </div>
              ))}
            </div>
          </MobileAccordion>
        </div>

        <p style={{ fontSize: 13, color: C.muted, marginTop: 16, lineHeight: 1.5 }}>
          Applying shares your profile snapshot — you&apos;ll confirm first.
        </p>

        {/* bottom apply bar: one big button only, same as Profile save bar */}
        {!showConsent && (
          <div
            className="lg:hidden"
            style={{
              position: "fixed",
              left: 20,
              right: 20,
              bottom: "calc(12px + env(safe-area-inset-bottom))",
              zIndex: 20,
              ...clay(C.white, 999),
              boxShadow:
                "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 0 -8px 28px rgba(90,70,180,0.22), 12px 16px 24px rgba(90,70,180,0.18)",
              padding: 8,
            }}
          >
            {applied ? (
              <Link
                href="/student/applications"
                className="clay-btn"
                style={{
                  ...clay(C.violet, 999, true),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "100%",
                  minHeight: 52,
                  padding: "12px 24px",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 16,
                  color: "#FFFFFF",
                  textDecoration: "none",
                }}
              >
                Track application →
              </Link>
            ) : drive.can_apply ? (
              <button
                type="button"
                className="clay-btn"
                disabled={busy}
                onClick={() => setShowConsent(true)}
                style={{
                  ...clay(C.violet, 999, true),
                  width: "100%",
                  minHeight: 52,
                  padding: "12px 24px",
                  border: "none",
                  cursor: busy ? "wait" : "pointer",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 16,
                  color: "#FFFFFF",
                  opacity: busy ? 0.65 : 1,
                }}
              >
                {busy ? "Applying…" : "Apply now →"}
              </button>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                style={{
                  ...clay(closedLabel ? C.lavenderPale : C.peachTint, 999),
                  width: "100%",
                  minHeight: 52,
                  padding: "10px 18px",
                  border: "none",
                  cursor: "not-allowed",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 14.5,
                  lineHeight: 1.3,
                  color: closedLabel ? C.muted : C.peachText,
                }}
              >
                {closedLabel ?? (firstFailedReason ? `Not eligible — ${firstFailedReason}` : "Not eligible yet")}
              </button>
            )}
          </div>
        )}
      </div>

      {/* desktop layout stays exactly as before */}
      <div className="hidden lg:block">
      <Link
        href="/student/drives"
        className="clay-btn"
        style={{
          ...claySmall(C.white),
          display: "inline-flex",
          alignItems: "center",
          minHeight: 44,
          padding: "8px 18px",
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 14.5,
          color: C.ink,
          textDecoration: "none",
        }}
      >
        ← All drives
      </Link>

      {/* company hero */}
      <section
        className="clay-pop relative overflow-hidden"
        style={{
          ...clay(C.lavender, 36),
          background:
            "radial-gradient(520px 280px at 92% -40px, rgba(255,181,158,0.55), transparent 65%), radial-gradient(420px 240px at -40px 110%, rgba(155,232,200,0.45), transparent 65%), #EAE4FF",
          padding: "32px 36px",
          marginTop: 16,
        }}
      >
        <div className="flex flex-wrap items-start" style={{ gap: 24 }}>
          <CompanyTile name={drive.company.name} size={72} />
          <div className="min-w-[240px] flex-1">
            <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 36, lineHeight: 1.15 }}>
              {drive.company.name}
            </h1>
            <p style={{ fontSize: 15.5, color: C.muted, marginTop: 4 }}>
              {drive.role_title} · {drive.title}
            </p>
            <div className="flex flex-wrap items-center" style={{ gap: 12, marginTop: 18 }}>
              {applied ? (
                <PuffyChip bg={C.mintTint} color={C.mintText}>✓ Applied</PuffyChip>
              ) : drive.eligible ? (
                <PuffyChip bg={C.mintTint} color={C.mintText}>✓ Eligible</PuffyChip>
              ) : (
                <PuffyChip bg={C.peachTint} color={C.peachText}>✗ Not eligible yet</PuffyChip>
              )}
              {closed ? (
                <PuffyChip bg={C.peachTint} color={C.peachText}>
                  {drive.status === "CLOSED" ? "Closed" : "Deadline passed"}
                </PuffyChip>
              ) : (
                <PuffyChip bg={C.skyTint} color="#1D4E79">
                  {drive.time_left}
                </PuffyChip>
              )}
              {drive.package_min_lpa !== null && (
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: C.violetDeep }}>
                  {packageText(drive.package_min_lpa, drive.package_max_lpa)}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* applied celebration */}
      {justApplied && (
        <section
          className="clay-pop relative overflow-hidden"
          style={{ ...clay("#E9F9EE", 36), padding: "28px 32px", marginTop: 20, textAlign: "center" }}
        >
          <Celebration />
          <div className="relative">
            <p style={{ fontSize: 36 }} aria-hidden>🎉</p>
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 26, marginTop: 8 }}>
              Application in. Nicely done.
            </h2>
            <p style={{ fontSize: 14.5, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
              {drive.company.name} has your profile. While they review, start the prep pack below — that&apos;s how shortlists happen.
            </p>
            <div className="flex flex-wrap justify-center" style={{ gap: 12, marginTop: 18 }}>
              <PuffyButton href="/student/applications">Track application</PuffyButton>
              <PuffyButton tone="soft" href="/student/prepare">Start preparing</PuffyButton>
            </div>
          </div>
        </section>
      )}

      {/* facts + skills */}
      <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "28px 36px", marginTop: 24 }}>
        <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: "26px 32px" }}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <p style={{ fontSize: 12.5, fontWeight: 700, color: C.muted }}>{label}</p>
              <p
                style={{
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: label === "Deadline" ? 15.5 : 17,
                  marginTop: 4,
                }}
              >
                {value}
              </p>
            </div>
          ))}
          <div>
            <p style={{ fontSize: 12.5, fontWeight: 700, color: C.muted }}>Skill match</p>
            <p className="flex items-center" style={{ gap: 6, marginTop: 8 }}>
              {Array.from({ length: drive.match.total }).map((_, i) => (
                <span
                  key={i}
                  aria-hidden
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: i < drive.match.matched ? C.violet : C.lavender,
                    boxShadow: "inset 2px 2px 3px rgba(255,255,255,0.7), inset -2px -2px 3px rgba(43,33,69,0.12)",
                  }}
                />
              ))}
              <span style={{ fontSize: 13, color: C.muted, marginLeft: 6 }}>{drive.match.text}</span>
            </p>
          </div>
        </div>

        {drive.skills.length > 0 && (
          <>
            <div style={{ height: 2, background: C.lavenderPale, borderRadius: 999, margin: "26px 0 20px" }} />
            <div className="flex flex-wrap items-baseline justify-between" style={{ gap: 12 }}>
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>Skills they listed</h2>
              <p style={{ fontSize: 12.5, color: C.muted }}>
                {drive.match.text} — missing skills don&apos;t block applying
              </p>
            </div>
            <div className="flex flex-wrap" style={{ gap: 12, marginTop: 16 }}>
              {drive.skills.map((s) => {
                const have = mySkillIds.includes(s.id);
                return (
                  <span
                    key={s.id}
                    style={{
                      ...claySmall(have ? C.mintTint : C.butterTint),
                      display: "inline-flex",
                      alignItems: "center",
                      minHeight: 40,
                      padding: "9px 20px",
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: have ? C.mintText : C.butterText,
                    }}
                  >
                    {have ? `✓ ${s.name} — you have it` : `○ ${s.name} — to learn`}
                  </span>
                );
              })}
            </div>
          </>
        )}

        {drive.description && (
          <div style={{ marginTop: 26 }}>
            <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>About this role</h3>
            <p
              className="whitespace-pre-wrap"
              style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginTop: 8 }}
            >
              {drive.description}
            </p>
          </div>
        )}
      </section>

      {/* rounds with date and time, when the college has set them */}
      {(drive.rounds?.length ?? 0) > 0 && (
        <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "26px 36px", marginTop: 24 }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Rounds &amp; process</h2>
          <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
            {drive.rounds!.map((r, i) => (
              <div
                key={r.id}
                className="flex items-center justify-between"
                style={{ ...claySmall(C.lavenderPale), borderRadius: 24, minHeight: 52, padding: "10px 20px", gap: 16 }}
              >
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15, color: C.ink }}>
                  {i + 1}. {r.name}
                </span>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: r.scheduled_at_ist ? C.violetDeep : C.muted }}>
                  {r.scheduled_at_ist ?? "Date to be announced"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* eligibility in words + prep pack, side by side like the design */}
      <div className="grid lg:grid-cols-[minmax(0,700fr)_minmax(0,396fr)]" style={{ gap: 24, marginTop: 24 }}>
        <section className="clay-pop clay-pop-2" style={{ ...clay(C.white, 36), padding: "26px 36px" }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>
            {drive.eligible ? "You clear every bar" : "Your eligibility"}
          </h2>
          <p style={{ fontSize: 14, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
            {drive.eligible
              ? "Department, batch, marks — everything checks out. The only step left is applying."
              : "Here's exactly where you stand. Fix what's fixable, then this drive opens."}
          </p>
          <div style={{ marginTop: 18, display: "grid", gap: 8 }}>
            {drive.reasons.map((r) => (
              <div
                key={r.rule}
                className="flex items-center"
                style={{
                  gap: 14,
                  minHeight: 38,
                  padding: "6px 18px 6px 8px",
                  borderRadius: 999,
                  background: r.passed ? C.mintTint : C.peachTint,
                }}
              >
                <span
                  aria-hidden
                  className="flex shrink-0 items-center justify-center"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#FFFFFF",
                    background: r.passed
                      ? "radial-gradient(circle at 32% 28%, #7BE3A8, #2FA97C 70%)"
                      : "radial-gradient(circle at 32% 28%, #FFC4AC, #E0653A 70%)",
                    boxShadow: "inset 2px 2px 4px rgba(255,255,255,0.6), inset -2px -2px 4px rgba(43,33,69,0.15)",
                  }}
                >
                  {r.passed ? "✓" : "✗"}
                </span>
                <span style={{ fontSize: 14, color: r.passed ? C.mintText : C.peachText }}>{r.message}</span>
              </div>
            ))}
          </div>
        </section>

        {/* company prep pack */}
        <section className="clay-pop clay-pop-2" style={{ ...clay(C.butterTint, 36), padding: "26px 32px" }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
            Prep for {drive.company.name}
          </h2>
          <p style={{ fontSize: 13.5, color: C.butterText, marginTop: 6, lineHeight: 1.55 }}>
            Picked for this company. Finish these before the first round.
          </p>

          {packError ? (
            <div style={{ marginTop: 18 }}>
              <p style={{ fontSize: 14, color: C.butterText, lineHeight: 1.55 }}>
                The resources picked for {drive.company.name} didn&apos;t load. Your drive details are fine.
              </p>
              <button
                type="button"
                className="clay-btn"
                onClick={() => loadPack(drive.company.id)}
                style={{
                  ...claySmall(C.white),
                  marginTop: 12,
                  minHeight: 40,
                  padding: "8px 18px",
                  border: "none",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 14,
                  color: C.ink,
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
            </div>
          ) : pack.length > 0 ? (
            <div style={{ marginTop: 18, display: "grid", gap: 10 }}>
              {pack.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center"
                  style={{ ...claySmall(C.white), borderRadius: 24, minHeight: 48, padding: "8px 12px 8px 20px", gap: 12 }}
                >
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1"
                    style={{
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 14.5,
                      color: C.ink,
                      textDecoration: "none",
                      lineHeight: 1.3,
                    }}
                  >
                    {r.title}
                  </a>
                  <span
                    style={{
                      ...claySmall(r.status === "DONE" ? C.mint : C.lavenderPale),
                      padding: "6px 14px",
                      fontSize: 12,
                      fontWeight: 700,
                      color: r.status === "DONE" ? C.mintText : C.muted,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {r.status === "DONE" ? "Done" : "To do"}
                  </span>
                </div>
              ))}
            </div>
          ) : packLoaded ? (
            <p style={{ fontSize: 14, color: C.butterText, marginTop: 18, lineHeight: 1.55 }}>
              No pack picked for {drive.company.name} yet — the full library still has your back.
            </p>
          ) : (
            <p style={{ fontSize: 14, color: C.butterText, marginTop: 18 }}>Loading your prep pack…</p>
          )}

          <Link
            href="/student/prepare"
            style={{
              display: "inline-block",
              marginTop: 20,
              fontSize: 14,
              fontWeight: 700,
              color: C.violetDeep,
              textDecoration: "none",
            }}
          >
            Open full Prepare library →
          </Link>
        </section>
      </div>

      {/* walk in ready: kept from before, real next actions */}
      <section className="clay-pop clay-pop-3" style={{ ...clay(C.white, 36), padding: "24px 32px", marginTop: 24 }}>
        <div className="flex flex-wrap items-center" style={{ gap: 16 }}>
          <div>
            <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>Walk in ready</h3>
            <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>
              Check how your resume scores against this role, then rehearse the interview out loud.
            </p>
          </div>
          <div className="ml-auto flex flex-wrap" style={{ gap: 12 }}>
            <PuffyButton href="/student/ats-checker">ATS check →</PuffyButton>
            <PuffyButton tone="soft" href="/student/mock-interview">Mock interview →</PuffyButton>
          </div>
        </div>
      </section>

      {/* sticky apply bar: deadline and the main action stay in reach */}
      <div className="sticky z-40" style={{ bottom: 16, marginTop: 24 }}>
        <section style={{ ...clay(C.white, 32), padding: "18px 36px" }}>
          <div className="flex flex-wrap items-center" style={{ gap: 16 }}>
            <div>
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                Apply by {drive.deadline_ist}
              </p>
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                {applied
                  ? "You're in. Track rounds and results from My applications."
                  : "Next step: confirm sharing your profile snapshot — nothing is sent before that."}
              </p>
            </div>

            <div className="ml-auto">
              {applied ? (
                <div className="flex items-center" style={{ gap: 14 }}>
                  <StatusBadge status="APPLIED" />
                  <PuffyButton tone="soft" href="/student/applications">
                    Track application
                  </PuffyButton>
                </div>
              ) : drive.can_apply ? (
                <PuffyButton minWidth={224} onClick={() => setShowConsent(true)}>
                  Apply now →
                </PuffyButton>
              ) : (
                <p style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>
                  {drive.status !== "PUBLISHED"
                    ? "This drive is closed."
                    : drive.time_left === "Deadline passed"
                      ? "The deadline has passed."
                      : "Fix the items above in your profile, then apply."}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      </div>

      {/* consent modal: own clay dialog, astryx one rendered unstyled */}
      {showConsent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(43,33,69,0.45)", padding: 20 }}
          role="dialog"
          aria-modal="true"
          aria-label="Share your profile"
          onClick={() => !busy && setShowConsent(false)}
        >
          <div
            style={{
              ...clay(C.white, 32, true),
              width: "100%",
              maxWidth: 460,
              padding: 24,
              maxHeight: "calc(100dvh - 40px)",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 24,
                lineHeight: 1.2,
                color: C.ink,
                margin: 0,
              }}
            >
              Share your profile?
            </h2>
            <p
              style={{
                fontSize: 15,
                lineHeight: 1.55,
                color: C.muted,
                marginTop: 10,
              }}
            >
              {drive.company.name} will see your profile + resume for this
              drive. Snapshot stays frozen.
            </p>

            <button
              type="button"
              role="checkbox"
              aria-checked={agreed}
              onClick={() => setAgreed(!agreed)}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                width: "100%",
                textAlign: "left",
                marginTop: 20,
                padding: 16,
                borderRadius: 20,
                border: "none",
                background: agreed ? C.lavenderPale : "#F7F4FF",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: agreed ? C.violet : C.white,
                  boxShadow: agreed
                    ? "0 6px 14px rgba(106,69,232,0.35)"
                    : "inset 0 0 0 2px #C9BDF2",
                  color: "#FFFFFF",
                  fontSize: 16,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {agreed ? "✓" : ""}
              </span>
              <span
                style={{
                  fontSize: 15,
                  lineHeight: 1.45,
                  fontWeight: 600,
                  color: C.ink,
                  paddingTop: 3,
                }}
              >
                I agree to share with {drive.company.name}
              </span>
            </button>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowConsent(false)}
                disabled={busy}
                style={{
                  ...clay(C.white, 999),
                  flex: 1,
                  minHeight: 52,
                  padding: "12px 20px",
                  border: "none",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 16,
                  color: C.ink,
                  cursor: busy ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={apply}
                disabled={!agreed || busy}
                style={{
                  flex: 1,
                  minHeight: 52,
                  padding: "12px 20px",
                  borderRadius: 999,
                  border: "none",
                  background: agreed ? C.violet : "#E4DEF7",
                  color: agreed ? "#FFFFFF" : "#6B5CA5",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 16,
                  cursor: agreed && !busy ? "pointer" : "not-allowed",
                  boxShadow: agreed
                    ? "0 8px 18px rgba(106,69,232,0.35)"
                    : "none",
                }}
              >
                {busy ? "Applying…" : "Apply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
