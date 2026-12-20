// editorial style home: a placement journal — masthead, ruled lists, serif numerals
"use client";

import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { HomeViewProps } from "./types";

// typefaces for this style
const serif = "var(--font-fraunces), Georgia, serif";
const text = "var(--font-newsreader), Georgia, serif";
const sans = "var(--font-public), system-ui, sans-serif";
const mono = "var(--font-mono), monospace";

const ink = "var(--color-text-primary)";
const muted = "var(--color-text-secondary)";
const hairline = "var(--color-border)";
const oxblood = "var(--color-accent)";
const green = "#1F6B3A";

// today's date in ist, written out like a newspaper dateline
function dateline() {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

// "27 Dec 2026, 10:18 AM IST" -> "27 Dec 2026"
function dateOnly(istText: string) {
  return istText.replace(/,\s*\d{1,2}:\d{2}\s*(am|pm)\s*IST$/i, "");
}

// section header: oxblood number, serif title, hairline above
function SectionHead({ no, title }: { no: string; title: string }) {
  return (
    <div
      className="flex items-baseline gap-3 pt-4"
      style={{ borderTop: `1px solid ${ink}` }}
    >
      <span style={{ fontFamily: serif, fontSize: 20, color: oxblood }}>{no}</span>
      <h2 style={{ fontFamily: serif, fontSize: 26, fontWeight: 560, color: ink }}>
        {title}
      </h2>
    </div>
  );
}

// small caps status word, no pill
function StatusWord({ word, color }: { word: string; color: string }) {
  return (
    <span
      style={{
        fontFamily: sans,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color,
      }}
    >
      {word}
    </span>
  );
}

export function HomeEditorial(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, neededDone, neededTotal, nextNeededLabel,
    stages, stats, pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const quiet =
    pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0;

  return (
    <div className="pp-rise" style={{ fontFamily: sans, color: ink }}>
      {/* masthead */}
      <header>
        <div style={{ borderTop: `2px solid ${ink}` }} />
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
            }}
          >
            PlacePath — Placement Season
          </span>
          <span style={{ fontFamily: mono, fontSize: 12, color: muted }}>
            {dateline()} · IST
          </span>
        </div>
        <div style={{ borderTop: `1px solid ${hairline}` }} />

        <p className="mt-10" style={{ fontFamily: text, fontStyle: "italic", fontSize: 18, color: muted }}>
          {greeting}, {firstName}.
        </p>
        <h1
          className="mt-2"
          style={{
            fontFamily: serif,
            fontSize: "clamp(38px, 5vw, 56px)",
            fontWeight: 560,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            maxWidth: 760,
          }}
        >
          {headline}
        </h1>
        <p
          className="mt-4"
          style={{
            fontFamily: text,
            fontStyle: "italic",
            fontSize: 19,
            lineHeight: 1.55,
            color: muted,
            maxWidth: 640,
          }}
        >
          {seniorLine}
        </p>
        {heroCta && (
          <Link
            href={heroCta.href}
            className="mt-5 inline-block"
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: ink,
              borderBottom: `2px solid ${oxblood}`,
              paddingBottom: 2,
            }}
          >
            {heroCta.label} →
          </Link>
        )}
      </header>

      {/* body: main column and rail, split by a vertical hairline */}
      <div className="mt-14 grid gap-12 lg:grid-cols-[62fr_38fr]">
        <div className="min-w-0">
          {/* 01 — next moves as a ruled list */}
          <section className="pp-rise pp-rise-1">
            <SectionHead no="01" title="Your next moves" />

            <div className="mt-2">
              {pendingOffers.map((o) => (
                <Link
                  key={o.id}
                  href="/student/offers"
                  className="block py-5 transition-colors hover:bg-[var(--color-background-muted)]"
                  style={{ borderBottom: `1px solid ${hairline}` }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-1">
                    <div className="min-w-0">
                      <StatusWord word="Offer" color={oxblood} />
                      <p style={{ fontFamily: serif, fontSize: 21, fontWeight: 560 }}>
                        {o.drive.company}
                      </p>
                      <p style={{ fontSize: 14, color: muted }}>
                        {o.drive.role_title} — read it slowly, then decide.
                      </p>
                    </div>
                    <p style={{ fontFamily: mono, fontSize: 13, color: muted, textAlign: "right" }}>
                      Respond by
                      <br />
                      <span style={{ color: ink }}>{dateOnly(o.expires_ist)}</span>
                    </p>
                  </div>
                </Link>
              ))}

              {roundApps.map((a) => {
                const round = a.next_round!;
                const confirmed =
                  round.attendance_confirmed || confirmedRounds.has(round.id);
                return (
                  <div
                    key={a.id}
                    className="py-5"
                    style={{ borderBottom: `1px solid ${hairline}` }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-1">
                      <div className="min-w-0">
                        <StatusWord word="Next round" color={oxblood} />
                        <p style={{ fontFamily: serif, fontSize: 21, fontWeight: 560 }}>
                          {a.drive.company}
                        </p>
                        <p style={{ fontSize: 14, color: muted }}>
                          {round.name}
                          {round.scheduled_at_ist ? ` · ${round.scheduled_at_ist}` : ""} ·{" "}
                          {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <StatusWord word="Confirmed" color={green} />
                      ) : (
                        <Button
                          label="I'll be there"
                          size="sm"
                          variant="primary"
                          onClick={() => onConfirm(a.id, round.id)}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {eligibleDrives.slice(0, 3).map((d) => (
                <Link
                  key={d.id}
                  href={`/student/drives/${d.id}`}
                  className="block py-5 transition-colors hover:bg-[var(--color-background-muted)]"
                  style={{ borderBottom: `1px solid ${hairline}` }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-1">
                    <div className="min-w-0">
                      <p style={{ fontFamily: serif, fontSize: 21, fontWeight: 560 }}>
                        {d.company.name}
                      </p>
                      <p style={{ fontSize: 14, color: muted }}>
                        {d.role_title}
                        {d.match.total > 0
                          ? ` · ${d.match.matched} of ${d.match.total} listed skills`
                          : ""}
                      </p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontFamily: mono, fontSize: 13 }}>
                        {dateOnly(d.deadline_ist)}
                      </p>
                      <p className="mt-1">
                        <StatusWord
                          word={d.eligible ? "Eligible" : "Not eligible"}
                          color={d.eligible ? green : oxblood}
                        />
                      </p>
                    </div>
                  </div>
                </Link>
              ))}

              {quiet && (
                <p
                  className="py-6"
                  style={{
                    fontFamily: text,
                    fontStyle: "italic",
                    fontSize: 17,
                    lineHeight: 1.6,
                    color: muted,
                    borderBottom: `1px solid ${hairline}`,
                  }}
                >
                  A quiet day. That's fine — seasons have quiet days. New drives
                  land here the moment your placement cell publishes them.
                </p>
              )}
            </div>

            <Link
              href="/student/drives"
              className="mt-5 inline-block"
              style={{ fontSize: 14, fontWeight: 600, color: ink, borderBottom: `2px solid ${oxblood}`, paddingBottom: 2 }}
            >
              See all company drives →
            </Link>
          </section>

          {/* 02 — the journey */}
          <section className="pp-rise pp-rise-2 mt-16">
            <SectionHead no="02" title="The journey" />
            <p className="mt-3" style={{ fontFamily: mono, fontSize: 12, color: muted }}>
              {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers}{" "}
              offer{stats.offers === 1 ? "" : "s"}
            </p>

            <div className="relative mt-8">
              <div
                className="absolute left-0 right-0"
                style={{ top: 5, borderTop: `1px solid ${hairline}` }}
              />
              <div className="relative grid grid-cols-4 gap-4">
                {stages.map((s, i) => (
                  <div key={s.label}>
                    <span
                      aria-hidden
                      className="block rounded-full"
                      style={{
                        width: 11,
                        height: 11,
                        background:
                          s.state === "done"
                            ? ink
                            : s.state === "current"
                              ? oxblood
                              : "var(--color-background-body)",
                        border: `2px solid ${s.state === "todo" ? hairline : s.state === "current" ? oxblood : ink}`,
                      }}
                    />
                    <p
                      className="mt-3"
                      style={{
                        fontFamily: serif,
                        fontSize: 22,
                        fontWeight: 560,
                        color: s.state === "todo" ? muted : ink,
                      }}
                    >
                      {i + 1}
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: s.state === "current" ? oxblood : ink,
                      }}
                    >
                      {s.label}
                    </p>
                    <p style={{ fontSize: 13, color: muted }}>{s.detail}</p>
                    {s.state === "current" && (
                      <div className="mt-2" style={{ width: 28, borderTop: `2px solid ${oxblood}` }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* right rail */}
        <aside
          className="min-w-0 lg:pl-10"
          style={{ borderLeft: `1px solid ${hairline}` }}
        >
          {/* at a glance figures */}
          <section className="pp-rise pp-rise-2">
            <p
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: muted,
              }}
            >
              At a glance
            </p>
            {[
              { n: stats.applied, label: "Applications sent" },
              { n: stats.inRounds, label: "In rounds" },
              { n: stats.offers, label: stats.offers === 1 ? "Offer" : "Offers" },
            ].map((f) => (
              <div
                key={f.label}
                className="flex items-baseline gap-4 py-3"
                style={{ borderBottom: `1px solid ${hairline}` }}
              >
                <span style={{ fontFamily: serif, fontSize: 40, fontWeight: 560, lineHeight: 1 }}>
                  {f.n}
                </span>
                <span style={{ fontSize: 13, color: muted }}>{f.label}</span>
              </div>
            ))}
          </section>

          {/* profile readiness as a thin rule, not a chart */}
          <section className="pp-rise pp-rise-3 mt-12">
            <p
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: muted,
              }}
            >
              Profile
            </p>
            <p className="mt-2" style={{ fontFamily: serif, fontSize: 30, fontWeight: 560 }}>
              {totalDone} of {totalFields}{" "}
              <span style={{ fontFamily: text, fontStyle: "italic", fontSize: 19, color: ready ? green : oxblood }}>
                — {ready ? "ready" : "almost there"}
              </span>
            </p>
            <div className="mt-3" style={{ height: 2, background: hairline }}>
              <div
                style={{
                  height: 2,
                  width: `${totalFields === 0 ? 0 : (totalDone / totalFields) * 100}%`,
                  background: ready ? green : oxblood,
                }}
              />
            </div>
            <p className="mt-3" style={{ fontSize: 14, lineHeight: 1.6, color: muted }}>
              {ready
                ? `Everything needed to apply is complete — ${neededDone} of ${neededTotal} essentials in place.`
                : `Next: add your ${nextNeededLabel ?? "details"}. ${neededDone} of ${neededTotal} essentials done.`}
            </p>
            <Link
              href="/student/profile"
              className="mt-3 inline-block"
              style={{ fontSize: 14, fontWeight: 600, color: ink, borderBottom: `2px solid ${oxblood}`, paddingBottom: 2 }}
            >
              {ready ? "View profile →" : "Complete profile →"}
            </Link>
          </section>

          {/* recent applications */}
          <section className="pp-rise pp-rise-3 mt-12">
            <p
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: muted,
              }}
            >
              Recent applications
            </p>
            {applications.length === 0 ? (
              <p
                className="mt-3"
                style={{ fontFamily: text, fontStyle: "italic", fontSize: 16, lineHeight: 1.6, color: muted }}
              >
                Nothing applied yet. Your first application is the hardest
                click — after that, it gets easier.
              </p>
            ) : (
              <div className="mt-1">
                {applications.slice(0, 3).map((a) => (
                  <Link
                    key={a.id}
                    href={`/student/applications/${a.id}`}
                    className="block py-3 transition-colors hover:bg-[var(--color-background-muted)]"
                    style={{ borderBottom: `1px solid ${hairline}` }}
                  >
                    <p style={{ fontSize: 15, fontWeight: 600 }}>{a.drive.company}</p>
                    <p style={{ fontSize: 13, color: muted }}>
                      {statusWords[a.status] ?? a.status}
                      {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            )}
            <Link
              href="/student/applications"
              className="mt-3 inline-block"
              style={{ fontSize: 14, fontWeight: 600, color: ink, borderBottom: `2px solid ${oxblood}`, paddingBottom: 2 }}
            >
              All applications →
            </Link>
          </section>

          {/* 03 — today's small win as a pull-quote */}
          <section className="pp-rise pp-rise-4 mt-12">
            <SectionHead no="03" title="Today's small win" />
            <blockquote
              className="mt-5 pl-5"
              style={{ borderLeft: `3px solid ${oxblood}` }}
            >
              {prepare ? (
                <>
                  <p style={{ fontFamily: text, fontStyle: "italic", fontSize: 19, lineHeight: 1.5 }}>
                    Thirty minutes of {prepare.skill} basics.
                  </p>
                  <p className="mt-2" style={{ fontSize: 14, lineHeight: 1.6, color: muted }}>
                    {prepare.company} lists it, your profile doesn't yet. One
                    focused session closes that gap.
                  </p>
                </>
              ) : (
                <p style={{ fontFamily: text, fontStyle: "italic", fontSize: 19, lineHeight: 1.5 }}>
                  Your skills cover the drives you're eligible for. Keep them
                  sharp with a mock interview.
                </p>
              )}
            </blockquote>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <Link
                href="/student/prepare"
                style={{ fontSize: 14, fontWeight: 600, color: ink, borderBottom: `2px solid ${oxblood}`, paddingBottom: 2 }}
              >
                Open prepare →
              </Link>
              <Link
                href="/student/mock-interview"
                style={{ fontSize: 14, fontWeight: 600, color: ink, borderBottom: `2px solid ${oxblood}`, paddingBottom: 2 }}
              >
                Mock interview →
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
