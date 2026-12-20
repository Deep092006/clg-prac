// aurora style home: deep night canvas, northern lights drifting behind glass panels
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// night glass panel recipe shared by every card on this page
const glass = {
  background: "rgba(13,20,32,0.72)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
  border: "1px solid rgba(148,180,255,0.14)",
  borderRadius: 20,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 18px 44px rgba(0,0,0,0.38)",
} as const;

const ink = "#EDF4FF";
const muted = "#93A7C4";
const teal = "#5EEAD4";

// deadline urgency: hours left decides the chip glow
function urgency(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const totalHours = drive.time_left.includes("hour") ? hours : hours * 24;
  if (totalHours <= 48) return { label: drive.time_left, tone: "rose" as const };
  if (totalHours <= 24 * 7) return { label: drive.time_left, tone: "violet" as const };
  return { label: drive.time_left, tone: "teal" as const };
}

// mono countdown chip with a soft glow
function CountdownChip({ drive }: { drive: DriveSummary }) {
  const chip = urgency(drive);
  const colors = {
    rose: { color: "#FDA4AF", border: "rgba(253,164,175,0.4)", glow: "0 0 14px rgba(244,114,182,0.28)" },
    violet: { color: "#C4B5FD", border: "rgba(167,139,250,0.4)", glow: "0 0 14px rgba(139,92,246,0.25)" },
    teal: { color: "#5EEAD4", border: "rgba(94,234,212,0.35)", glow: "0 0 14px rgba(45,212,191,0.2)" },
  }[chip.tone];
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-xs"
      style={{
        fontFamily: "var(--font-mono)",
        color: colors.color,
        border: `1px solid ${colors.border}`,
        background: "rgba(13,20,32,0.6)",
        boxShadow: colors.glow,
      }}
    >
      {chip.label}
    </span>
  );
}

// readiness ring with a teal to violet gradient stroke and glow
function GlowRing({ done, total, ready }: { done: number; total: number; ready: boolean }) {
  const [shown, setShown] = useState(0);
  const pct = total === 0 ? 0 : done / total;

  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 200);
    return () => clearTimeout(t);
  }, [pct]);

  const r = 54;
  const circumference = 2 * Math.PI * r;

  return (
    <div className="relative" style={{ width: 140, height: 140 }}>
      <svg width="140" height="140" viewBox="0 0 140 140" aria-hidden>
        <defs>
          <linearGradient id="aurora-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(148,180,255,0.14)" strokeWidth="9" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="url(#aurora-ring)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown)}
          transform="rotate(-90 70 70)"
          style={{
            transition: "stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)",
            filter: "drop-shadow(0 0 10px rgba(45,212,191,0.55))",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, color: ink }}>
          {done}/{total}
        </span>
        <span
          className="mt-1 text-xs font-semibold uppercase tracking-wide"
          style={{ color: ready ? teal : "#C4B5FD" }}
        >
          {ready ? "Ready" : "Almost"}
        </span>
      </div>
    </div>
  );
}

export function HomeAurora(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  // gradient goes on the last headline word only
  const words = headline.trim().split(" ");
  const headStart = words.slice(0, -1).join(" ");
  const headLast = words[words.length - 1];

  // journey fill: done stages plus half of the current one
  const doneCount = stages.filter((s) => s.state === "done").length;
  const hasCurrent = stages.some((s) => s.state === "current");
  const fillPct = stages.length === 0 ? 0 : ((doneCount + (hasCurrent ? 0.5 : 0)) / stages.length) * 100;

  return (
    <div className="relative" style={{ fontFamily: "var(--font-outfit)", color: ink }}>
      <style>{`
        @keyframes auroraDrift {
          from { transform: translate3d(0,0,0) scale(1); }
          to { transform: translate3d(36px,-24px,0) scale(1.12); }
        }
        .aurora-blob { animation: auroraDrift 24s ease-in-out infinite alternate; }
        .aurora-row { transition: border-color .25s ease, box-shadow .25s ease, transform .25s ease; }
        .aurora-row:hover { border-color: rgba(94,234,212,0.45); box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 0 26px rgba(45,212,191,0.16); transform: translateY(-2px); }
        @media (prefers-reduced-motion: reduce) {
          .aurora-blob { animation: none; }
          .aurora-row { transition: none; }
          .aurora-row:hover { transform: none; }
        }
      `}</style>

      {/* northern lights drifting behind everything */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 24 }}>
        <div className="aurora-blob absolute" style={{ width: 520, height: 520, left: "-8%", top: -160, borderRadius: "50%", background: "radial-gradient(circle, rgba(45,212,191,0.34), transparent 65%)", filter: "blur(80px)" }} />
        <div className="aurora-blob absolute" style={{ width: 560, height: 560, right: "-10%", top: -80, borderRadius: "50%", background: "radial-gradient(circle, rgba(129,140,248,0.32), transparent 65%)", filter: "blur(80px)", animationDelay: "-8s" }} />
        <div className="aurora-blob absolute" style={{ width: 460, height: 460, left: "32%", top: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(232,121,249,0.2), transparent 65%)", filter: "blur(80px)", animationDelay: "-16s" }} />
        <div className="aurora-blob absolute" style={{ width: 480, height: 480, right: "6%", bottom: -200, borderRadius: "50%", background: "radial-gradient(circle, rgba(56,189,248,0.24), transparent 65%)", filter: "blur(80px)", animationDelay: "-4s" }} />
        <div
          className="absolute inset-0"
          style={{
            opacity: 0.05,
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>

      <div className="relative">
        {/* hero: night glass panel, glowing readiness ring */}
        <section className="pp-rise p-6 sm:p-8" style={glass}>
          <div className="flex flex-wrap items-center gap-8">
            <div className="min-w-[260px] flex-1">
              <p className="text-sm font-semibold uppercase tracking-widest" style={{ color: teal }}>
                {greeting}, {firstName}
              </p>
              <h1 className="mt-2 leading-tight" style={{ fontSize: 40, fontWeight: 650, color: ink }}>
                {headStart}{" "}
                <span
                  style={{
                    background: "linear-gradient(92deg, #2DD4BF, #818CF8)",
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    color: "transparent",
                  }}
                >
                  {headLast}
                </span>
              </h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed" style={{ color: muted }}>
                {seniorLine}
              </p>
              {heroCta && (
                <div className="mt-5">
                  <Link
                    href={heroCta.href}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                    style={{ background: teal, color: "#04211C", boxShadow: "0 0 22px rgba(94,234,212,0.35)" }}
                  >
                    {heroCta.label} →
                  </Link>
                </div>
              )}
            </div>
            <div className="flex flex-col items-center gap-2">
              <GlowRing done={totalDone} total={totalFields} ready={ready} />
              <p className="text-xs" style={{ color: muted }}>
                {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
              </p>
            </div>
          </div>
        </section>

        {/* stats as dark glass tiles with glow dots */}
        <section className="pp-rise pp-rise-1 mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Applied", value: stats.applied, dot: "#38BDF8" },
            { label: "In rounds", value: stats.inRounds, dot: "#818CF8" },
            { label: "Offers", value: stats.offers, dot: "#2DD4BF" },
          ].map((s) => (
            <div key={s.label} className="p-5" style={glass}>
              <div className="flex items-center gap-2">
                <span aria-hidden className="inline-block rounded-full" style={{ width: 8, height: 8, background: s.dot, boxShadow: `0 0 10px ${s.dot}` }} />
                <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: muted }}>
                  {s.label}
                </span>
              </div>
              <p className="mt-2" style={{ fontSize: 34, fontWeight: 700, lineHeight: 1, color: ink }}>
                {s.value}
              </p>
            </div>
          ))}
        </section>

        {/* journey: gradient track with glowing nodes */}
        <section className="pp-rise pp-rise-2 mt-6 p-5 sm:p-6" style={glass}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 style={{ fontSize: 20, fontWeight: 650, color: ink }}>Your placement journey</h2>
            <p className="text-sm" style={{ color: muted }}>
              {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
            </p>
          </div>
          <div className="relative mt-7">
            <div aria-hidden className="absolute left-0 right-0 rounded-full" style={{ top: 15, height: 4, background: "rgba(148,180,255,0.16)" }} />
            <div
              aria-hidden
              className="absolute left-0 rounded-full"
              style={{
                top: 15,
                height: 4,
                width: `${fillPct}%`,
                background: "linear-gradient(90deg, #2DD4BF, #818CF8)",
                boxShadow: "0 0 12px rgba(45,212,191,0.5)",
              }}
            />
            <div className="relative flex items-start">
              {stages.map((stage, i) => (
                <div key={stage.label} className="flex flex-1 flex-col items-center text-center">
                  <span
                    className="flex items-center justify-center rounded-full text-sm font-bold"
                    style={{
                      width: 34,
                      height: 34,
                      background:
                        stage.state === "done"
                          ? "linear-gradient(135deg, #2DD4BF, #818CF8)"
                          : stage.state === "current"
                            ? "#0D1420"
                            : "rgba(19,29,46,0.9)",
                      border: stage.state === "current" ? "2px solid #5EEAD4" : "1px solid rgba(148,180,255,0.25)",
                      color: stage.state === "done" ? "#04211C" : stage.state === "current" ? teal : muted,
                      boxShadow:
                        stage.state === "done"
                          ? "0 0 14px rgba(45,212,191,0.5)"
                          : stage.state === "current"
                            ? "0 0 16px rgba(94,234,212,0.55)"
                            : undefined,
                    }}
                  >
                    {stage.state === "done" ? "✓" : i + 1}
                  </span>
                  <span className="mt-2 text-sm font-semibold" style={{ color: ink }}>
                    {stage.label}
                  </span>
                  <span className="text-xs" style={{ color: muted }}>
                    {stage.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0">
            {/* next moves */}
            <section className="pp-rise pp-rise-3">
              <h2 style={{ fontSize: 20, fontWeight: 650, color: ink }}>Your next moves</h2>
              <div className="mt-3 space-y-3">
                {pendingOffers.map((o) => (
                  <Link key={o.id} href="/student/offers" className="block">
                    <div className="aurora-row flex items-center gap-4 p-4" style={glass}>
                      <CompanyTile name={o.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold" style={{ color: ink }}>
                          Offer from {o.drive.company} — {o.drive.role_title}
                        </p>
                        <p className="text-sm" style={{ color: muted }}>
                          Respond by {o.expires_ist}. Take your time, read every line.
                        </p>
                      </div>
                      <span
                        className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                        style={{ color: teal, border: "1px solid rgba(94,234,212,0.45)", background: "rgba(18,59,54,0.55)", boxShadow: "0 0 14px rgba(45,212,191,0.3)" }}
                      >
                        Offer
                      </span>
                    </div>
                  </Link>
                ))}

                {roundApps.map((a) => {
                  const round = a.next_round!;
                  const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                  return (
                    <div key={a.id} className="aurora-row flex flex-wrap items-center gap-4 p-4" style={glass}>
                      <CompanyTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold" style={{ color: ink }}>
                          {round.name} — {a.drive.company}
                        </p>
                        <p className="text-sm" style={{ color: muted }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <span
                          className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                          style={{ color: teal, border: "1px solid rgba(94,234,212,0.45)", background: "rgba(18,59,54,0.55)", boxShadow: "0 0 14px rgba(45,212,191,0.3)" }}
                        >
                          You're confirmed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onConfirm(a.id, round.id)}
                          className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold"
                          style={{ background: teal, color: "#04211C", boxShadow: "0 0 18px rgba(94,234,212,0.35)", minHeight: 40 }}
                        >
                          I'll be there
                        </button>
                      )}
                    </div>
                  );
                })}

                {eligibleDrives.slice(0, 3).map((d) => (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
                    <div className="aurora-row flex items-center gap-4 p-4" style={glass}>
                      <CompanyTile name={d.company.name} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold" style={{ color: ink }}>
                          {d.role_title} — {d.company.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                          <SkillDots matched={d.match.matched} total={d.match.total} />
                          <span className="text-sm" style={{ color: muted }}>
                            Apply by {d.deadline_ist}
                          </span>
                        </div>
                      </div>
                      <CountdownChip drive={d} />
                    </div>
                  </Link>
                ))}

                {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                  <div className="p-4" style={glass}>
                    <p className="font-semibold" style={{ color: ink }}>
                      A quiet day. That's fine — seasons have quiet days.
                    </p>
                    <p className="text-sm" style={{ color: muted }}>
                      New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link
                  href="/student/drives"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                  style={{ color: ink, border: "1px solid rgba(148,180,255,0.3)", background: "rgba(13,20,32,0.6)" }}
                >
                  See all company drives →
                </Link>
              </div>
            </section>
          </div>

          {/* right rail */}
          <div className="min-w-0 space-y-6">
            <section className="pp-rise pp-rise-4 p-5" style={glass}>
              <h3 style={{ fontSize: 17, fontWeight: 650, color: ink }}>Applications at a glance</h3>
              {applications.length === 0 ? (
                <p className="mt-2 text-sm" style={{ color: muted }}>
                  Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {applications.slice(0, 3).map((a) => (
                    <Link key={a.id} href={`/student/applications/${a.id}`} className="block">
                      <div className="flex items-center gap-3">
                        <CompanyTile name={a.drive.company} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold" style={{ color: ink }}>
                            {a.drive.company}
                          </p>
                          <p className="text-sm" style={{ color: muted }}>
                            {statusWords[a.status] ?? a.status}
                            {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Link href="/student/applications" className="text-sm font-semibold" style={{ color: teal }}>
                  View all applications →
                </Link>
              </div>
            </section>

            <section className="pp-rise pp-rise-4 p-5" style={glass}>
              <h3 style={{ fontSize: 17, fontWeight: 650, color: ink }}>Today's small win</h3>
              {prepare ? (
                <>
                  <p className="mt-2 font-semibold" style={{ color: ink }}>
                    30 minutes of {prepare.skill} basics
                  </p>
                  <p className="text-sm" style={{ color: muted }}>
                    {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm" style={{ color: muted }}>
                  Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/student/prepare"
                  className="rounded-full px-4 py-2 text-sm font-semibold"
                  style={{ background: teal, color: "#04211C", boxShadow: "0 0 18px rgba(94,234,212,0.35)" }}
                >
                  Open prepare
                </Link>
                <Link
                  href="/student/mock-interview"
                  className="rounded-full px-4 py-2 text-sm font-semibold"
                  style={{ color: ink, border: "1px solid rgba(148,180,255,0.3)", background: "rgba(13,20,32,0.6)" }}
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
