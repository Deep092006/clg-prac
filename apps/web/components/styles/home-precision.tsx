// precision style home: midnight instrument, hairlines, one acid accent
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CompanyTile } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const LIME = "#E4F222";
const LIME_INK = "#101204";
const INK = "#F7F8F8";
const SUB = "#8A8F98";
const RED = "#F26D6D";
const HAIR = "rgba(255,255,255,0.06)";
const SURFACE = "#0F1011";
const ELEV = "#161718";
const MONO = "var(--font-mono)";

// "3 days left" -> rough hours, same read as the fresh variant
function hoursLeft(drive: DriveSummary) {
  const n = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  return drive.time_left.includes("hour") ? n : n * 24;
}

// keyboard hint chip, raycast style
function Kbd({ children, dark = false }: { children: string; dark?: boolean }) {
  return (
    <span
      aria-hidden
      style={{
        fontFamily: MONO,
        fontSize: 10,
        lineHeight: 1,
        padding: "3px 5px",
        borderRadius: 5,
        border: `1px solid ${dark ? "rgba(16,18,4,0.25)" : "rgba(255,255,255,0.1)"}`,
        background: dark ? "rgba(16,18,4,0.1)" : ELEV,
        color: dark ? LIME_INK : SUB,
      }}
    >
      {children}
    </span>
  );
}

// 6px status dot: lime live, grey idle, soft red urgent
function Dot({ color, glow = false }: { color: string; glow?: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{
        width: 6,
        height: 6,
        background: color,
        boxShadow: glow ? `0 0 8px ${color}` : undefined,
      }}
    />
  );
}

// skill match as tiny ticks instead of green dots
function SkillTicks({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block"
          style={{
            width: 5,
            height: 5,
            borderRadius: 1.5,
            background: i < matched ? LIME : "rgba(255,255,255,0.14)",
          }}
        />
      ))}
      <span style={{ fontFamily: MONO, fontSize: 11, color: SUB, marginLeft: 3 }}>
        {matched}/{total}
      </span>
    </span>
  );
}

// thin precise ring, tabular count in the middle
function PrecisionRing({ done, total, ready }: { done: number; total: number; ready: boolean }) {
  const [shown, setShown] = useState(0);
  const pct = total === 0 ? 0 : done / total;

  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 120);
    return () => clearTimeout(t);
  }, [pct]);

  const r = 44;
  const circumference = 2 * Math.PI * r;

  return (
    <div className="relative" style={{ width: 104, height: 104 }}>
      <svg width="104" height="104" viewBox="0 0 104 104">
        <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
        <circle
          className="pr-ring-arc"
          cx="52"
          cy="52"
          r={r}
          fill="none"
          stroke={LIME}
          strokeWidth="1.5"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown)}
          transform="rotate(-90 52 52)"
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(.16,1,.3,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span style={{ fontSize: 20, fontWeight: 510, color: INK, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {done}/{total}
        </span>
        <span style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.14em", color: ready ? LIME : SUB, marginTop: 4 }}>
          {ready ? "READY" : "ALMOST"}
        </span>
      </div>
    </div>
  );
}

const panelStyle = {
  background: SURFACE,
  border: `1px solid ${HAIR}`,
  borderRadius: 10,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
} as const;

export function HomePrecision(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const currentIdx = stages.findIndex((s) => s.state === "current");
  const fillIdx = currentIdx === -1 ? stages.length - 1 : currentIdx;
  const edgePct = stages.length === 0 ? 0 : 50 / stages.length;
  const fillPct = stages.length === 0 ? 0 : ((fillIdx + 0.5) / stages.length) * 100;

  return (
    <div>
      <style>{`
        .pr-row { transition: background 200ms cubic-bezier(.16,1,.3,1); }
        .pr-row:hover { background: ${ELEV}; }
        .pr-row .pr-kbd-hover { opacity: 0; transition: opacity 200ms cubic-bezier(.16,1,.3,1); }
        .pr-row:hover .pr-kbd-hover { opacity: 1; }
        .pr-btn-lime { transition: transform 200ms cubic-bezier(.16,1,.3,1), filter 200ms; }
        .pr-btn-lime:hover { transform: translateY(-1px); filter: brightness(1.06); }
        .pr-btn-lime:active { transform: translateY(0); }
        .pr-btn-ghost { transition: background 200ms cubic-bezier(.16,1,.3,1), border-color 200ms; }
        .pr-btn-ghost:hover { background: ${ELEV}; border-color: rgba(255,255,255,0.14); }
        .pr-focus:focus-visible { outline: 1.5px solid ${LIME}; outline-offset: 2px; }
        @keyframes prIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
        .pr-in { animation: prIn 200ms cubic-bezier(.16,1,.3,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .pr-in { animation: none; }
          .pr-row, .pr-btn-lime, .pr-btn-ghost, .pr-row .pr-kbd-hover { transition: none; }
          .pr-ring-arc { transition: none !important; }
        }
      `}</style>

      {/* hero: surface panel, ambient pool of light, precise ring */}
      <section className="pr-in relative overflow-hidden" style={{ ...panelStyle, padding: 24 }}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(480px 260px at 12% -60px, rgba(99,102,241,0.07), transparent 65%), radial-gradient(380px 220px at 88% -40px, rgba(228,242,34,0.045), transparent 65%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2" style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: SUB }}>
              <Dot color={LIME} glow />
              {greeting}, {firstName}
            </p>
            <Kbd>⌘K</Kbd>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-8">
            <div className="min-w-[260px] flex-1">
              <h1 style={{ fontSize: 34, fontWeight: 510, letterSpacing: "-0.02em", lineHeight: 1.15, color: INK }}>
                {headline}
              </h1>
              <p className="mt-3 max-w-xl" style={{ fontSize: 13, lineHeight: 1.6, color: SUB }}>
                {seniorLine}
              </p>
              {heroCta && (
                <div className="mt-5">
                  <Link
                    href={heroCta.href}
                    className="pr-btn-lime pr-focus inline-flex items-center gap-2"
                    style={{
                      background: LIME,
                      color: LIME_INK,
                      fontSize: 13,
                      fontWeight: 510,
                      padding: "8px 14px",
                      borderRadius: 8,
                    }}
                  >
                    {heroCta.label}
                    <Kbd dark>↵</Kbd>
                  </Link>
                </div>
              )}
            </div>
            <div className="flex flex-col items-center gap-2">
              <PrecisionRing done={totalDone} total={totalFields} ready={ready} />
              <p style={{ fontSize: 12, color: SUB }}>
                {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* journey: hairline track, 6px dots, mono stage labels */}
      <section className="pr-in mt-4" style={{ ...panelStyle, padding: 20, animationDelay: "40ms" }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontSize: 13, fontWeight: 510, color: INK }}>Your placement journey</h2>
          <p style={{ fontFamily: MONO, fontSize: 11, color: SUB, fontVariantNumeric: "tabular-nums" }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>

        <div className="relative mt-6">
          <span aria-hidden className="absolute" style={{ left: `${edgePct}%`, right: `${edgePct}%`, top: 2.5, height: 1, background: "rgba(255,255,255,0.08)" }} />
          <span
            aria-hidden
            className="absolute"
            style={{ left: `${edgePct}%`, top: 2.5, height: 1, width: `${Math.max(0, fillPct - edgePct)}%`, background: "rgba(255,255,255,0.3)" }}
          />
          <div className="relative flex">
            {stages.map((stage) => (
              <div key={stage.label} className="flex flex-1 flex-col items-center text-center">
                {stage.state === "current" ? (
                  <Dot color={LIME} glow />
                ) : stage.state === "done" ? (
                  <Dot color={INK} />
                ) : (
                  <span
                    aria-hidden
                    className="inline-block shrink-0 rounded-full"
                    style={{ width: 6, height: 6, border: "1px solid rgba(255,255,255,0.25)" }}
                  />
                )}
                <span
                  className="mt-3"
                  style={{
                    fontFamily: MONO,
                    fontSize: 11,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: stage.state === "todo" ? SUB : INK,
                  }}
                >
                  {stage.label}
                </span>
                <span className="mt-1" style={{ fontSize: 11, color: SUB }}>
                  {stage.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* stats: one panel, hairline-divided thirds */}
      <section className="pr-in mt-4 grid grid-cols-3" style={{ ...panelStyle, animationDelay: "80ms" }}>
        {(
          [
            { n: stats.applied, label: "Applied", sub: "First click is the hardest", lime: false },
            { n: stats.inRounds, label: "In rounds", sub: "Rounds open after shortlists", lime: false },
            { n: stats.offers, label: "Offers", sub: "Waiting for your answer", lime: stats.offers > 0 },
          ] as const
        ).map((s, i) => (
          <div key={s.label} style={{ padding: "16px 20px", borderLeft: i === 0 ? undefined : `1px solid ${HAIR}` }}>
            <p style={{ fontSize: 26, fontWeight: 510, color: s.lime ? LIME : INK, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
              {s.n}
            </p>
            <p className="mt-2" style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: SUB }}>
              {s.label}
            </p>
            <p className="mt-1 hidden sm:block" style={{ fontSize: 12, color: SUB }}>
              {s.sub}
            </p>
          </div>
        ))}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        {/* next moves: dense rows */}
        <section className="pr-in min-w-0" style={{ animationDelay: "120ms" }}>
          <h2 className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
            <Dot color={LIME} />
            Your next moves
          </h2>

          <div className="mt-3" style={panelStyle}>
            {pendingOffers.map((o, i) => (
              <Link
                key={o.id}
                href="/student/offers"
                className="pr-row pr-focus flex items-center gap-3"
                style={{ padding: "10px 14px", minHeight: 52, borderTop: i === 0 ? undefined : `1px solid ${HAIR}` }}
              >
                <Dot color={LIME} glow />
                <CompanyTile name={o.drive.company} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
                    Offer from {o.drive.company} — {o.drive.role_title}
                  </p>
                  <p className="truncate" style={{ fontSize: 12, color: SUB }}>
                    Respond by {o.expires_ist}. Take your time, read every line.
                  </p>
                </div>
                <span style={{ fontFamily: MONO, fontSize: 12, color: INK, fontVariantNumeric: "tabular-nums" }}>
                  ₹{o.package_lpa} LPA
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 10,
                    letterSpacing: "0.1em",
                    color: LIME,
                    border: "1px solid rgba(228,242,34,0.35)",
                    borderRadius: 6,
                    padding: "3px 7px",
                  }}
                >
                  OFFER
                </span>
              </Link>
            ))}

            {roundApps.map((a, i) => {
              const round = a.next_round!;
              const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
              const first = pendingOffers.length === 0 && i === 0;
              return (
                <div
                  key={a.id}
                  className="pr-row flex flex-wrap items-center gap-3"
                  style={{ padding: "10px 14px", minHeight: 52, borderTop: first ? undefined : `1px solid ${HAIR}` }}
                >
                  <Dot color={confirmed ? LIME : SUB} glow={confirmed} />
                  <CompanyTile name={a.drive.company} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
                      {round.name} — {a.drive.company}
                    </p>
                    <p className="truncate" style={{ fontSize: 12, color: SUB }}>
                      {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                    </p>
                  </div>
                  {confirmed ? (
                    <span className="flex items-center gap-2" style={{ fontSize: 12, color: INK }}>
                      <span style={{ color: LIME }}>✓</span> You're confirmed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onConfirm(a.id, round.id)}
                      className="pr-btn-lime pr-focus inline-flex items-center gap-2"
                      style={{
                        background: LIME,
                        color: LIME_INK,
                        fontSize: 12,
                        fontWeight: 510,
                        padding: "6px 12px",
                        borderRadius: 999,
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      I'll be there
                      <Kbd dark>C</Kbd>
                    </button>
                  )}
                </div>
              );
            })}

            {eligibleDrives.slice(0, 3).map((d, i) => {
              const urgent = hoursLeft(d) <= 48;
              const first = pendingOffers.length === 0 && roundApps.length === 0 && i === 0;
              return (
                <Link
                  key={d.id}
                  href={`/student/drives/${d.id}`}
                  className="pr-row pr-focus flex items-center gap-3"
                  style={{ padding: "10px 14px", minHeight: 52, borderTop: first ? undefined : `1px solid ${HAIR}` }}
                >
                  <Dot color={urgent ? RED : LIME} glow={urgent} />
                  <CompanyTile name={d.company.name} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
                      {d.role_title} — {d.company.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      <SkillTicks matched={d.match.matched} total={d.match.total} />
                      <span style={{ fontSize: 12, color: SUB }}>Apply by {d.deadline_ist}</span>
                    </div>
                  </div>
                  <span
                    style={{
                      fontFamily: MONO,
                      fontSize: 12,
                      color: urgent ? LIME : SUB,
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {d.time_left}
                  </span>
                  <span className="pr-kbd-hover">
                    <Kbd>A</Kbd>
                  </span>
                </Link>
              );
            })}

            {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
              <div style={{ padding: "16px 14px" }}>
                <p style={{ fontSize: 13, fontWeight: 510, color: INK }}>
                  A quiet day. That's fine — seasons have quiet days.
                </p>
                <p className="mt-1" style={{ fontSize: 12, lineHeight: 1.6, color: SUB }}>
                  New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                </p>
              </div>
            )}
          </div>

          <div className="mt-3">
            <Link
              href="/student/drives"
              className="pr-btn-ghost pr-focus inline-flex items-center gap-2"
              style={{
                fontSize: 13,
                fontWeight: 510,
                color: INK,
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${HAIR}`,
                background: SURFACE,
              }}
            >
              See all company drives
              <span style={{ color: SUB }}>→</span>
            </Link>
          </div>
        </section>

        {/* right rail */}
        <div className="min-w-0 space-y-4">
          <section className="pr-in" style={{ ...panelStyle, padding: 20, animationDelay: "160ms" }}>
            <h3 style={{ fontSize: 13, fontWeight: 510, color: INK }}>Applications at a glance</h3>
            {applications.length === 0 ? (
              <p className="mt-2" style={{ fontSize: 12, lineHeight: 1.6, color: SUB }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div className="mt-3">
                {applications.slice(0, 3).map((a, i) => (
                  <Link
                    key={a.id}
                    href={`/student/applications/${a.id}`}
                    className="pr-row pr-focus flex items-center gap-3"
                    style={{ padding: "8px 10px", margin: "0 -10px", borderRadius: 8, borderTop: i === 0 ? undefined : `1px solid ${HAIR}` }}
                  >
                    <CompanyTile name={a.drive.company} size={24} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
                        {a.drive.company}
                      </p>
                      <p className="truncate" style={{ fontSize: 11, color: SUB }}>
                        {statusWords[a.status] ?? a.status}
                        {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                      </p>
                    </div>
                    <span style={{ color: SUB, fontSize: 12 }}>→</span>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Link
                href="/student/applications"
                className="pr-btn-ghost pr-focus inline-flex items-center gap-2"
                style={{ fontSize: 12, fontWeight: 510, color: INK, padding: "6px 10px", borderRadius: 8, border: `1px solid ${HAIR}` }}
              >
                View all applications
              </Link>
            </div>
          </section>

          <section className="pr-in" style={{ ...panelStyle, padding: 20, animationDelay: "200ms" }}>
            <h3 className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
              <Dot color={LIME} />
              Today's small win
            </h3>
            {prepare ? (
              <>
                <p className="mt-2" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p className="mt-1" style={{ fontSize: 12, lineHeight: 1.6, color: SUB }}>
                  {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p className="mt-2" style={{ fontSize: 12, lineHeight: 1.6, color: SUB }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/student/prepare"
                className="pr-btn-lime pr-focus inline-flex items-center gap-2"
                style={{ background: LIME, color: LIME_INK, fontSize: 12, fontWeight: 510, padding: "7px 12px", borderRadius: 8 }}
              >
                Open prepare
              </Link>
              <Link
                href="/student/mock-interview"
                className="pr-btn-ghost pr-focus inline-flex items-center gap-2"
                style={{ fontSize: 12, fontWeight: 510, color: INK, padding: "7px 12px", borderRadius: 8, border: `1px solid ${HAIR}` }}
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
