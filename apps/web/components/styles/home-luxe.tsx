// luxe style home: warm charcoal + gold, cinematic dark, proof in motion
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const GOLD = "var(--color-accent)";
const CREAM = "var(--color-text-primary)";
const SECONDARY = "var(--color-text-secondary)";
const BORDER = "var(--color-border)";
const SURFACE = "var(--color-background-surface)";
const CARD = "var(--color-background-card)";
const WARM_RED = "#E07856";

const GROTESK = "var(--font-grotesk)";
const SERIF = "var(--font-newsreader)";
const MONO = "var(--font-mono)";

// subtle film grain, tactile not noisy
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

// warm tile tones only — no cold blue-black anywhere
const tileTones = ["#3A2E22", "#4A2E26", "#2E3324", "#3E2A33", "#4A3A1E", "#33241F"];

function LuxeTile({ name, size = 48 }: { name: string; size?: number }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  const parts = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  const letters =
    parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.26,
        background: tileTones[hash % tileTones.length],
        border: `1px solid ${BORDER}`,
        color: GOLD,
        fontFamily: GROTESK,
        fontWeight: 600,
        fontSize: size * 0.34,
        letterSpacing: "0.04em",
      }}
    >
      {letters}
    </span>
  );
}

// "3 days left" -> rough hours
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

function timeLeftColor(drive: DriveSummary) {
  const hours = hoursLeft(drive.time_left);
  if (hours !== null && hours < 48) return WARM_RED;
  if (hours !== null && hours <= 24 * 7) return GOLD;
  return SECONDARY;
}

function SkillMark({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{
            width: 7,
            height: 7,
            background: i < matched ? GOLD : "transparent",
            border: `1px solid ${i < matched ? GOLD : "var(--color-border-emphasized)"}`,
          }}
        />
      ))}
      <span className="ml-1.5 text-xs" style={{ color: SECONDARY, fontFamily: MONO }}>
        {matched}/{total} skills
      </span>
    </span>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p
      className="text-[11px] font-semibold uppercase"
      style={{ color: GOLD, letterSpacing: "0.22em" }}
    >
      {children}
    </p>
  );
}

// readiness numeral counts up on load — the number is the proof
function ReadinessNumeral({ done, total, ready, nextLabel }: {
  done: number;
  total: number;
  ready: boolean;
  nextLabel: string | null;
}) {
  const [shown, setShown] = useState(0);
  const [lineOn, setLineOn] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(done * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const lineTimer = setTimeout(() => setLineOn(true), 120);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(lineTimer);
    };
  }, [done]);

  const pct = total === 0 ? 0 : (done / total) * 100;

  return (
    <div className="flex flex-col items-start gap-3 sm:items-end">
      <p
        className="text-[11px] font-semibold uppercase"
        style={{ color: SECONDARY, letterSpacing: "0.22em" }}
      >
        Profile readiness
      </p>
      <p
        className="leading-none"
        style={{
          fontFamily: GROTESK,
          fontSize: 64,
          fontWeight: 600,
          letterSpacing: "-0.03em",
          color: ready ? GOLD : CREAM,
        }}
      >
        {shown}
        <span style={{ color: SECONDARY, fontSize: 30 }}>/{total}</span>
      </p>
      <div
        className="h-px w-44"
        style={{ background: BORDER }}
        role="progressbar"
        aria-valuenow={done}
        aria-valuemax={total}
      >
        <div
          className="h-px"
          style={{
            background: GOLD,
            width: lineOn ? `${pct}%` : "0%",
            transition: "width 1s cubic-bezier(.22,1,.36,1)",
          }}
        />
      </div>
      <p className="text-sm" style={{ color: SECONDARY }}>
        {ready ? "Ready to apply" : `Next: add ${nextLabel ?? "your details"}`}
      </p>
    </div>
  );
}

// journey with gold fill that draws itself in on load
function LuxeJourney({ stages }: { stages: HomeViewProps["stages"] }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="flex items-start">
      {stages.map((stage, i) => (
        <div key={stage.label} className="relative flex-1">
          {i < stages.length - 1 && (
            <span
              aria-hidden
              className="absolute left-1/2 top-[13px] h-px w-full"
              style={{ background: BORDER }}
            >
              <span
                className="block h-px"
                style={{
                  background: GOLD,
                  width: on && stage.state === "done" ? "100%" : "0%",
                  transition: `width 0.9s cubic-bezier(.22,1,.36,1) ${0.25 + i * 0.3}s`,
                }}
              />
            </span>
          )}
          <div className="relative flex flex-col items-center text-center">
            <span
              className="flex items-center justify-center rounded-full"
              style={{
                width: 27,
                height: 27,
                background:
                  stage.state === "done"
                    ? GOLD
                    : stage.state === "current"
                      ? SURFACE
                      : "transparent",
                border:
                  stage.state === "current"
                    ? `1px solid ${GOLD}`
                    : stage.state === "todo"
                      ? `1px solid var(--color-border-emphasized)`
                      : `1px solid ${GOLD}`,
                color: "#1C1917",
                fontSize: 13,
                fontWeight: 700,
                transition: "background-color 0.4s ease",
              }}
            >
              {stage.state === "done" ? (
                "✓"
              ) : stage.state === "current" ? (
                <span
                  aria-hidden
                  className="rounded-full"
                  style={{ width: 7, height: 7, background: GOLD }}
                />
              ) : (
                <span style={{ color: SECONDARY, fontFamily: MONO, fontSize: 11 }}>{i + 1}</span>
              )}
            </span>
            <span
              className="mt-3 text-[11px] font-semibold uppercase"
              style={{
                letterSpacing: "0.16em",
                color: stage.state === "todo" ? SECONDARY : CREAM,
              }}
            >
              {stage.label}
            </span>
            <span className="mt-1 text-xs" style={{ color: SECONDARY, fontFamily: MONO }}>
              {stage.detail}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomeLuxe(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const quiet =
    pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0;

  return (
    <div>
      <style>{`
        .luxe-row { transition: border-color .25s ease, background-color .25s ease; }
        .luxe-row:hover { border-color: var(--color-border-emphasized); background-color: #26211D; }
      `}</style>

      {/* cinematic hero */}
      <section
        className="pp-rise relative overflow-hidden"
        style={{
          background: SURFACE,
          border: `1px solid ${BORDER}`,
          borderTop: "1px solid rgba(212,165,116,0.4)",
          borderRadius: 20,
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: GRAIN, opacity: 0.04 }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-10 p-8 sm:p-12">
          <div className="min-w-[280px] flex-1">
            <SectionLabel>Placement season</SectionLabel>
            <p className="mt-5 text-sm" style={{ color: SECONDARY }}>
              {greeting}, {firstName}
            </p>
            <h1
              className="mt-2 max-w-xl leading-[1.08]"
              style={{
                fontFamily: GROTESK,
                fontSize: 40,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: CREAM,
              }}
            >
              {headline}
            </h1>
            <p
              className="mt-4 max-w-lg italic leading-relaxed"
              style={{ fontFamily: SERIF, fontSize: 19, color: SECONDARY }}
            >
              {seniorLine}
            </p>
            {heroCta && (
              <div className="mt-7">
                <Link
                  href={heroCta.href}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 8, whiteSpace: "nowrap",
                    background: GOLD, color: "#1C1917", fontWeight: 600, fontSize: 14,
                    padding: "11px 22px", borderRadius: 999,
                  }}
                >
                  {heroCta.label} →
                </Link>
              </div>
            )}
          </div>
          <ReadinessNumeral
            done={totalDone}
            total={totalFields}
            ready={ready}
            nextLabel={nextNeededLabel}
          />
        </div>
      </section>

      {/* stats: quiet figures, gold only where it earns it */}
      <section className="pp-rise pp-rise-1 mt-10">
        <div
          className="grid grid-cols-3"
          style={{ borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}` }}
        >
          {[
            { value: stats.applied, label: "Applied", gold: false },
            { value: stats.inRounds, label: "In rounds", gold: false },
            { value: stats.offers, label: stats.offers === 1 ? "Offer" : "Offers", gold: stats.offers > 0 },
          ].map((s, i) => (
            <div
              key={s.label}
              className="px-6 py-6"
              style={i > 0 ? { borderLeft: `1px solid ${BORDER}` } : undefined}
            >
              <p
                className="leading-none"
                style={{
                  fontFamily: GROTESK,
                  fontSize: 34,
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: s.gold ? GOLD : CREAM,
                }}
              >
                {s.value}
              </p>
              <p
                className="mt-2 text-[11px] font-semibold uppercase"
                style={{ color: SECONDARY, letterSpacing: "0.18em" }}
              >
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* journey */}
      <section className="pp-rise pp-rise-2 mt-12">
        <SectionLabel>Your placement journey</SectionLabel>
        <div className="mt-8">
          <LuxeJourney stages={stages} />
        </div>
      </section>

      <div className="mt-14 grid gap-12 lg:grid-cols-[2fr_1fr]">
        {/* next moves */}
        <section className="pp-rise pp-rise-3 min-w-0">
          <SectionLabel>Your next moves</SectionLabel>
          <div className="mt-5 space-y-3">
            {pendingOffers.map((o) => (
              <Link key={o.id} href="/student/offers" className="block">
                <div
                  className="luxe-row flex items-center gap-5 p-5"
                  style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16 }}
                >
                  <LuxeTile name={o.drive.company} />
                  <div className="min-w-0 flex-1">
                    <p style={{ fontFamily: GROTESK, fontSize: 18, fontWeight: 600, color: CREAM }}>
                      Offer from {o.drive.company} — {o.drive.role_title}
                    </p>
                    <p className="mt-1 text-sm" style={{ color: SECONDARY }}>
                      Take your time, read every line.
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className="text-[11px] font-semibold uppercase"
                      style={{ color: GOLD, letterSpacing: "0.18em" }}
                    >
                      Offer
                    </p>
                    <p className="mt-1 text-sm" style={{ color: SECONDARY, fontFamily: MONO }}>
                      by {o.expires_ist}
                    </p>
                  </div>
                </div>
              </Link>
            ))}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
              return (
                <div
                  key={a.id}
                  className="luxe-row flex flex-wrap items-center gap-5 p-5"
                  style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16 }}
                >
                  <LuxeTile name={a.drive.company} />
                  <div className="min-w-0 flex-1">
                    <p style={{ fontFamily: GROTESK, fontSize: 18, fontWeight: 600, color: CREAM }}>
                      {round.name} — {a.drive.company}
                    </p>
                    <p className="mt-1 text-sm" style={{ color: SECONDARY }}>
                      {a.drive.role_title}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm" style={{ color: CREAM, fontFamily: MONO }}>
                      {round.scheduled_at_ist ?? "Date coming soon"}
                    </p>
                    {confirmed ? (
                      <p
                        className="mt-1.5 text-[11px] font-semibold uppercase"
                        style={{ color: GOLD, letterSpacing: "0.18em" }}
                      >
                        Confirmed
                      </p>
                    ) : (
                      <div className="mt-2">
                        <Button
                          label="I'll be there"
                          size="sm"
                          variant="primary"
                          onClick={() => onConfirm(a.id, round.id)}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {eligibleDrives.slice(0, 3).map((d) => (
              <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
                <div
                  className="luxe-row flex items-center gap-5 p-5"
                  style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16 }}
                >
                  <LuxeTile name={d.company.name} />
                  <div className="min-w-0 flex-1">
                    <p style={{ fontFamily: GROTESK, fontSize: 18, fontWeight: 600, color: CREAM }}>
                      {d.role_title} — {d.company.name}
                    </p>
                    <div className="mt-2">
                      <SkillMark matched={d.match.matched} total={d.match.total} />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className="text-[11px] font-semibold uppercase"
                      style={{ color: GOLD, letterSpacing: "0.18em" }}
                    >
                      Eligible
                    </p>
                    <p className="mt-1.5 text-base" style={{ color: timeLeftColor(d), fontFamily: MONO }}>
                      {d.time_left}
                    </p>
                    <p className="mt-0.5 text-xs" style={{ color: SECONDARY, fontFamily: MONO }}>
                      by {d.deadline_ist}
                    </p>
                  </div>
                </div>
              </Link>
            ))}

            {quiet && (
              <div
                className="p-6"
                style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 16 }}
              >
                <p
                  className="italic"
                  style={{ fontFamily: SERIF, fontSize: 19, color: CREAM }}
                >
                  A quiet day. That's fine — seasons have quiet days.
                </p>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: SECONDARY }}>
                  New drives land here the moment your placement cell publishes them. Meanwhile,
                  one small prep session keeps you sharp.
                </p>
              </div>
            )}
          </div>
          <div className="mt-6">
            <Button label="See all company drives" variant="secondary" href="/student/drives" as={Link} />
          </div>
        </section>

        {/* right rail */}
        <div className="min-w-0 space-y-12">
          <section className="pp-rise pp-rise-3">
            <SectionLabel>Applications at a glance</SectionLabel>
            {applications.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed" style={{ color: SECONDARY }}>
                Nothing applied yet. Your first application is the hardest click — after that, it
                gets easier.
              </p>
            ) : (
              <div className="mt-4 space-y-1">
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="block">
                    <div
                      className="luxe-row flex items-center gap-4 px-4 py-3"
                      style={{ border: `1px solid ${BORDER}`, borderRadius: 14 }}
                    >
                      <LuxeTile name={a.drive.company} size={36} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: GROTESK, fontWeight: 600, color: CREAM }}>
                          {a.drive.company}
                        </p>
                        <p className="text-xs" style={{ color: SECONDARY }}>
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
              <Button label="View all applications" variant="ghost" size="sm" href="/student/applications" as={Link} />
            </div>
          </section>

          <section className="pp-rise pp-rise-4">
            <SectionLabel>Today's small win</SectionLabel>
            <div
              className="mt-4 p-6"
              style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 16 }}
            >
              {prepare ? (
                <>
                  <p
                    className="italic leading-snug"
                    style={{ fontFamily: SERIF, fontSize: 20, color: CREAM }}
                  >
                    Thirty quiet minutes of {prepare.skill} basics.
                  </p>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: SECONDARY }}>
                    {prepare.company} lists it, your profile doesn't yet. One focused session
                    closes that gap.
                  </p>
                </>
              ) : (
                <p
                  className="italic leading-snug"
                  style={{ fontFamily: SERIF, fontSize: 20, color: CREAM }}
                >
                  Your skills cover the drives you're eligible for — keep them sharp.
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <Button label="Open prepare" variant="primary" size="sm" href="/student/prepare" as={Link} />
                <Button label="Mock interview" variant="ghost" size="sm" href="/student/mock-interview" as={Link} />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
