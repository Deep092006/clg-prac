// atelier style home: ivory air, serif display, bronze hairlines
"use client";

import Link from "next/link";
import { CompanyTile } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const SERIF = "var(--font-instrument), Georgia, serif";
const MONO = "var(--font-mono), monospace";
const INK = "#211D17";
const MUTED = "#8A8172";
const BRONZE = "#8A6D3B";
const RULE = "#E7E0D2";
const IVORY = "#FAF8F5";

// small caps label with a tiny bronze tick
function Label({ children }: { children: string }) {
  return (
    <p
      className="flex items-center gap-3 text-[11px] uppercase"
      style={{ color: BRONZE, letterSpacing: "0.18em" }}
    >
      <span aria-hidden className="inline-block h-px w-6" style={{ background: BRONZE }} />
      {children}
    </p>
  );
}

// skill match as quiet bronze marks
function SkillMarks({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{
            width: 5,
            height: 5,
            background: i < matched ? BRONZE : "transparent",
            border: `1px solid ${i < matched ? BRONZE : RULE}`,
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: MUTED }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

// deadline urgency in hours, for the bronze treatment
function hoursLeft(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  return drive.time_left.includes("hour") ? hours : hours * 24;
}

export function HomeAtelier(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const pct = totalFields === 0 ? 0 : totalDone / totalFields;
  const words = headline.split(" ");
  const lastWord = words[words.length - 1];
  const headStart = words.slice(0, -1).join(" ");

  return (
    <div style={{ color: INK }}>
      <style>{`
        .at-rise { animation: atRise .7s ease both; }
        .at-rise-1 { animation-delay: .12s; }
        .at-rise-2 { animation-delay: .24s; }
        .at-rise-3 { animation-delay: .36s; }
        @keyframes atRise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .at-row-title { transition: color .3s ease; }
        a:hover .at-row-title { color: ${BRONZE}; }
        .at-link { transition: color .3s ease; }
        .at-link:hover { color: ${INK}; }
        @media (prefers-reduced-motion: reduce) {
          .at-rise { animation: none; }
          .at-row-title, .at-link { transition: none; }
        }
      `}</style>

      {/* hero: words and one numeral, floating on ivory */}
      <section className="at-rise pt-6 sm:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-12">
          <div className="min-w-[280px] flex-1">
            <Label>{`${greeting}, ${firstName}`}</Label>
            <h1
              className="mt-6 max-w-2xl"
              style={{ fontFamily: SERIF, fontSize: "clamp(40px, 5.5vw, 56px)", fontWeight: 400, lineHeight: 1.08 }}
            >
              {headStart}{" "}
              <em style={{ color: BRONZE }}>{lastWord}</em>
            </h1>
            <p
              className="mt-6 max-w-xl italic"
              style={{ fontFamily: SERIF, fontSize: 20, lineHeight: 1.5, color: MUTED }}
            >
              {seniorLine}
            </p>
            {heroCta && (
              <div className="mt-9">
                <Link
                  href={heroCta.href}
                  className="inline-block px-7 py-3.5 text-sm"
                  style={{ background: INK, color: IVORY, borderRadius: 2, letterSpacing: "0.04em" }}
                >
                  {heroCta.label}
                </Link>
              </div>
            )}
          </div>

          {/* readiness as a gallery numeral */}
          <div className="pb-1">
            <p className="text-[11px] uppercase" style={{ color: MUTED, letterSpacing: "0.18em" }}>
              Profile readiness
            </p>
            <p className="mt-2" style={{ fontFamily: SERIF, fontSize: 96, lineHeight: 1, fontWeight: 400 }}>
              {totalDone}
              <span style={{ color: BRONZE }}>/</span>
              {totalFields}
            </p>
            <div className="mt-4 h-px w-full" style={{ background: RULE }}>
              <div className="h-[2px] -translate-y-px" style={{ width: `${pct * 100}%`, background: BRONZE }} />
            </div>
            <p className="mt-3 text-sm" style={{ color: MUTED }}>
              {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
            </p>
          </div>
        </div>
      </section>

      {/* stats: three exhibit labels divided by hairlines */}
      <section className="at-rise at-rise-1 mt-20 border-t pt-10" style={{ borderColor: RULE }}>
        <div className="grid grid-cols-3">
          {[
            { value: stats.applied, label: "Applied", note: "First click is the hardest" },
            { value: stats.inRounds, label: "In rounds", note: "Rounds open after shortlists" },
            { value: stats.offers, label: "Offers", note: "Waiting for your answer" },
          ].map((s, i) => (
            <div
              key={s.label}
              className={i > 0 ? "border-l pl-6 sm:pl-10" : ""}
              style={{ borderColor: RULE }}
            >
              <p style={{ fontFamily: SERIF, fontSize: 40, lineHeight: 1, fontWeight: 400 }}>{s.value}</p>
              <p className="mt-3 text-[11px] uppercase" style={{ color: MUTED, letterSpacing: "0.18em" }}>
                {s.label}
              </p>
              <p className="mt-1 hidden text-sm sm:block" style={{ color: MUTED }}>
                {s.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* journey: a museum timeline on one hairline */}
      <section className="at-rise at-rise-2 mt-20 border-t pt-10" style={{ borderColor: RULE }}>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <Label>Your placement journey</Label>
          <p className="text-xs" style={{ fontFamily: MONO, color: MUTED }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="mt-10 flex items-start">
          {stages.map((stage, i) => (
            <div key={stage.label} className="relative flex-1">
              {i < stages.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-1/2 top-[5px] h-px w-full"
                  style={{ background: stage.state === "done" ? INK : RULE }}
                />
              )}
              <div className="relative flex flex-col items-center text-center">
                <span
                  aria-hidden
                  className="rounded-full"
                  style={{
                    width: stage.state === "current" ? 11 : 9,
                    height: stage.state === "current" ? 11 : 9,
                    background:
                      stage.state === "done" ? INK : stage.state === "current" ? BRONZE : IVORY,
                    border: `1px solid ${stage.state === "todo" ? RULE : "transparent"}`,
                    boxShadow: stage.state === "current" ? `0 0 0 5px ${IVORY}` : undefined,
                  }}
                />
                <span className="mt-4" style={{ fontFamily: SERIF, fontSize: 19 }}>
                  {stage.label}
                </span>
                <span className="mt-1 text-xs" style={{ color: MUTED }}>
                  {stage.detail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* next moves and the quiet rail */}
      <div className="at-rise at-rise-3 mt-20 grid gap-16 border-t pt-10 lg:grid-cols-[2fr_1fr]" style={{ borderColor: RULE }}>
        <section className="min-w-0">
          <Label>Your next moves</Label>
          <div className="mt-4">
            {pendingOffers.map((o) => (
              <Link key={o.id} href="/student/offers" className="block border-t py-6" style={{ borderColor: RULE }}>
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase" style={{ color: BRONZE, letterSpacing: "0.18em" }}>
                      Offer
                    </p>
                    <p className="at-row-title mt-2" style={{ fontFamily: SERIF, fontSize: 24 }}>
                      {o.drive.company} — {o.drive.role_title}
                    </p>
                    <p className="mt-1 text-sm" style={{ color: MUTED }}>
                      Respond by {o.expires_ist}. Take your time, read every line.
                    </p>
                  </div>
                  <p className="text-xs" style={{ fontFamily: MONO, color: MUTED }}>
                    {o.expires_ist}
                  </p>
                </div>
              </Link>
            ))}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
              return (
                <div key={a.id} className="border-t py-6" style={{ borderColor: RULE }}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p style={{ fontFamily: SERIF, fontSize: 24 }}>
                        {round.name} — {a.drive.company}
                      </p>
                      <p className="mt-1 text-sm" style={{ color: MUTED }}>
                        {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                      </p>
                    </div>
                    {confirmed ? (
                      <p className="text-[11px] uppercase" style={{ color: BRONZE, letterSpacing: "0.18em" }}>
                        ✓ Confirmed
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onConfirm(a.id, round.id)}
                        className="px-5 py-2.5 text-sm"
                        style={{ background: INK, color: IVORY, borderRadius: 2, letterSpacing: "0.04em" }}
                      >
                        I'll be there
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {eligibleDrives.slice(0, 3).map((d) => {
              const urgent = hoursLeft(d) <= 48;
              return (
                <Link key={d.id} href={`/student/drives/${d.id}`} className="block border-t py-6" style={{ borderColor: RULE }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className="at-row-title" style={{ fontFamily: SERIF, fontSize: 24 }}>
                        {d.role_title} — {d.company.name}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-4">
                        <SkillMarks matched={d.match.matched} total={d.match.total} />
                        <span className="text-sm" style={{ color: MUTED }}>
                          Apply by {d.deadline_ist}
                        </span>
                      </div>
                    </div>
                    <p
                      className="text-xs"
                      style={{ fontFamily: MONO, color: urgent ? BRONZE : MUTED }}
                    >
                      {d.time_left}
                    </p>
                  </div>
                </Link>
              );
            })}

            {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
              <div className="border-t py-6" style={{ borderColor: RULE }}>
                <p className="italic" style={{ fontFamily: SERIF, fontSize: 22 }}>
                  A quiet day. That's fine — seasons have quiet days.
                </p>
                <p className="mt-2 max-w-md text-sm" style={{ color: MUTED }}>
                  New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                </p>
              </div>
            )}
          </div>
          <div className="mt-8">
            <Link
              href="/student/drives"
              className="at-link text-sm underline underline-offset-4"
              style={{ color: BRONZE, textDecorationColor: RULE }}
            >
              See all company drives →
            </Link>
          </div>
        </section>

        {/* right rail */}
        <div className="min-w-0 space-y-16 lg:border-l lg:pl-12" style={{ borderColor: RULE }}>
          <section>
            <Label>Applications at a glance</Label>
            {applications.length === 0 ? (
              <p className="mt-5 text-sm leading-relaxed" style={{ color: MUTED }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div className="mt-2">
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="block border-t py-4" style={{ borderColor: RULE }}>
                    <div className="flex items-center gap-3">
                      <CompanyTile name={a.drive.company} size={32} />
                      <div className="min-w-0 flex-1">
                        <p className="at-row-title" style={{ fontFamily: SERIF, fontSize: 18 }}>
                          {a.drive.company}
                        </p>
                        <p className="text-xs" style={{ color: MUTED }}>
                          {statusWords[a.status] ?? a.status}
                          {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-5">
              <Link
                href="/student/applications"
                className="at-link text-sm underline underline-offset-4"
                style={{ color: BRONZE, textDecorationColor: RULE }}
              >
                View all applications →
              </Link>
            </div>
          </section>

          <section className="bg-white p-7" style={{ border: `1px solid ${RULE}`, borderRadius: 4 }}>
            <Label>Today's small win</Label>
            {prepare ? (
              <>
                <p className="mt-4" style={{ fontFamily: SERIF, fontSize: 22 }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
                  {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p className="mt-4 text-sm leading-relaxed" style={{ color: MUTED }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <Link
                href="/student/prepare"
                className="inline-block px-5 py-2.5 text-sm"
                style={{ background: INK, color: IVORY, borderRadius: 2, letterSpacing: "0.04em" }}
              >
                Open prepare
              </Link>
              <Link
                href="/student/mock-interview"
                className="at-link text-sm underline underline-offset-4"
                style={{ color: BRONZE, textDecorationColor: RULE }}
              >
                Mock interview →
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
