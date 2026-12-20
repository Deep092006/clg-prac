// swiss style home: grid, rules, red square markers, objective clarity
"use client";

import Link from "next/link";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const INK = "#0A0A0A";
const RED = "#E30613";
const GREY = "#595959";
const WASH = "#F2F2F2";
const HAIR = "#D9D9D9";
const archivo = "var(--font-archivo)";
const mono = "var(--font-mono)";

// small red square used as bullet and index marker
function Square({ color = RED, size = 8 }: { color?: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0"
      style={{ width: size, height: size, background: color }}
    />
  );
}

// square monogram tile, swiss has no rounded corners
function MonoTile({ name }: { name: string }) {
  const parts = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  const letters =
    parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center"
      style={{
        width: 44,
        height: 44,
        background: INK,
        color: "#FFFFFF",
        fontFamily: archivo,
        fontWeight: 900,
        fontSize: 16,
        letterSpacing: "-0.02em",
      }}
    >
      {letters}
    </span>
  );
}

// skill match as small squares, red filled for matched
function SkillSquares({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block"
          style={{
            width: 8,
            height: 8,
            background: i < matched ? RED : "transparent",
            border: `1px solid ${i < matched ? RED : INK}`,
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: GREY, fontFamily: mono }}>
        {matched}/{total} skills
      </span>
    </span>
  );
}

// deadline urgency in plain words, red when close
function urgency(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const totalHours = drive.time_left.includes("hour") ? hours : hours * 24;
  return { label: drive.time_left, urgent: totalHours <= 48 };
}

// red rectangle call to action, square corners
function RedCta({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="sw-cta inline-flex items-center gap-2"
      style={{
        background: RED,
        color: "#FFFFFF",
        fontFamily: archivo,
        fontWeight: 700,
        fontSize: 15,
        letterSpacing: "-0.01em",
        padding: "12px 22px",
      }}
    >
      {label} <span aria-hidden>→</span>
    </Link>
  );
}

export function HomeSwiss(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const pct = totalFields === 0 ? 0 : Math.round((totalDone / totalFields) * 100);
  let moveIndex = 0;
  const nextIndex = () => String(++moveIndex).padStart(2, "0");

  return (
    <div style={{ fontFamily: archivo, color: INK }}>
      <style>{`
        .sw-fade { animation: swFade 150ms ease both; }
        @keyframes swFade { from { opacity: 0; } to { opacity: 1; } }
        .sw-row { transition: background 120ms ease; }
        .sw-row:hover { background: ${WASH}; }
        .sw-cta:hover { background: ${INK}; }
        @media (prefers-reduced-motion: reduce) {
          .sw-fade { animation: none; }
          .sw-row { transition: none; }
        }
      `}</style>

      {/* masthead: thick rule, greeting, headline on the grid */}
      <section className="sw-fade" style={{ borderTop: `3px solid ${INK}`, paddingTop: 20 }}>
        <div className="flex items-center gap-2">
          <Square />
          <p
            className="text-xs font-bold uppercase"
            style={{ fontFamily: mono, letterSpacing: "0.14em" }}
          >
            {greeting}, {firstName}
          </p>
        </div>

        <div className="mt-6 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-8">
            <h1
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: "clamp(34px, 4.6vw, 52px)",
                lineHeight: 1.02,
                letterSpacing: "-0.03em",
              }}
            >
              {headline}
            </h1>
            <p className="mt-4 max-w-xl text-base" style={{ color: GREY, lineHeight: 1.55 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div className="mt-6">
                <RedCta label={heroCta.label} href={heroCta.href} />
              </div>
            )}
          </div>

          {/* readiness: giant numeral, red rule under it */}
          <div className="md:col-span-4" style={{ borderLeft: `1px solid ${INK}`, paddingLeft: 24 }}>
            <p
              className="text-xs font-bold uppercase"
              style={{ fontFamily: mono, letterSpacing: "0.14em", color: GREY }}
            >
              Profile readiness
            </p>
            <p
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: 88,
                lineHeight: 1,
                letterSpacing: "-0.04em",
                fontVariantNumeric: "tabular-nums",
                marginTop: 8,
              }}
            >
              {totalDone}
              <span style={{ color: RED }}>/</span>
              {totalFields}
            </p>
            <div style={{ height: 3, background: RED, width: `${Math.max(pct, 6)}%`, marginTop: 10 }} />
            <p className="mt-3 text-sm" style={{ color: GREY }}>
              {ready
                ? "Ready to apply. Every bar cleared."
                : `Next: add ${nextNeededLabel ?? "your details"}.`}
            </p>
          </div>
        </div>
      </section>

      {/* stats: three columns divided by vertical rules */}
      <section className="sw-fade mt-12" style={{ animationDelay: "30ms" }}>
        <div className="grid grid-cols-3" style={{ borderTop: `3px solid ${INK}` }}>
          {[
            { value: stats.applied, label: "Applied", note: "First click is the hardest" },
            { value: stats.inRounds, label: "In rounds", note: "Rounds open after shortlists" },
            { value: stats.offers, label: "Offers", note: "Waiting for your answer" },
          ].map((s, i) => (
            <div
              key={s.label}
              style={{
                borderLeft: i === 0 ? "none" : `1px solid ${INK}`,
                padding: "16px 20px 4px",
                paddingLeft: i === 0 ? 0 : 20,
              }}
            >
              <p
                style={{
                  fontFamily: archivo,
                  fontWeight: 900,
                  fontSize: 56,
                  lineHeight: 1,
                  letterSpacing: "-0.03em",
                  fontVariantNumeric: "tabular-nums",
                  color: s.label === "Offers" && s.value > 0 ? RED : INK,
                }}
              >
                {s.value}
              </p>
              <p
                className="mt-2 text-xs font-bold uppercase"
                style={{ fontFamily: mono, letterSpacing: "0.14em" }}
              >
                {s.label}
              </p>
              <p className="mt-1 text-sm" style={{ color: GREY }}>
                {s.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* journey: four columns, vertical rules, square states */}
      <section className="sw-fade mt-12" style={{ animationDelay: "60ms" }}>
        <div
          className="flex flex-wrap items-baseline justify-between gap-2"
          style={{ borderTop: `3px solid ${INK}`, paddingTop: 14 }}
        >
          <h2 style={{ fontFamily: archivo, fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em" }}>
            Your placement journey
          </h2>
          <p className="text-sm" style={{ fontFamily: mono, color: GREY, fontVariantNumeric: "tabular-nums" }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4">
          {stages.map((stage, i) => (
            <div
              key={stage.label}
              style={{
                borderLeft: i === 0 ? "none" : `1px solid ${INK}`,
                padding: "4px 18px 0",
                paddingLeft: i === 0 ? 0 : 18,
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block"
                  style={{
                    width: 12,
                    height: 12,
                    background: stage.state === "done" ? RED : stage.state === "current" ? INK : "transparent",
                    border: `1.5px solid ${stage.state === "done" ? RED : INK}`,
                  }}
                />
                <span
                  className="text-xs font-bold"
                  style={{ fontFamily: mono, color: RED, letterSpacing: "0.1em" }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <p
                className="mt-3"
                style={{
                  fontFamily: archivo,
                  fontWeight: stage.state === "current" ? 900 : 700,
                  fontSize: 17,
                  letterSpacing: "-0.01em",
                  color: stage.state === "todo" ? GREY : INK,
                }}
              >
                {stage.label}
              </p>
              <p className="mt-1 text-sm" style={{ color: GREY }}>
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-[2fr_1fr]">
        {/* next moves: ruled table rows with red indices */}
        <section className="sw-fade min-w-0" style={{ animationDelay: "90ms" }}>
          <h2
            style={{
              fontFamily: archivo,
              fontWeight: 900,
              fontSize: 22,
              letterSpacing: "-0.02em",
              borderTop: `3px solid ${INK}`,
              paddingTop: 14,
            }}
          >
            Your next moves
          </h2>

          <div>
            {pendingOffers.map((o) => (
              <Link
                key={o.id}
                href="/student/offers"
                className="sw-row flex items-center gap-4"
                style={{ borderBottom: `1px solid ${HAIR}`, padding: "16px 8px" }}
              >
                <span className="text-sm font-bold" style={{ fontFamily: mono, color: RED }}>
                  {nextIndex()}
                </span>
                <MonoTile name={o.drive.company} />
                <div className="min-w-0 flex-1">
                  <p style={{ fontFamily: archivo, fontWeight: 700, fontSize: 16, letterSpacing: "-0.01em" }}>
                    Offer from {o.drive.company} — {o.drive.role_title}
                  </p>
                  <p className="mt-1 text-sm" style={{ color: GREY }}>
                    Respond by {o.expires_ist}. Take your time, read every line.
                  </p>
                </div>
                <span className="flex items-center gap-2 text-sm font-bold" style={{ color: RED }}>
                  <Square /> Offer
                </span>
              </Link>
            ))}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
              return (
                <div
                  key={a.id}
                  className="sw-row flex flex-wrap items-center gap-4"
                  style={{ borderBottom: `1px solid ${HAIR}`, padding: "16px 8px" }}
                >
                  <span className="text-sm font-bold" style={{ fontFamily: mono, color: RED }}>
                    {nextIndex()}
                  </span>
                  <MonoTile name={a.drive.company} />
                  <div className="min-w-0 flex-1">
                    <p style={{ fontFamily: archivo, fontWeight: 700, fontSize: 16, letterSpacing: "-0.01em" }}>
                      {round.name} — {a.drive.company}
                    </p>
                    <p className="mt-1 text-sm" style={{ color: GREY }}>
                      {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                    </p>
                  </div>
                  {confirmed ? (
                    <span className="flex items-center gap-2 text-sm font-bold" style={{ color: INK }}>
                      <Square color={INK} /> You're confirmed
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="sw-cta"
                      onClick={() => onConfirm(a.id, round.id)}
                      style={{
                        background: RED,
                        color: "#FFFFFF",
                        fontFamily: archivo,
                        fontWeight: 700,
                        fontSize: 14,
                        padding: "10px 18px",
                        cursor: "pointer",
                      }}
                    >
                      I'll be there
                    </button>
                  )}
                </div>
              );
            })}

            {eligibleDrives.slice(0, 3).map((d) => {
              const u = urgency(d);
              return (
                <Link
                  key={d.id}
                  href={`/student/drives/${d.id}`}
                  className="sw-row flex items-center gap-4"
                  style={{ borderBottom: `1px solid ${HAIR}`, padding: "16px 8px" }}
                >
                  <span className="text-sm font-bold" style={{ fontFamily: mono, color: RED }}>
                    {nextIndex()}
                  </span>
                  <MonoTile name={d.company.name} />
                  <div className="min-w-0 flex-1">
                    <p style={{ fontFamily: archivo, fontWeight: 700, fontSize: 16, letterSpacing: "-0.01em" }}>
                      {d.role_title} — {d.company.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      <SkillSquares matched={d.match.matched} total={d.match.total} />
                      <span className="text-sm" style={{ color: GREY }}>
                        Apply by {d.deadline_ist}
                      </span>
                    </div>
                  </div>
                  <span
                    className="text-sm font-bold"
                    style={{ fontFamily: mono, color: u.urgent ? RED : INK, fontVariantNumeric: "tabular-nums" }}
                  >
                    {u.label}
                  </span>
                </Link>
              );
            })}

            {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
              <div style={{ borderBottom: `1px solid ${HAIR}`, padding: "16px 8px" }}>
                <p style={{ fontFamily: archivo, fontWeight: 700, fontSize: 16 }}>
                  A quiet day. That's fine — seasons have quiet days.
                </p>
                <p className="mt-1 text-sm" style={{ color: GREY }}>
                  New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6">
            <Link
              href="/student/drives"
              className="inline-flex items-center gap-2"
              style={{
                border: `2px solid ${INK}`,
                color: INK,
                fontFamily: archivo,
                fontWeight: 700,
                fontSize: 15,
                padding: "10px 20px",
              }}
            >
              See all company drives <span aria-hidden>→</span>
            </Link>
          </div>
        </section>

        {/* right rail: ruled lists, no cards */}
        <div className="min-w-0">
          <section className="sw-fade" style={{ animationDelay: "120ms" }}>
            <h3
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: 18,
                letterSpacing: "-0.02em",
                borderTop: `3px solid ${INK}`,
                paddingTop: 14,
              }}
            >
              Applications at a glance
            </h3>
            {applications.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: GREY, lineHeight: 1.55 }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div>
                {applications.slice(0, 3).map((a) => (
                  <Link
                    key={a.id}
                    href={`/student/applications/${a.id}`}
                    className="sw-row flex items-center gap-3"
                    style={{ borderBottom: `1px solid ${HAIR}`, padding: "12px 8px" }}
                  >
                    <MonoTile name={a.drive.company} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontFamily: archivo, fontWeight: 700, fontSize: 15 }}>{a.drive.company}</p>
                      <p className="text-sm" style={{ color: GREY }}>
                        {statusWords[a.status] ?? a.status}
                        {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-4">
              <Link
                href="/student/applications"
                className="text-sm font-bold"
                style={{ color: RED, fontFamily: archivo }}
              >
                View all applications →
              </Link>
            </div>
          </section>

          <section className="sw-fade mt-10" style={{ animationDelay: "150ms" }}>
            <div className="flex items-center gap-2" style={{ borderTop: `3px solid ${INK}`, paddingTop: 14 }}>
              <Square />
              <h3 style={{ fontFamily: archivo, fontWeight: 900, fontSize: 18, letterSpacing: "-0.02em" }}>
                Today's small win
              </h3>
            </div>
            {prepare ? (
              <>
                <p className="mt-3" style={{ fontFamily: archivo, fontWeight: 700, fontSize: 16 }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p className="mt-1 text-sm" style={{ color: GREY, lineHeight: 1.55 }}>
                  {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm" style={{ color: GREY, lineHeight: 1.55 }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/student/prepare"
                className="sw-cta inline-flex items-center"
                style={{
                  background: RED,
                  color: "#FFFFFF",
                  fontFamily: archivo,
                  fontWeight: 700,
                  fontSize: 14,
                  padding: "10px 18px",
                }}
              >
                Open prepare
              </Link>
              <Link
                href="/student/mock-interview"
                className="inline-flex items-center"
                style={{
                  border: `2px solid ${INK}`,
                  color: INK,
                  fontFamily: archivo,
                  fontWeight: 700,
                  fontSize: 14,
                  padding: "8px 16px",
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
