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
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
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

  const hours = hoursLeft(drive.time_left);
  const closed = drive.status === "CLOSED" || drive.time_left === "Deadline passed";
  const urgent = hours !== null && hours < 48;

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
                <PuffyChip bg={urgent ? C.peachTint : C.butter} color={urgent ? C.peachText : C.butterText}>
                  {urgent ? `${drive.time_left} — apply today` : drive.time_left}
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
                  : urgent
                    ? `${drive.time_left} — this is the last stretch.`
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

      {/* consent modal */}
      <Dialog
        isOpen={showConsent}
        onOpenChange={(open) => {
          if (!open) setShowConsent(false);
        }}
        purpose="form"
        padding={5}
      >
        <Heading level={2}>Share your profile?</Heading>
        <Text type="supporting" color="secondary" display="block">
          {drive.company.name} will see your profile snapshot and resume for
          this drive. Your details stay frozen as they are right now, even
          if you edit your profile later.
        </Text>

        <div className="mt-4">
          <CheckboxInput
            label={`I agree to share my profile with ${drive.company.name} for this drive`}
            value={agreed}
            onChange={(checked) => setAgreed(checked)}
          />
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            className="clay-btn"
            onClick={() => setShowConsent(false)}
            style={{
              ...clay(C.white, 999),
              display: "inline-flex",
              alignItems: "center",
              minHeight: 48,
              padding: "12px 26px",
              border: "none",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 16,
              color: C.ink,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          {/* plain clay pill: the astryx primary button renders invisible in
              this dialog (transparent bg, white label), same fix as ErrorState */}
          <button
            type="button"
            onClick={apply}
            disabled={!agreed || busy}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 48,
              padding: "12px 26px",
              borderRadius: 999,
              border: "none",
              background: agreed ? "#6A45E8" : "#E4DEF7",
              color: agreed ? "#FFFFFF" : "#6B5CA5",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 16,
              cursor: agreed && !busy ? "pointer" : "not-allowed",
              boxShadow: agreed ? "0 8px 18px rgba(106,69,232,0.35)" : "none",
            }}
          >
            {busy ? "Applying…" : "Apply"}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
