// banker style home: night hero verdict, then a pale quiet day world
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HomeViewProps } from "./types";

// mercury palette: night ink-violet, pale day world, one indigo action
const NIGHT = "#171721";
const NIGHT_TEXT = "#EDEDF3";
const NIGHT_SECONDARY = "#A3A1B8";
const NIGHT_HAIRLINE = "rgba(237,237,243,0.12)";
const INK = "#1C1B2E";
const SECONDARY = "#6A6880";
const HAIRLINE = "#E3E2EC";
const LAVENDER = "#EDECF4";
const INDIGO = "#5266EB";
const INDIGO_TEXT = "#4256D8";
const WASH = "rgba(82,102,235,0.09)";
const SOFT_RED = "#C4453C";
const MONO = "var(--font-mono)";

// small quiet tile: lavender wash, ink initials, nothing loud
function QuietTile({ name, size = 44 }: { name: string; size?: number }) {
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
        borderRadius: 10,
        background: WASH,
        color: INK,
        fontWeight: 500,
        fontSize: size * 0.34,
        letterSpacing: "0.02em",
      }}
    >
      {letters}
    </span>
  );
}

// skill match as quiet indigo dots
function QuietDots({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{ width: 6, height: 6, background: i < matched ? INDIGO : "#D9D7E8" }}
        />
      ))}
      <span className="ml-1" style={{ fontSize: 12, color: SECONDARY, fontWeight: 420 }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

// "3 days left" -> rough hours, for the quiet urgency color
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

// gentle count-up for the readiness numeral, calm not bouncy
function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

// uppercase eyebrow label, the mercury way
function Eyebrow({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <p style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.14em", textTransform: "uppercase", color }}>
      {children}
    </p>
  );
}

export function HomeBanker(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const shownDone = useCountUp(totalDone);
  const pct = totalFields === 0 ? 0 : shownDone / totalFields;
  const nothingNext =
    pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0;

  const statCards = [
    { label: "Applied", value: stats.applied, note: "First click is the hardest", indigo: false },
    { label: "In rounds", value: stats.inRounds, note: "Rounds open after shortlists", indigo: false },
    { label: "Offers", value: stats.offers, note: "Waiting for your answer", indigo: stats.offers > 0 },
  ];

  return (
    <div>
      <style>{`
        .bk-fade { animation: bkFade 0.6s ease both; }
        .bk-d1 { animation-delay: 0.08s; }
        .bk-d2 { animation-delay: 0.16s; }
        .bk-d3 { animation-delay: 0.24s; }
        .bk-d4 { animation-delay: 0.32s; }
        @keyframes bkFade { from { opacity: 0; } to { opacity: 1; } }
        .bk-row { transition: background 0.25s ease; }
        .bk-row:hover { background: #FAFAFD; }
        .bk-pill { transition: background 0.25s ease; }
        .bk-pill:hover { background: ${INDIGO_TEXT}; }
        .bk-wash { transition: background 0.25s ease; }
        .bk-wash:hover { background: rgba(82,102,235,0.16); }
        .bk-focus:focus-visible { outline: 2px solid ${INDIGO}; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) {
          .bk-fade { animation: none; }
          .bk-row, .bk-pill, .bk-wash { transition: none; }
        }
      `}</style>

      {/* night hero: the verdict first, in the largest type */}
      <section
        className="bk-fade"
        style={{ background: NIGHT, borderRadius: 20, padding: "36px 32px" }}
      >
        <div className="flex flex-wrap gap-10">
          <div className="min-w-[260px] flex-1">
            <Eyebrow color={NIGHT_SECONDARY}>
              {greeting}, {firstName}
            </Eyebrow>
            <h1
              className="mt-4"
              style={{
                fontSize: 38,
                lineHeight: 1.15,
                fontWeight: 480,
                letterSpacing: "-0.01em",
                color: NIGHT_TEXT,
                maxWidth: 560,
              }}
            >
              {headline}
            </h1>
            <p
              className="mt-4"
              style={{ fontSize: 15, lineHeight: 1.65, fontWeight: 420, color: NIGHT_SECONDARY, maxWidth: 520 }}
            >
              {seniorLine}
            </p>
            {heroCta && (
              <div className="mt-7">
                <Link
                  href={heroCta.href}
                  className="bk-pill bk-focus inline-flex items-center"
                  style={{
                    background: INDIGO,
                    color: "#FFFFFF",
                    borderRadius: 999,
                    padding: "11px 24px",
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  {heroCta.label}
                </Link>
              </div>
            )}
          </div>

          {/* readiness verdict, glowing softly */}
          <div
            className="min-w-[220px]"
            style={{ borderLeft: `1px solid ${NIGHT_HAIRLINE}`, paddingLeft: 32 }}
          >
            <Eyebrow color={NIGHT_SECONDARY}>Profile readiness</Eyebrow>
            <p
              className="mt-3"
              style={{
                fontSize: 64,
                lineHeight: 1,
                fontWeight: 480,
                color: NIGHT_TEXT,
                fontVariantNumeric: "tabular-nums",
                textShadow: "0 0 22px rgba(124,140,255,0.35)",
              }}
            >
              {shownDone}
              <span style={{ color: NIGHT_SECONDARY }}>/{totalFields}</span>
            </p>
            <div
              className="mt-5"
              style={{ height: 2, background: "rgba(237,237,243,0.14)", borderRadius: 2, maxWidth: 220 }}
            >
              <div
                style={{
                  height: 2,
                  width: `${pct * 100}%`,
                  background: "#7C8CFF",
                  borderRadius: 2,
                  boxShadow: "0 0 10px rgba(124,140,255,0.5)",
                }}
              />
            </div>
            <p className="mt-4" style={{ fontSize: 13, fontWeight: 420, color: NIGHT_SECONDARY }}>
              {ready ? "Ready to apply. Every bar cleared." : `Next: add ${nextNeededLabel ?? "your details"}`}
            </p>
          </div>
        </div>
      </section>

      {/* stats: pale lavender cards, light numerals */}
      <section className="bk-fade bk-d1 mt-6 grid gap-4 sm:grid-cols-3">
        {statCards.map((s) => (
          <div key={s.label} style={{ background: LAVENDER, borderRadius: 16, padding: "24px 26px" }}>
            <Eyebrow color={SECONDARY}>{s.label}</Eyebrow>
            <p
              className="mt-2"
              style={{
                fontSize: 40,
                lineHeight: 1.1,
                fontWeight: 480,
                color: s.indigo ? INDIGO_TEXT : INK,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {s.value}
            </p>
            <p className="mt-1" style={{ fontSize: 13, fontWeight: 420, color: SECONDARY }}>
              {s.note}
            </p>
          </div>
        ))}
      </section>

      {/* journey: quiet hairline track */}
      <section
        className="bk-fade bk-d2 mt-6"
        style={{ background: "#FFFFFF", border: `1px solid ${HAIRLINE}`, borderRadius: 16, padding: "26px 28px" }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontSize: 17, fontWeight: 480, color: INK }}>Your placement journey</h2>
          <p style={{ fontSize: 13, fontWeight: 420, color: SECONDARY, fontVariantNumeric: "tabular-nums" }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="mt-7 flex items-start">
          {stages.map((stage, i) => (
            <div key={stage.label} className="relative flex-1">
              {i < stages.length - 1 && (
                <span
                  aria-hidden
                  className="absolute"
                  style={{
                    left: "50%",
                    top: 5,
                    width: "100%",
                    height: 1,
                    background: stage.state === "done" ? INDIGO : HAIRLINE,
                  }}
                />
              )}
              <div className="relative flex flex-col items-center text-center">
                <span
                  aria-hidden
                  className="rounded-full"
                  style={{
                    width: 11,
                    height: 11,
                    background: stage.state === "done" ? INDIGO : "#FFFFFF",
                    border:
                      stage.state === "current"
                        ? `2px solid ${INDIGO}`
                        : stage.state === "done"
                          ? `2px solid ${INDIGO}`
                          : `2px solid #C9C7DC`,
                    boxShadow: stage.state === "current" ? `0 0 0 5px ${WASH}` : undefined,
                  }}
                />
                <span className="mt-3" style={{ fontSize: 14, fontWeight: 480, color: INK }}>
                  {stage.label}
                </span>
                <span style={{ fontSize: 12, fontWeight: 420, color: SECONDARY }}>{stage.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          {/* next moves: the money in motion */}
          <section className="bk-fade bk-d3">
            <h2 style={{ fontSize: 17, fontWeight: 480, color: INK }}>Your next moves</h2>
            <div
              className="mt-3"
              style={{ background: "#FFFFFF", border: `1px solid ${HAIRLINE}`, borderRadius: 16, overflow: "hidden" }}
            >
              {pendingOffers.map((o, i) => (
                <Link
                  key={o.id}
                  href="/student/offers"
                  className="bk-row bk-focus block"
                  style={{ borderTop: i > 0 ? `1px solid ${HAIRLINE}` : undefined }}
                >
                  <div className="flex items-center gap-4" style={{ padding: "20px 24px" }}>
                    <QuietTile name={o.drive.company} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontSize: 15, fontWeight: 480, color: INK }}>
                        Offer from {o.drive.company} — {o.drive.role_title}
                      </p>
                      <p className="mt-1" style={{ fontSize: 13, fontWeight: 420, color: SECONDARY }}>
                        Respond by {o.expires_ist}. Take your time, read every line.
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p style={{ fontSize: 14, fontWeight: 480, color: INK, fontVariantNumeric: "tabular-nums" }}>
                        ₹{o.package_lpa} LPA
                      </p>
                      <p className="mt-1" style={{ fontSize: 12, fontWeight: 500, color: INDIGO_TEXT }}>
                        Offer
                      </p>
                    </div>
                  </div>
                </Link>
              ))}

              {roundApps.map((a, i) => {
                const round = a.next_round!;
                const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                const first = pendingOffers.length === 0 && i === 0;
                return (
                  <div
                    key={a.id}
                    style={{ borderTop: first ? undefined : `1px solid ${HAIRLINE}`, padding: "20px 24px" }}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <QuietTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontSize: 15, fontWeight: 480, color: INK }}>
                          {round.name} — {a.drive.company}
                        </p>
                        <p className="mt-1" style={{ fontSize: 13, fontWeight: 420, color: SECONDARY }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <span style={{ fontSize: 13, fontWeight: 500, color: INDIGO_TEXT }}>
                          ✓ You&apos;re confirmed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onConfirm(a.id, round.id)}
                          className="bk-pill bk-focus shrink-0"
                          style={{
                            background: INDIGO,
                            color: "#FFFFFF",
                            border: "none",
                            borderRadius: 999,
                            padding: "9px 20px",
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: "pointer",
                          }}
                        >
                          I&apos;ll be there
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {eligibleDrives.slice(0, 3).map((d, i) => {
                const hours = hoursLeft(d.time_left);
                const urgent = hours !== null && hours < 48;
                const first = pendingOffers.length === 0 && roundApps.length === 0 && i === 0;
                return (
                  <Link
                    key={d.id}
                    href={`/student/drives/${d.id}`}
                    className="bk-row bk-focus block"
                    style={{ borderTop: first ? undefined : `1px solid ${HAIRLINE}` }}
                  >
                    <div className="flex items-center gap-4" style={{ padding: "20px 24px" }}>
                      <QuietTile name={d.company.name} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontSize: 15, fontWeight: 480, color: INK }}>
                          {d.role_title} — {d.company.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                          <QuietDots matched={d.match.matched} total={d.match.total} />
                          <span style={{ fontSize: 13, fontWeight: 420, color: SECONDARY }}>
                            Apply by {d.deadline_ist}
                          </span>
                        </div>
                      </div>
                      <span
                        className="shrink-0"
                        style={{
                          fontFamily: MONO,
                          fontSize: 12,
                          fontWeight: 420,
                          color: urgent ? SOFT_RED : SECONDARY,
                        }}
                      >
                        {d.time_left}
                      </span>
                    </div>
                  </Link>
                );
              })}

              {nothingNext && (
                <div style={{ padding: "24px" }}>
                  <p style={{ fontSize: 15, fontWeight: 480, color: INK }}>
                    A quiet day. That&apos;s fine — seasons have quiet days.
                  </p>
                  <p className="mt-1" style={{ fontSize: 13, lineHeight: 1.6, fontWeight: 420, color: SECONDARY }}>
                    New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                  </p>
                </div>
              )}
            </div>
            <div className="mt-4">
              <Link
                href="/student/drives"
                className="bk-wash bk-focus inline-flex items-center"
                style={{
                  background: WASH,
                  color: INK,
                  borderRadius: 999,
                  padding: "10px 20px",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                See all company drives
              </Link>
            </div>
          </section>
        </div>

        {/* right rail */}
        <div className="min-w-0 space-y-6">
          <section
            className="bk-fade bk-d3"
            style={{ background: "#FFFFFF", border: `1px solid ${HAIRLINE}`, borderRadius: 16, padding: "24px 26px" }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 480, color: INK }}>Applications at a glance</h3>
            {applications.length === 0 ? (
              <p className="mt-2" style={{ fontSize: 13, lineHeight: 1.6, fontWeight: 420, color: SECONDARY }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div className="mt-2">
                {applications.slice(0, 3).map((a, i) => (
                  <Link
                    key={a.id}
                    href={`/student/applications/${a.id}`}
                    className="bk-row bk-focus block"
                    style={{
                      borderTop: i > 0 ? `1px solid ${HAIRLINE}` : undefined,
                      padding: "12px 4px",
                      borderRadius: 8,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <QuietTile name={a.drive.company} size={36} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontSize: 14, fontWeight: 480, color: INK }}>{a.drive.company}</p>
                        <p style={{ fontSize: 12, fontWeight: 420, color: SECONDARY }}>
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
              <Link
                href="/student/applications"
                className="bk-wash bk-focus inline-flex items-center"
                style={{
                  background: WASH,
                  color: INK,
                  borderRadius: 999,
                  padding: "8px 16px",
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                View all applications
              </Link>
            </div>
          </section>

          <section
            className="bk-fade bk-d4"
            style={{ background: LAVENDER, borderRadius: 16, padding: "24px 26px" }}
          >
            <Eyebrow color={SECONDARY}>Today&apos;s small win</Eyebrow>
            {prepare ? (
              <>
                <p className="mt-3" style={{ fontSize: 15, fontWeight: 480, color: INK }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p className="mt-1" style={{ fontSize: 13, lineHeight: 1.6, fontWeight: 420, color: SECONDARY }}>
                  {prepare.company} lists it, your profile doesn&apos;t yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p className="mt-3" style={{ fontSize: 13, lineHeight: 1.6, fontWeight: 420, color: SECONDARY }}>
                Your skills cover the drives you&apos;re eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/student/prepare"
                className="bk-pill bk-focus inline-flex items-center"
                style={{
                  background: INDIGO,
                  color: "#FFFFFF",
                  borderRadius: 999,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                Open prepare
              </Link>
              <Link
                href="/student/mock-interview"
                className="bk-wash bk-focus inline-flex items-center"
                style={{
                  background: "rgba(82,102,235,0.12)",
                  color: INK,
                  borderRadius: 999,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                Mock interview
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
