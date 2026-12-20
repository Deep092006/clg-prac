// glass style home: liquid glass panels floating over a soft living sky
"use client";

import Link from "next/link";
import { CSSProperties } from "react";
import { CompanyTile, JourneyStage, SkillDots } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// deep ink reads well on frosted glass over a light sky
const INK = "#10233B";
const MUTED = "#5B728C";
const BLUE = "#0071E3";
const mono = "var(--font-mono), monospace";

// the liquid glass recipe: frosted fill, bright rim, deep soft shadow, top highlight
const glass: CSSProperties = {
  background: "rgba(255,255,255,0.55)",
  backdropFilter: "blur(18px) saturate(160%)",
  WebkitBackdropFilter: "blur(18px) saturate(160%)",
  border: "1px solid rgba(255,255,255,0.7)",
  borderRadius: 26,
  boxShadow: "0 20px 50px rgba(16,35,59,0.12), inset 0 1px 0 rgba(255,255,255,0.8)",
};

// deadline urgency in plain words, same rules as the fresh home
function urgencyChip(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const isHours = drive.time_left.includes("hour");
  const totalHours = isHours ? hours : hours * 24;
  if (totalHours <= 48) return { label: drive.time_left, tone: "#C2261B", bg: "rgba(255,220,214,0.75)" };
  if (totalHours <= 24 * 7) return { label: drive.time_left, tone: "#9A5B00", bg: "rgba(255,240,204,0.8)" };
  return { label: drive.time_left, tone: MUTED, bg: "rgba(255,255,255,0.6)" };
}

// blurred color blobs drifting behind everything: the living sky
function Sky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 32 }}>
      <div className="glass-drift" style={{ position: "absolute", width: 520, height: 520, left: -140, top: -180, borderRadius: "50%", background: "radial-gradient(circle, #BFE0FF 0%, rgba(191,224,255,0) 70%)", filter: "blur(60px)" }} />
      <div className="glass-drift" style={{ position: "absolute", width: 460, height: 460, right: -120, top: -60, borderRadius: "50%", background: "radial-gradient(circle, #FFE3C9 0%, rgba(255,227,201,0) 70%)", filter: "blur(60px)", animationDelay: "-6s" }} />
      <div className="glass-drift" style={{ position: "absolute", width: 480, height: 480, left: "30%", bottom: -260, borderRadius: "50%", background: "radial-gradient(circle, #D6F5E3 0%, rgba(214,245,227,0) 70%)", filter: "blur(60px)", animationDelay: "-12s" }} />
      <div className="glass-drift" style={{ position: "absolute", width: 380, height: 380, right: "12%", bottom: -140, borderRadius: "50%", background: "radial-gradient(circle, #E4DEFF 0%, rgba(228,222,255,0) 70%)", filter: "blur(60px)", animationDelay: "-3s" }} />
    </div>
  );
}

// readiness as a floating glass orb with a specular highlight
function ReadinessOrb({ done, total, ready }: { done: number; total: number; ready: boolean }) {
  const pct = total === 0 ? 0 : done / total;
  return (
    <div className="glass-float relative" style={{ width: 140, height: 140 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: ready
            ? "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(190,240,215,0.75) 34%, rgba(62,207,110,0.55) 72%, rgba(20,140,70,0.5) 100%)"
            : "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(191,224,255,0.8) 34%, rgba(0,113,227,0.5) 72%, rgba(0,70,150,0.5) 100%)",
          border: "1px solid rgba(255,255,255,0.85)",
          boxShadow: "0 24px 48px rgba(16,35,59,0.22), inset 0 -14px 28px rgba(16,35,59,0.14), inset 0 10px 18px rgba(255,255,255,0.7)",
        }}
      />
      {/* specular dot */}
      <div aria-hidden style={{ position: "absolute", left: 30, top: 20, width: 34, height: 20, borderRadius: "50%", background: "rgba(255,255,255,0.95)", filter: "blur(3px)", transform: "rotate(-24deg)" }} />
      {/* progress arc hugging the orb */}
      <svg width="140" height="140" viewBox="0 0 140 140" className="absolute inset-0" aria-hidden>
        <circle cx="70" cy="70" r="64" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="4" />
        <circle
          cx="70"
          cy="70"
          r="64"
          fill="none"
          stroke={ready ? "#1E9E4A" : BLUE}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 64}
          strokeDashoffset={2 * Math.PI * 64 * (1 - pct)}
          transform="rotate(-90 70 70)"
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span style={{ fontSize: 30, fontWeight: 750, lineHeight: 1, color: INK }}>
          {done}/{total}
        </span>
        <span className="mt-1 text-xs font-bold uppercase tracking-wide" style={{ color: ready ? "#14703A" : "#0058B8" }}>
          {ready ? "Ready" : "Almost"}
        </span>
      </div>
    </div>
  );
}

// journey as a frosted pill track with a glowing fill
function JourneyGlass({ stages }: { stages: JourneyStage[] }) {
  const doneCount = stages.filter((s) => s.state === "done").length;
  const hasCurrent = stages.some((s) => s.state === "current");
  const pct = stages.length === 0 ? 0 : (doneCount + (hasCurrent ? 0.5 : 0)) / stages.length;
  return (
    <div className="relative">
      {/* track */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: 8,
          right: 8,
          top: 12,
          height: 10,
          borderRadius: 999,
          background: "rgba(255,255,255,0.5)",
          border: "1px solid rgba(255,255,255,0.7)",
          boxShadow: "inset 0 1px 3px rgba(16,35,59,0.1)",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: 8,
          top: 12,
          height: 10,
          width: `calc((100% - 16px) * ${pct})`,
          borderRadius: 999,
          background: "linear-gradient(90deg, #0071E3, #3ECF6E)",
          boxShadow: "0 0 14px rgba(0,113,227,0.45)",
          transition: "width 1s cubic-bezier(.22,1,.36,1)",
        }}
      />
      <div className="relative flex">
        {stages.map((stage, i) => (
          <div key={stage.label} className="flex flex-1 flex-col items-center text-center">
            <span
              className="flex items-center justify-center rounded-full text-sm font-bold"
              style={{
                width: 34,
                height: 34,
                background:
                  stage.state === "done"
                    ? "linear-gradient(145deg, #4DA3FF, #0071E3)"
                    : stage.state === "current"
                      ? "rgba(255,255,255,0.85)"
                      : "rgba(255,255,255,0.45)",
                color: stage.state === "done" ? "#FFFFFF" : stage.state === "current" ? BLUE : MUTED,
                border: stage.state === "current" ? `2px solid ${BLUE}` : "1px solid rgba(255,255,255,0.8)",
                boxShadow:
                  stage.state === "current"
                    ? "0 0 0 6px rgba(0,113,227,0.16), 0 8px 18px rgba(0,113,227,0.3)"
                    : "0 6px 14px rgba(16,35,59,0.12)",
              }}
            >
              {stage.state === "done" ? "✓" : i + 1}
            </span>
            <span className="mt-2 text-sm font-semibold" style={{ color: INK }}>
              {stage.label}
            </span>
            <span className="text-xs" style={{ color: MUTED }}>
              {stage.detail}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// frosted chip used for offers, confirmations, deadlines
function Chip({ label, tone, bg }: { label: string; tone: string; bg: string }) {
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-xs font-bold"
      style={{
        color: tone,
        background: bg,
        border: "1px solid rgba(255,255,255,0.75)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      {label}
    </span>
  );
}

export function HomeGlass(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const statTiles = [
    { label: "Applied", value: stats.applied, glow: "rgba(0,113,227,0.28)" },
    { label: "In rounds", value: stats.inRounds, glow: "rgba(255,160,90,0.32)" },
    { label: "Offers", value: stats.offers, glow: "rgba(62,207,110,0.3)" },
  ];

  return (
    <div className="relative" style={{ color: INK }}>
      <style>{`
        @keyframes glassDrift { 0% { transform: translate(0,0) scale(1); } 50% { transform: translate(26px,-18px) scale(1.06); } 100% { transform: translate(-18px,14px) scale(0.97); } }
        .glass-drift { animation: glassDrift 20s ease-in-out infinite alternate; }
        @keyframes glassFloat { 0%,100% { transform: translateY(-4px); } 50% { transform: translateY(4px); } }
        .glass-float { animation: glassFloat 6s ease-in-out infinite; }
        .glass-lift { transition: transform .25s ease, box-shadow .25s ease; }
        .glass-lift:hover { transform: translateY(-3px); box-shadow: 0 28px 60px rgba(16,35,59,0.18), inset 0 1px 0 rgba(255,255,255,0.85); }
        @media (prefers-reduced-motion: reduce) { .glass-drift, .glass-float { animation: none !important; } .glass-lift { transition: none; } }
      `}</style>
      <Sky />

      <div className="relative">
        {/* hero: big glass panel over the sky */}
        <section className="pp-rise" style={{ ...glass, borderRadius: 30, padding: "30px 32px" }}>
          <div className="flex flex-wrap items-center gap-8">
            <div className="min-w-[260px] flex-1">
              <p className="text-sm font-bold uppercase tracking-widest" style={{ color: BLUE }}>
                {greeting}, {firstName}
              </p>
              <h1 className="mt-2 leading-tight" style={{ fontSize: 40, fontWeight: 650, color: INK }}>
                {headline}
              </h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed" style={{ color: "#3D5A78" }}>
                {seniorLine}
              </p>
              {heroCta && (
                <div className="mt-6">
                  <Link
                    href={heroCta.href}
                    className="glass-lift inline-flex items-center gap-2 rounded-full"
                    style={{
                      background: "linear-gradient(145deg, #2E8BFF, #0071E3)",
                      color: "#FFFFFF",
                      fontWeight: 650,
                      fontSize: 15,
                      padding: "12px 24px",
                      boxShadow: "0 14px 30px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.45)",
                    }}
                  >
                    {heroCta.label} →
                  </Link>
                </div>
              )}
            </div>
            <div className="flex flex-col items-center gap-3">
              <ReadinessOrb done={totalDone} total={totalFields} ready={ready} />
              <p className="text-xs font-semibold" style={{ color: MUTED }}>
                {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
              </p>
            </div>
          </div>
        </section>

        {/* journey in a glass panel */}
        <section className="pp-rise pp-rise-1 mt-6" style={{ ...glass, padding: "22px 26px" }}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">Your placement journey</h2>
            <p className="text-sm" style={{ color: MUTED }}>
              {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
            </p>
          </div>
          <div className="mt-6">
            <JourneyGlass stages={stages} />
          </div>
        </section>

        {/* stat tiles with soft tinted glows */}
        <section className="pp-rise pp-rise-2 mt-6 grid gap-4 sm:grid-cols-3">
          {statTiles.map((t) => (
            <div key={t.label} className="glass-lift relative overflow-hidden" style={{ ...glass, borderRadius: 24, padding: "18px 22px" }}>
              <div aria-hidden style={{ position: "absolute", right: -30, top: -30, width: 120, height: 120, borderRadius: "50%", background: `radial-gradient(circle, ${t.glow} 0%, rgba(255,255,255,0) 70%)`, filter: "blur(10px)" }} />
              <p className="relative text-sm font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
                {t.label}
              </p>
              <p className="relative mt-1" style={{ fontSize: 36, fontWeight: 750, lineHeight: 1.05 }}>
                {t.value}
              </p>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0">
            {/* next moves: glass rows that lift on hover */}
            <section className="pp-rise pp-rise-3">
              <h2 className="text-lg font-bold">Your next moves</h2>
              <div className="mt-3 space-y-3">
                {pendingOffers.map((o) => (
                  <Link key={o.id} href="/student/offers" className="glass-lift flex items-center gap-4" style={{ ...glass, borderRadius: 22, padding: "16px 20px" }}>
                    <CompanyTile name={o.drive.company} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        Offer from {o.drive.company} — {o.drive.role_title}
                      </p>
                      <p className="text-sm" style={{ color: MUTED }}>
                        Respond by {o.expires_ist}. Take your time, read every line.
                      </p>
                    </div>
                    <Chip label="Offer" tone="#14703A" bg="rgba(214,245,227,0.8)" />
                  </Link>
                ))}

                {roundApps.map((a) => {
                  const round = a.next_round!;
                  const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                  return (
                    <div key={a.id} className="flex flex-wrap items-center gap-4" style={{ ...glass, borderRadius: 22, padding: "16px 20px" }}>
                      <CompanyTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          {round.name} — {a.drive.company}
                        </p>
                        <p className="text-sm" style={{ color: MUTED }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <Chip label="You're confirmed" tone="#14703A" bg="rgba(214,245,227,0.8)" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onConfirm(a.id, round.id)}
                          className="glass-lift shrink-0 rounded-full"
                          style={{
                            background: "linear-gradient(145deg, #2E8BFF, #0071E3)",
                            color: "#FFFFFF",
                            fontWeight: 650,
                            fontSize: 14,
                            padding: "10px 20px",
                            border: "none",
                            cursor: "pointer",
                            boxShadow: "0 12px 26px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.45)",
                          }}
                        >
                          I'll be there
                        </button>
                      )}
                    </div>
                  );
                })}

                {eligibleDrives.slice(0, 3).map((d) => {
                  const chip = urgencyChip(d);
                  return (
                    <Link key={d.id} href={`/student/drives/${d.id}`} className="glass-lift flex items-center gap-4" style={{ ...glass, borderRadius: 22, padding: "16px 20px" }}>
                      <CompanyTile name={d.company.name} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          {d.role_title} — {d.company.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                          <SkillDots matched={d.match.matched} total={d.match.total} />
                          <span className="text-sm" style={{ color: MUTED }}>
                            Apply by {d.deadline_ist}
                          </span>
                        </div>
                      </div>
                      <span style={{ fontFamily: mono }}>
                        <Chip label={chip.label} tone={chip.tone} bg={chip.bg} />
                      </span>
                    </Link>
                  );
                })}

                {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                  <div style={{ ...glass, borderRadius: 22, padding: "18px 20px" }}>
                    <p className="font-semibold">A quiet day. That's fine — seasons have quiet days.</p>
                    <p className="text-sm" style={{ color: MUTED }}>
                      New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link
                  href="/student/drives"
                  className="glass-lift inline-flex items-center gap-2 rounded-full"
                  style={{ ...glass, borderRadius: 999, padding: "10px 20px", fontWeight: 650, fontSize: 14, color: BLUE }}
                >
                  See all company drives →
                </Link>
              </div>
            </section>
          </div>

          {/* right rail */}
          <div className="min-w-0 space-y-6">
            <section className="pp-rise pp-rise-3" style={{ ...glass, padding: "20px 22px" }}>
              <h3 className="font-bold">Applications at a glance</h3>
              {applications.length === 0 ? (
                <p className="mt-2 text-sm" style={{ color: MUTED }}>
                  Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {applications.slice(0, 3).map((a) => (
                    <Link key={a.id} href={`/student/applications/${a.id}`} className="flex items-center gap-3">
                      <CompanyTile name={a.drive.company} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{a.drive.company}</p>
                        <p className="text-sm" style={{ color: MUTED }}>
                          {statusWords[a.status] ?? a.status}
                          {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Link href="/student/applications" className="text-sm font-bold" style={{ color: BLUE }}>
                  View all applications →
                </Link>
              </div>
            </section>

            <section className="pp-rise pp-rise-4 relative overflow-hidden" style={{ ...glass, padding: "20px 22px" }}>
              <div aria-hidden style={{ position: "absolute", right: -40, bottom: -50, width: 150, height: 150, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,199,120,0.4) 0%, rgba(255,255,255,0) 70%)", filter: "blur(12px)" }} />
              <h3 className="relative font-bold">Today's small win</h3>
              {prepare ? (
                <div className="relative">
                  <p className="mt-2 font-semibold">30 minutes of {prepare.skill} basics</p>
                  <p className="text-sm" style={{ color: MUTED }}>
                    {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                  </p>
                </div>
              ) : (
                <p className="relative mt-2 text-sm" style={{ color: MUTED }}>
                  Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
                </p>
              )}
              <div className="relative mt-4 flex flex-wrap gap-2">
                <Link
                  href="/student/prepare"
                  className="glass-lift inline-flex rounded-full"
                  style={{
                    background: "linear-gradient(145deg, #2E8BFF, #0071E3)",
                    color: "#FFFFFF",
                    fontWeight: 650,
                    fontSize: 14,
                    padding: "9px 18px",
                    boxShadow: "0 12px 26px rgba(0,113,227,0.32), inset 0 1px 0 rgba(255,255,255,0.45)",
                  }}
                >
                  Open prepare
                </Link>
                <Link
                  href="/student/mock-interview"
                  className="glass-lift inline-flex rounded-full"
                  style={{ ...glass, borderRadius: 999, padding: "9px 18px", fontWeight: 650, fontSize: 14, color: INK }}
                >
                  Mock interview
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
