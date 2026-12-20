// clay style home: soft 3d puffy surfaces, everything looks touchable
"use client";

import { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#7A6FA3",
  violet: "#7C5CFC",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  skyTint: "#EAF5FF",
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

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({
  children,
  href,
  onClick,
  tone = "violet",
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: "violet" | "soft";
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    padding: "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 16,
    color: tone === "violet" ? "#FFFFFF" : C.ink,
    cursor: "pointer",
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
  };
  if (href) {
    return (
      <Link href={href} className="clay-btn" style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick}>
      {children}
    </button>
  );
}

// little puffy chip for labels and countdowns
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

// countdown chip color follows how close the deadline is
function urgency(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const totalHours = drive.time_left.includes("hour") ? hours : hours * 24;
  if (totalHours <= 48) return { bg: C.peach, color: "#7A2E14" };
  if (totalHours <= 24 * 7) return { bg: C.butter, color: "#6B4E00" };
  return { bg: C.skyTint, color: "#1D4E79" };
}

// readiness as a big puffy orb with a soft progress ring
function ReadinessOrb({ done, total, ready }: { done: number; total: number; ready: boolean }) {
  const pct = total === 0 ? 0 : done / total;
  const r = 62;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: 150, height: 150 }}>
      <svg width="150" height="150" viewBox="0 0 150 150" aria-hidden>
        <circle cx="75" cy="75" r={r} fill="none" stroke={C.lavender} strokeWidth="10" />
        <circle
          cx="75"
          cy="75"
          r={r}
          fill="none"
          stroke={ready ? "#2FA97C" : C.violet}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          transform="rotate(-90 75 75)"
          style={{ transition: `stroke-dashoffset 1s ${SPRING}` }}
        />
      </svg>
      <div
        className="clay-orb absolute flex flex-col items-center justify-center text-center"
        style={{
          inset: 16,
          borderRadius: "50%",
          background: ready
            ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)"
            : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
          boxShadow:
            "inset 8px 8px 16px rgba(255,255,255,0.45), inset -8px -8px 16px rgba(0,0,0,0.16), 10px 14px 22px rgba(90,70,180,0.3)",
          color: "#FFFFFF",
        }}
      >
        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1 }}>
          {done}/{total}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", marginTop: 4 }}>
          {ready ? "READY" : "ALMOST"}
        </span>
      </div>
    </div>
  );
}

export function HomeClay(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const statTiles = [
    { label: "Applied", value: stats.applied, bg: C.skyTint, note: "First click is the hardest" },
    { label: "In rounds", value: stats.inRounds, bg: C.butterTint, note: "Rounds open after shortlists" },
    { label: "Offers", value: stats.offers, bg: C.mintTint, note: "Waiting for your answer" },
  ];

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
        .clay-pop-4 { animation-delay: .24s; }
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
        .clay-orb { animation: clayBreathe 5s ease-in-out infinite; }
        @keyframes clayBreathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop, .clay-orb { animation: none !important; }
          .clay-btn, .clay-row { transition: none !important; }
        }
      `}</style>

      {/* hero: big puffy panel with the readiness orb */}
      <section className="clay-pop" style={{ ...clay(C.white, 36), padding: "32px 36px" }}>
        <div className="flex flex-wrap items-center gap-8">
          <div className="min-w-[260px] flex-1">
            <PuffyChip bg={C.lavender} color={C.violetDeep}>
              {greeting}, {firstName}
            </PuffyChip>
            <h1
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 38,
                lineHeight: 1.15,
                marginTop: 16,
              }}
            >
              {headline}
            </h1>
            <p style={{ color: C.muted, fontSize: 16, lineHeight: 1.55, marginTop: 10, maxWidth: 520 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div style={{ marginTop: 22 }}>
                <PuffyButton href={heroCta.href}>{heroCta.label} →</PuffyButton>
              </div>
            )}
          </div>
          <div className="flex flex-col items-center gap-3">
            <ReadinessOrb done={totalDone} total={totalFields} ready={ready} />
            <p style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>
              {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
            </p>
          </div>
        </div>
      </section>

      {/* journey: puffy blobs on a soft track */}
      <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "28px 32px", marginTop: 24 }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Your placement journey</h2>
          <p style={{ fontSize: 13.5, color: C.muted }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="relative" style={{ marginTop: 26 }}>
          {/* soft track behind the blobs */}
          <span
            aria-hidden
            className="absolute"
            style={{
              left: "12%",
              right: "12%",
              top: 27,
              height: 12,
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
                      width: isCurrent ? 66 : 56,
                      height: isCurrent ? 66 : 56,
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
                      fontSize: isCurrent ? 22 : 18,
                    }}
                  >
                    {isDone ? "✓" : i + 1}
                  </span>
                  <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15, marginTop: 12 }}>
                    {stage.label}
                  </span>
                  <span style={{ fontSize: 12.5, color: C.muted }}>{stage.detail}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* stats: three puffy pastel tiles */}
      <section className="clay-pop clay-pop-2 grid gap-5 sm:grid-cols-3" style={{ marginTop: 24 }}>
        {statTiles.map((t) => (
          <div key={t.label} style={{ ...clay(t.bg, 32), padding: "22px 26px" }}>
            <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 44, lineHeight: 1, display: "block" }}>
              {t.value}
            </span>
            <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16, display: "block", marginTop: 8 }}>
              {t.label}
            </span>
            <span style={{ fontSize: 13, color: C.muted, display: "block", marginTop: 2 }}>{t.note}</span>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]" style={{ marginTop: 24 }}>
        <div className="min-w-0">
          {/* next moves */}
          <section className="clay-pop clay-pop-3">
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Your next moves</h2>
            <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Tap one. That&apos;s the whole plan for today.</p>
            <div className="space-y-4" style={{ marginTop: 16 }}>
              {pendingOffers.map((o) => (
                <Link key={o.id} href="/student/offers" className="clay-row block" style={{ textDecoration: "none", color: C.ink }}>
                  <div style={{ ...clay(C.mintTint, 30), padding: "20px 24px" }}>
                    <div className="flex items-center gap-4">
                      <CompanyTile name={o.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                          Offer from {o.drive.company} — {o.drive.role_title}
                        </p>
                        <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                          Respond by {o.expires_ist}. Take your time, read every line.
                        </p>
                      </div>
                      <PuffyChip bg={C.mint} color="#14532D">
                        🎉 Offer
                      </PuffyChip>
                    </div>
                  </div>
                </Link>
              ))}

              {roundApps.map((a) => {
                const round = a.next_round!;
                const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                return (
                  <div key={a.id} style={{ ...clay(C.butterTint, 30), padding: "20px 24px" }}>
                    <div className="flex flex-wrap items-center gap-4">
                      <CompanyTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                          {round.name} — {a.drive.company}
                        </p>
                        <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <PuffyChip bg={C.mint} color="#14532D">
                          ✓ You&apos;re confirmed
                        </PuffyChip>
                      ) : (
                        <PuffyButton onClick={() => onConfirm(a.id, round.id)}>I&apos;ll be there</PuffyButton>
                      )}
                    </div>
                  </div>
                );
              })}

              {eligibleDrives.slice(0, 3).map((d) => {
                const chip = urgency(d);
                return (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="clay-row block" style={{ textDecoration: "none", color: C.ink }}>
                    <div style={{ ...clay(C.white, 30), padding: "20px 24px" }}>
                      <div className="flex items-center gap-4">
                        <CompanyTile name={d.company.name} />
                        <div className="min-w-0 flex-1">
                          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                            {d.role_title} — {d.company.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-3" style={{ marginTop: 6 }}>
                            <SkillDots matched={d.match.matched} total={d.match.total} />
                            <span style={{ fontSize: 13, color: C.muted }}>Apply by {d.deadline_ist}</span>
                          </div>
                        </div>
                        <span style={{ ...claySmall(chip.bg), fontFamily: mono, fontSize: 12.5, fontWeight: 700, color: chip.color, padding: "8px 14px", whiteSpace: "nowrap" }}>
                          {d.time_left}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}

              {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                <div style={{ ...clay(C.lavenderPale, 30), padding: "22px 26px" }}>
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                    A quiet day. That&apos;s fine — seasons have quiet days.
                  </p>
                  <p style={{ fontSize: 14, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
                    New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                  </p>
                </div>
              )}
            </div>
            <div style={{ marginTop: 18 }}>
              <PuffyButton href="/student/drives" tone="soft">
                See all company drives →
              </PuffyButton>
            </div>
          </section>
        </div>

        {/* right rail */}
        <div className="min-w-0 space-y-6">
          <section className="clay-pop clay-pop-3" style={{ ...clay(C.white, 32), padding: "24px 26px" }}>
            <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>Applications at a glance</h3>
            {applications.length === 0 ? (
              <p style={{ fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div className="space-y-3" style={{ marginTop: 14 }}>
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="clay-row block" style={{ textDecoration: "none", color: C.ink }}>
                    <div style={{ ...clay(C.lavenderPale, 22), padding: "12px 16px" }}>
                      <div className="flex items-center gap-3">
                        <CompanyTile name={a.drive.company} size={36} />
                        <div className="min-w-0 flex-1">
                          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>{a.drive.company}</p>
                          <p style={{ fontSize: 12.5, color: C.muted }}>
                            {statusWords[a.status] ?? a.status}
                            {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <PuffyButton href="/student/applications" tone="soft">
                View all applications
              </PuffyButton>
            </div>
          </section>

          <section className="clay-pop clay-pop-4" style={{ ...clay(C.butterTint, 32), padding: "24px 26px" }}>
            <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>Today&apos;s small win</h3>
            {prepare ? (
              <>
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, marginTop: 8 }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p style={{ fontSize: 14, color: C.muted, marginTop: 5, lineHeight: 1.55 }}>
                  {prepare.company} lists it, your profile doesn&apos;t yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p style={{ fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
                Your skills cover the drives you&apos;re eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="flex flex-wrap gap-3" style={{ marginTop: 16 }}>
              <PuffyButton href="/student/prepare">Open prepare</PuffyButton>
              <PuffyButton href="/student/mock-interview" tone="soft">
                Mock interview
              </PuffyButton>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
