// bento style home: apple-style mosaic tiles, antigravity-calm hero
"use client";

import Link from "next/link";
import { CSSProperties, ReactNode } from "react";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { HomeViewProps } from "./types";

// antigravity grey ramp: white tiles on a whisper-grey canvas
const INK = "#121317";
const GREY = "#6E6E73";
const HAIRLINE = "#E6EAF0";
const COBALT = "#2563EB";

const grotesk: CSSProperties = { fontFamily: "var(--font-grotesk)" };
const mono: CSSProperties = { fontFamily: "var(--font-mono)" };

const tileStyle: CSSProperties = {
  background: "#FFFFFF",
  border: `1px solid ${HAIRLINE}`,
  borderRadius: 24,
  boxShadow: "0 1px 2px rgba(18,19,23,0.04), 0 10px 28px rgba(18,19,23,0.04)",
};

// small uppercase tile label, apple style
function TileLabel({ children }: { children: ReactNode }) {
  return (
    <p
      className="text-[11px] font-semibold uppercase"
      style={{ ...grotesk, color: GREY, letterSpacing: "0.1em" }}
    >
      {children}
    </p>
  );
}

// ink-black pill, the one strong interactive shape
function BlackPill({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-85"
      style={{ background: INK }}
    >
      {label}
      <span aria-hidden>→</span>
    </Link>
  );
}

// tiny multicolour confetti drift, the hero's only chromatic event
const confettiDots = [
  { left: "72%", top: "12%", size: 6, color: "#2563EB", round: true },
  { left: "84%", top: "22%", size: 5, color: "#FF7A1A", round: false },
  { left: "92%", top: "10%", size: 7, color: "#3ECF6E", round: true },
  { left: "78%", top: "34%", size: 4, color: "#FFD23F", round: false },
  { left: "90%", top: "42%", size: 5, color: "#FF6B9D", round: true },
  { left: "66%", top: "26%", size: 4, color: "#6D8BFF", round: true },
  { left: "95%", top: "58%", size: 4, color: "#2563EB", round: false },
  { left: "82%", top: "66%", size: 5, color: "#FF7A1A", round: true },
  { left: "70%", top: "52%", size: 3, color: "#3ECF6E", round: false },
];

export function HomeBento(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const readinessPct = totalFields === 0 ? 0 : Math.round((totalDone / totalFields) * 100);

  // the single most important next move: offer, then round, then nearest drive
  const topOffer = pendingOffers[0];
  const topRound =
    roundApps.find(
      (a) => !(a.next_round!.attendance_confirmed || confirmedRounds.has(a.next_round!.id)),
    ) ?? roundApps[0];
  const topDrive = eligibleDrives[0];

  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      style={{ gridAutoRows: "minmax(150px, auto)" }}
    >
      {/* hero tile: one enormous typographic anchor, calm and weightless */}
      <section
        className="pp-rise relative overflow-hidden p-7 sm:col-span-2 sm:p-9 lg:row-span-2"
        style={tileStyle}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {confettiDots.map((d, i) => (
            <span
              key={i}
              className="absolute"
              style={{
                left: d.left,
                top: d.top,
                width: d.size,
                height: d.size,
                background: d.color,
                borderRadius: d.round ? "50%" : 2,
                opacity: 0.45,
                transform: d.round ? undefined : "rotate(24deg)",
              }}
            />
          ))}
        </div>
        <div className="relative flex h-full flex-col">
          <TileLabel>
            {greeting}, {firstName}
          </TileLabel>
          <h1
            className="mt-5 max-w-md text-4xl leading-[1.05] sm:text-[44px]"
            style={{ ...grotesk, fontWeight: 500, letterSpacing: "-0.03em", color: INK }}
          >
            {headline}
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed" style={{ color: GREY }}>
            {seniorLine}
          </p>
          {heroCta && (
            <div className="mt-auto pt-8">
              <BlackPill label={heroCta.label} href={heroCta.href} />
            </div>
          )}
        </div>
      </section>

      {/* readiness tile: the big numeral does the talking */}
      <section className="pp-rise p-6" style={{ ...tileStyle, animationDelay: "0.06s" }}>
        <TileLabel>Profile</TileLabel>
        <p className="mt-3 text-[56px] leading-none" style={{ ...grotesk, fontWeight: 500, color: INK }}>
          {totalDone}
          <span style={{ color: "#C7CDD8" }}>/{totalFields}</span>
        </p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full" style={{ background: "#ECECF0" }}>
          <div
            className="h-full rounded-full"
            style={{ width: `${readinessPct}%`, background: ready ? "#1F9D55" : COBALT }}
          />
        </div>
        <p className="mt-3 text-sm" style={{ color: GREY }}>
          {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
        </p>
      </section>

      {/* offers tile: the one cobalt anchor when an offer exists */}
      <section
        className="pp-rise p-6"
        style={{
          ...tileStyle,
          animationDelay: "0.12s",
          ...(stats.offers > 0
            ? { background: COBALT, border: `1px solid ${COBALT}` }
            : {}),
        }}
      >
        <p
          className="text-[11px] font-semibold uppercase"
          style={{
            ...grotesk,
            letterSpacing: "0.1em",
            color: stats.offers > 0 ? "rgba(255,255,255,0.75)" : GREY,
          }}
        >
          Offers
        </p>
        <p
          className="mt-3 text-[56px] leading-none"
          style={{ ...grotesk, fontWeight: 500, color: stats.offers > 0 ? "#FFFFFF" : INK }}
        >
          {stats.offers}
        </p>
        <p
          className="mt-3 text-sm"
          style={{ color: stats.offers > 0 ? "rgba(255,255,255,0.85)" : GREY }}
        >
          {stats.offers > 0 ? "Waiting for your answer" : "Your first one is coming"}
        </p>
      </section>

      {/* journey tile: four stages on one quiet line */}
      <section className="pp-rise p-6 sm:col-span-2" style={{ ...tileStyle, animationDelay: "0.18s" }}>
        <div className="flex items-baseline justify-between gap-3">
          <TileLabel>Placement journey</TileLabel>
          <span className="text-xs" style={{ ...mono, color: GREY }}>
            {stats.applied} applied · {stats.inRounds} in rounds
          </span>
        </div>
        <div className="mt-6 flex items-start">
          {stages.map((stage, i) => (
            <div key={stage.label} className="relative flex-1">
              {i < stages.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-1/2 top-[13px] h-[2px] w-full"
                  style={{ background: stage.state === "done" ? COBALT : HAIRLINE }}
                />
              )}
              <div className="relative flex flex-col items-center text-center">
                <span
                  className="flex items-center justify-center rounded-full text-xs font-semibold"
                  style={{
                    width: 28,
                    height: 28,
                    background:
                      stage.state === "done"
                        ? COBALT
                        : stage.state === "current"
                          ? "#FFFFFF"
                          : "#F5F5F7",
                    color:
                      stage.state === "done"
                        ? "#FFFFFF"
                        : stage.state === "current"
                          ? COBALT
                          : GREY,
                    border:
                      stage.state === "current"
                        ? `2px solid ${COBALT}`
                        : `1px solid ${HAIRLINE}`,
                    boxShadow:
                      stage.state === "current" ? "0 0 0 5px #E3ECFD" : undefined,
                  }}
                >
                  {stage.state === "done" ? "✓" : i + 1}
                </span>
                <span className="mt-2 text-sm font-medium" style={{ color: INK }}>
                  {stage.label}
                </span>
                <span className="text-xs" style={{ color: GREY }}>
                  {stage.detail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* next move tile: the one thing that matters most right now */}
      <section className="pp-rise p-6 sm:col-span-2" style={{ ...tileStyle, animationDelay: "0.24s" }}>
        <TileLabel>Your next move</TileLabel>
        {topOffer ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <CompanyTile name={topOffer.drive.company} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-medium" style={{ ...grotesk, color: INK }}>
                Offer from {topOffer.drive.company}
              </p>
              <p className="text-sm" style={{ color: GREY }}>
                {topOffer.drive.role_title} · respond by{" "}
                <span style={mono}>{topOffer.expires_ist}</span>
              </p>
            </div>
            <BlackPill label="Read the offer" href="/student/offers" />
          </div>
        ) : topRound ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <CompanyTile name={topRound.drive.company} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-medium" style={{ ...grotesk, color: INK }}>
                {topRound.next_round!.name} — {topRound.drive.company}
              </p>
              <p className="text-sm" style={{ color: GREY }}>
                {topRound.next_round!.scheduled_at_ist ?? "Date coming soon"} ·{" "}
                {topRound.drive.role_title}
              </p>
            </div>
            {topRound.next_round!.attendance_confirmed ||
            confirmedRounds.has(topRound.next_round!.id) ? (
              <span
                className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{ background: "#E4F5EA", color: "#177245" }}
              >
                You're confirmed
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onConfirm(topRound.id, topRound.next_round!.id)}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-85"
                style={{ background: INK }}
              >
                I'll be there
              </button>
            )}
          </div>
        ) : topDrive ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <CompanyTile name={topDrive.company.name} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-medium" style={{ ...grotesk, color: INK }}>
                {topDrive.role_title} — {topDrive.company.name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <SkillDots matched={topDrive.match.matched} total={topDrive.match.total} />
                <span className="text-sm" style={{ color: GREY }}>
                  Apply by <span style={mono}>{topDrive.deadline_ist}</span>
                </span>
              </div>
            </div>
            <BlackPill label="View drive" href={`/student/drives/${topDrive.id}`} />
          </div>
        ) : (
          <p className="mt-4 text-[15px] leading-relaxed" style={{ color: GREY }}>
            A quiet day. New drives land here the moment your placement cell publishes
            them — meanwhile, one small prep session keeps you sharp.
          </p>
        )}
      </section>

      {/* applied + in-rounds stat tiles */}
      <section className="pp-rise p-6" style={{ ...tileStyle, animationDelay: "0.3s" }}>
        <TileLabel>Applied</TileLabel>
        <p className="mt-3 text-[44px] leading-none" style={{ ...grotesk, fontWeight: 500, color: INK }}>
          {stats.applied}
        </p>
        <p className="mt-3 text-sm" style={{ color: GREY }}>
          {stats.applied === 0 ? "First click is the hardest" : "Applications in motion"}
        </p>
      </section>

      <section className="pp-rise p-6" style={{ ...tileStyle, animationDelay: "0.36s" }}>
        <TileLabel>In rounds</TileLabel>
        <p className="mt-3 text-[44px] leading-none" style={{ ...grotesk, fontWeight: 500, color: INK }}>
          {stats.inRounds}
        </p>
        <p className="mt-3 text-sm" style={{ color: GREY }}>
          {stats.inRounds === 0 ? "Rounds open after shortlists" : "Interviews in progress"}
        </p>
      </section>

      {/* drives preview tile: tall, three quiet rows */}
      <section
        className="pp-rise p-6 sm:col-span-2 lg:row-span-2"
        style={{ ...tileStyle, animationDelay: "0.42s" }}
      >
        <div className="flex items-baseline justify-between gap-3">
          <TileLabel>Drives worth your time</TileLabel>
          <Link href="/student/drives" className="text-sm font-medium" style={{ color: COBALT }}>
            See all →
          </Link>
        </div>
        {eligibleDrives.length === 0 ? (
          <p className="mt-5 text-[15px] leading-relaxed" style={{ color: GREY }}>
            Nothing matches yet. Complete your profile and new drives will find you here.
          </p>
        ) : (
          <div className="mt-4">
            {eligibleDrives.slice(0, 3).map((d, i) => (
              <Link
                key={d.id}
                href={`/student/drives/${d.id}`}
                className="flex items-center gap-4 py-4 transition-opacity hover:opacity-75"
                style={i > 0 ? { borderTop: `1px solid ${HAIRLINE}` } : undefined}
              >
                <CompanyTile name={d.company.name} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium" style={{ color: INK }}>
                    {d.role_title}
                  </p>
                  <p className="truncate text-sm" style={{ color: GREY }}>
                    {d.company.name}
                  </p>
                  <div className="mt-1">
                    <SkillDots matched={d.match.matched} total={d.match.total} />
                  </div>
                </div>
                <span className="shrink-0 text-xs" style={{ ...mono, color: GREY }}>
                  {d.time_left}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* prepare tile: today's small win */}
      <section className="pp-rise p-6 sm:col-span-2" style={{ ...tileStyle, animationDelay: "0.48s" }}>
        <TileLabel>Today's small win</TileLabel>
        {prepare ? (
          <>
            <p className="mt-3 text-xl font-medium" style={{ ...grotesk, color: INK }}>
              30 minutes of {prepare.skill} basics
            </p>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: GREY }}>
              {prepare.company} lists it, your profile doesn't yet. One focused session
              closes that gap.
            </p>
          </>
        ) : (
          <p className="mt-3 text-[15px] leading-relaxed" style={{ color: GREY }}>
            Your skills cover the drives you're eligible for. Keep them sharp with a mock
            interview.
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <BlackPill label="Open prepare" href="/student/prepare" />
          <Link
            href="/student/mock-interview"
            className="text-sm font-medium"
            style={{ color: COBALT }}
          >
            Mock interview →
          </Link>
        </div>
      </section>

      {/* applications tile */}
      <section className="pp-rise p-6 sm:col-span-2" style={{ ...tileStyle, animationDelay: "0.54s" }}>
        <div className="flex items-baseline justify-between gap-3">
          <TileLabel>Applications</TileLabel>
          <Link
            href="/student/applications"
            className="text-sm font-medium"
            style={{ color: COBALT }}
          >
            View all →
          </Link>
        </div>
        {applications.length === 0 ? (
          <p className="mt-4 text-[15px] leading-relaxed" style={{ color: GREY }}>
            Nothing applied yet. Your first application is the hardest click — after
            that, it gets easier.
          </p>
        ) : (
          <div className="mt-3">
            {applications.slice(0, 3).map((a, i) => (
              <Link
                key={a.id}
                href={`/student/applications/${a.id}`}
                className="flex items-center gap-3 py-3 transition-opacity hover:opacity-75"
                style={i > 0 ? { borderTop: `1px solid ${HAIRLINE}` } : undefined}
              >
                <CompanyTile name={a.drive.company} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" style={{ color: INK }}>
                    {a.drive.company}
                  </p>
                  <p className="truncate text-xs" style={{ color: GREY }}>
                    {statusWords[a.status] ?? a.status}
                    {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
