// notebook style home: a senior's well-kept notebook — paper, ink, margin notes
"use client";

import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { DriveSummary } from "@/lib/types";
import { JourneyStage } from "@/components/vibe";
import { HomeViewProps } from "./types";

// warm paper palette
const INK = "#23201B";
const INK2 = "#6E675A";
const FOREST = "#1E5631";
const AMBER = "#B97A1E";
const PAPER = "#FFFDF7";
const STICKY = "#FFF3C4";
const HIGHLIGHT = "#FFE9A8";
const RULE = "#E7DEC9";
const RULE_DARK = "#D8CBA8";

const serif = { fontFamily: "var(--font-newsreader), Georgia, serif" } as const;
const sans = { fontFamily: "var(--font-public), system-ui, sans-serif" } as const;
const hand = { fontFamily: "var(--font-hand), cursive" } as const;
const mono = { fontFamily: "var(--font-mono), monospace" } as const;

// hand-drawn wavy underline under a word
function Wavy({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden
        viewBox="0 0 100 9"
        preserveAspectRatio="none"
        className="absolute left-0 w-full"
        style={{ bottom: -4, height: 7 }}
      >
        <path
          d="M1 5.5 Q 9 1.5, 17 5.5 T 33 5.5 T 49 5.5 T 65 5.5 T 81 5.5 T 99 5"
          fill="none"
          stroke={FOREST}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

// caveat margin annotation, slightly tilted like a quick pen note
function HandNote({
  children,
  color = FOREST,
  size = 20,
  rotate = -2,
}: {
  children: React.ReactNode;
  color?: string;
  size?: number;
  rotate?: number;
}) {
  return (
    <span
      aria-hidden
      className="inline-block"
      style={{ ...hand, color, fontSize: size, transform: `rotate(${rotate}deg)`, lineHeight: 1.1 }}
    >
      {children}
    </span>
  );
}

// flat highlighter sweep behind a key phrase
function Highlight({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        background: `linear-gradient(to top, ${HIGHLIGHT} 42%, transparent 42%)`,
        padding: "0 2px",
        borderRadius: 2,
      }}
    >
      {children}
    </span>
  );
}

// little hand-drawn checkbox square
function CheckBox({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center"
      style={{
        width: 17,
        height: 17,
        border: `1.8px solid ${done ? FOREST : RULE_DARK}`,
        borderRadius: 4,
        background: done ? "#EAF2E4" : "transparent",
        ...hand,
        color: FOREST,
        fontSize: 17,
        lineHeight: 1,
        transform: "rotate(-2deg)",
      }}
    >
      {done ? "✓" : ""}
    </span>
  );
}

// skill match as hand circles: filled green, empty warm gray
function SkillCircles({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden style={{ fontSize: 12, letterSpacing: 3 }}>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{ color: i < matched ? FOREST : "#C9C2AE" }}>
            {i < matched ? "●" : "○"}
          </span>
        ))}
      </span>
      <span style={{ ...sans, color: INK2, fontSize: 13 }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

// green circled check, drawn like a pen tick in a circle
function CircledCheck() {
  return (
    <span
      aria-hidden
      className="inline-flex items-center justify-center"
      style={{
        width: 24,
        height: 24,
        border: `2px solid ${FOREST}`,
        borderRadius: "50% 46% 52% 48%",
        ...hand,
        color: FOREST,
        fontSize: 18,
        lineHeight: 1,
        transform: "rotate(-4deg)",
      }}
    >
      ✓
    </span>
  );
}

// hours until deadline, rough
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

// journey as a hand-drawn dashed path with circled numbers
function JourneyPath({ stages }: { stages: JourneyStage[] }) {
  const tilts = [-1, 0.8, -0.6, 1];
  return (
    <div className="relative">
      <svg aria-hidden className="absolute left-0 w-full" style={{ top: 15, height: 4 }}>
        <line x1="4%" y1="2" x2="96%" y2="2" stroke={RULE_DARK} strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />
      </svg>
      <div className="relative flex">
        {stages.map((stage, i) => (
          <div key={stage.label} className="flex flex-1 flex-col items-center text-center">
            <span
              className="flex items-center justify-center"
              style={{
                width: 32,
                height: 32,
                borderRadius: "50% 47% 53% 49%",
                border: `2px solid ${stage.state === "todo" ? RULE_DARK : FOREST}`,
                background: stage.state === "done" ? FOREST : PAPER,
                color: stage.state === "done" ? "#FFFDF7" : INK,
                ...hand,
                fontSize: 19,
                lineHeight: 1,
                transform: `rotate(${tilts[i % tilts.length]}deg)`,
              }}
            >
              {stage.state === "done" ? "✓" : i + 1}
            </span>
            <span
              className="mt-2"
              style={{
                ...sans,
                fontSize: 14,
                fontWeight: 600,
                color: INK,
                ...(stage.state === "current"
                  ? { background: `linear-gradient(to top, ${HIGHLIGHT} 45%, transparent 45%)`, padding: "0 4px", borderRadius: 2 }
                  : {}),
              }}
            >
              {stage.label}
            </span>
            <span style={{ ...sans, fontSize: 12.5, color: INK2 }}>{stage.detail}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomeNotebook(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  // highlight the company the senior line is about
  const focusCompany =
    pendingOffers[0]?.drive.company ??
    roundApps[0]?.drive.company ??
    eligibleDrives[0]?.company.name ??
    null;
  const lineParts =
    focusCompany && seniorLine.includes(focusCompany)
      ? seniorLine.split(focusCompany)
      : null;

  // the one next move for the sticky note
  const nextRound = roundApps.find(
    (a) => a.next_round && !a.next_round.attendance_confirmed && !confirmedRounds.has(a.next_round.id),
  );
  const nearest = eligibleDrives[0];
  const nearestHours = nearest ? hoursLeft(nearest.time_left) : null;

  return (
    <div style={{ ...sans, color: INK }}>
      {/* greeting, notebook style */}
      <header className="pp-rise flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-[280px] flex-1">
          <h1 style={{ ...serif, fontSize: 34, fontWeight: 600, lineHeight: 1.15, color: INK }}>
            {greeting}, <Wavy>{firstName}</Wavy>
          </h1>
          <p className="mt-3" style={{ ...serif, fontSize: 20, fontStyle: "italic", color: INK2 }}>
            {headline}
          </p>

          {/* note from your senior */}
          <div className="mt-5 max-w-xl pl-4" style={{ borderLeft: `2px dashed ${RULE_DARK}` }}>
            <HandNote size={19}>a note from your senior —</HandNote>
            <p className="mt-1" style={{ fontSize: 16.5, lineHeight: 1.65 }}>
              {lineParts ? (
                <>
                  {lineParts[0]}
                  <Highlight>{focusCompany}</Highlight>
                  {lineParts.slice(1).join(focusCompany ?? "")}
                </>
              ) : (
                seniorLine
              )}
            </p>
            {heroCta && (
              <div className="mt-4">
                <Button label={heroCta.label} variant="primary" href={heroCta.href} as={Link} />
              </div>
            )}
          </div>
        </div>

        {/* profile readiness as a row of ticked squares */}
        <div
          className="px-4 py-3"
          style={{ background: PAPER, border: `1px solid ${RULE}`, borderRadius: 12, transform: "rotate(0.5deg)" }}
        >
          <p style={{ ...mono, fontSize: 11, letterSpacing: "0.08em", color: INK2, textTransform: "uppercase" }}>
            Profile · {totalDone}/{totalFields}
          </p>
          <div className="mt-2 flex gap-1.5">
            {Array.from({ length: totalFields }).map((_, i) => (
              <CheckBox key={i} done={i < totalDone} />
            ))}
          </div>
          <p className="mt-2">
            {ready ? (
              <HandNote size={19}>ready to apply!</HandNote>
            ) : (
              <span style={{ fontSize: 13.5, color: INK2 }}>
                next: add {nextNeededLabel ?? "your details"}
              </span>
            )}
          </p>
        </div>
      </header>

      {/* sticky note: the one next move */}
      {(pendingOffers.length > 0 || nextRound || nearest) && (
        <section className="pp-rise pp-rise-1 mt-8 max-w-xl">
          <div
            className="relative px-5 pb-5 pt-6"
            style={{
              background: STICKY,
              borderRadius: 4,
              transform: "rotate(-0.6deg)",
              boxShadow: "0 3px 10px rgba(35,32,27,0.12)",
            }}
          >
            {/* tape strip */}
            <span
              aria-hidden
              className="absolute left-1/2"
              style={{
                top: -9,
                width: 84,
                height: 20,
                background: "rgba(240,230,200,0.85)",
                border: "1px solid rgba(216,203,168,0.6)",
                transform: "translateX(-50%) rotate(-1.5deg)",
              }}
            />
            <span className="absolute" style={{ top: 8, right: 14 }}>
              <HandNote color={AMBER} size={20} rotate={2}>
                do this first!
              </HandNote>
            </span>

            {pendingOffers.length > 0 ? (
              <>
                <h2 style={{ ...serif, fontSize: 21, fontWeight: 600 }}>
                  An offer from {pendingOffers[0].drive.company}
                </h2>
                <p className="mt-1" style={{ fontSize: 15, lineHeight: 1.6 }}>
                  {pendingOffers[0].drive.role_title} · respond by {pendingOffers[0].expires_ist}. Read it
                  slowly — this is the moment everything pointed to.
                </p>
                <div className="mt-3">
                  <Button label="See your offer" variant="primary" size="sm" href="/student/offers" as={Link} />
                </div>
              </>
            ) : nextRound ? (
              <>
                <h2 style={{ ...serif, fontSize: 21, fontWeight: 600 }}>
                  {nextRound.next_round!.name} at {nextRound.drive.company}
                </h2>
                <p className="mt-1" style={{ fontSize: 15, lineHeight: 1.6 }}>
                  {nextRound.next_round!.scheduled_at_ist ?? "Date coming soon"} · {nextRound.drive.role_title}.
                  Confirm you're coming, then prep like it's the only round.
                </p>
                <div className="mt-3">
                  <Button
                    label="I'll be there"
                    variant="primary"
                    size="sm"
                    onClick={() => onConfirm(nextRound.id, nextRound.next_round!.id)}
                  />
                </div>
              </>
            ) : nearest ? (
              <>
                <h2 style={{ ...serif, fontSize: 21, fontWeight: 600 }}>
                  {nearest.role_title} at {nearest.company.name}
                </h2>
                <p className="mt-1" style={{ fontSize: 15, lineHeight: 1.6 }}>
                  Closes {nearest.deadline_ist} ({nearest.time_left}).{" "}
                  {nearest.match.total > 0
                    ? `You match ${nearest.match.matched} of ${nearest.match.total} listed skills.`
                    : "No skill list to match — your profile speaks for itself."}{" "}
                  Apply first, prep after.
                </p>
                <div className="mt-3">
                  <Button label={`Apply to ${nearest.company.name}`} variant="primary" size="sm" href={`/student/drives/${nearest.id}`} as={Link} />
                </div>
              </>
            ) : null}
          </div>
        </section>
      )}

      {/* journey path */}
      <section
        className="pp-rise pp-rise-2 mt-8 px-5 py-5 sm:px-6"
        style={{ background: PAPER, border: `1px solid ${RULE}`, borderRadius: 14 }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ ...serif, fontSize: 20, fontWeight: 600 }}>Your placement journey</h2>
          <span style={{ ...mono, fontSize: 12, color: INK2 }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </span>
        </div>
        <div className="mt-5 px-1">
          <JourneyPath stages={stages} />
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
        {/* drives as notebook entries */}
        <section className="pp-rise pp-rise-3 min-w-0">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 style={{ ...serif, fontSize: 22, fontWeight: 600 }}>Drives worth your time</h2>
            {nearestHours !== null && nearestHours <= 72 && (
              <HandNote color={AMBER} size={19}>
                closes soon — don't sleep on it
              </HandNote>
            )}
          </div>

          {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 ? (
            <div className="mt-4 px-4 py-4" style={{ border: `1.5px dashed ${RULE_DARK}`, borderRadius: 12 }}>
              <p style={{ ...serif, fontSize: 17, fontWeight: 600 }}>A quiet day. That's fine.</p>
              <p className="mt-1" style={{ fontSize: 14.5, color: INK2, lineHeight: 1.6 }}>
                Seasons have quiet days. New drives land here the moment your placement cell publishes
                them — meanwhile, one small prep session keeps you sharp.
              </p>
            </div>
          ) : (
            <div className="mt-2">
              {pendingOffers.map((o) => (
                <Link key={o.id} href="/student/offers" className="block py-4" style={{ borderBottom: `1.5px dashed ${RULE}` }}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p style={{ ...serif, fontSize: 19, fontWeight: 600 }}>
                        {o.drive.company} <span style={{ color: INK2, fontWeight: 400 }}>— offer</span>
                      </p>
                      <p className="mt-0.5" style={{ fontSize: 14, color: INK2 }}>
                        {o.drive.role_title} · respond by {o.expires_ist}
                      </p>
                    </div>
                    <span className="flex items-center gap-1.5">
                      <CircledCheck />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: FOREST }}>offer</span>
                    </span>
                  </div>
                </Link>
              ))}

              {roundApps.map((a) => {
                const round = a.next_round!;
                const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                return (
                  <div key={a.id} className="py-4" style={{ borderBottom: `1.5px dashed ${RULE}` }}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p style={{ ...serif, fontSize: 19, fontWeight: 600 }}>
                          {a.drive.company} <span style={{ color: INK2, fontWeight: 400 }}>— {round.name}</span>
                        </p>
                        <p className="mt-0.5" style={{ fontSize: 14, color: INK2 }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <span className="flex items-center gap-1.5">
                          <CircledCheck />
                          <span style={{ fontSize: 13.5, fontWeight: 600, color: FOREST }}>you're in</span>
                        </span>
                      ) : (
                        <Button label="I'll be there" size="sm" variant="primary" onClick={() => onConfirm(a.id, round.id)} />
                      )}
                    </div>
                  </div>
                );
              })}

              {eligibleDrives.slice(0, 3).map((d: DriveSummary) => {
                const hours = hoursLeft(d.time_left);
                const urgent = hours !== null && hours <= 72;
                return (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="block py-4" style={{ borderBottom: `1.5px dashed ${RULE}` }}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p style={{ ...serif, fontSize: 19, fontWeight: 600 }}>
                          {d.company.name} <span style={{ color: INK2, fontWeight: 400 }}>— {d.role_title}</span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                          <SkillCircles matched={d.match.matched} total={d.match.total} />
                          <span style={{ ...mono, fontSize: 12.5, color: INK2 }}>by {d.deadline_ist}</span>
                          {urgent && <HandNote color={AMBER} size={18}>{d.time_left}!</HandNote>}
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <CircledCheck />
                        <span style={{ fontSize: 13.5, fontWeight: 600, color: FOREST }}>eligible</span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-4">
            <Button label="See all company drives" variant="secondary" href="/student/drives" as={Link} />
          </div>
        </section>

        {/* right rail */}
        <div className="min-w-0 space-y-6">
          {/* today's small win: torn-paper checklist */}
          <section
            className="pp-rise pp-rise-4 px-5 py-4"
            style={{
              background: PAPER,
              border: `1.5px dashed ${RULE_DARK}`,
              borderRadius: 6,
              transform: "rotate(0.4deg)",
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 style={{ ...serif, fontSize: 18, fontWeight: 600 }}>Today's small win</h3>
              <HandNote size={18} rotate={-3}>30 min, that's all</HandNote>
            </div>
            {prepare ? (
              <>
                <div className="mt-3 space-y-2.5">
                  {[
                    `${prepare.skill} basics — one focused session`,
                    `Re-read the ${prepare.company} role, note 2 questions`,
                    "One mock answer out loud, phone timer on",
                  ].map((step) => (
                    <p key={step} className="flex items-start gap-2.5" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
                      <span className="mt-0.5">
                        <CheckBox done={false} />
                      </span>
                      {step}
                    </p>
                  ))}
                </div>
                <p className="mt-3" style={{ fontSize: 13.5, color: INK2, lineHeight: 1.55 }}>
                  {prepare.company} lists {prepare.skill}; your profile doesn't yet. One session closes
                  that gap.
                </p>
              </>
            ) : (
              <p className="mt-2" style={{ fontSize: 14.5, color: INK2, lineHeight: 1.6 }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button label="Open prepare" variant="primary" size="sm" href="/student/prepare" as={Link} />
              <Button label="Mock interview" variant="ghost" size="sm" href="/student/mock-interview" as={Link} />
            </div>
          </section>

          {/* applications, briefly */}
          <section
            className="pp-rise pp-rise-4 px-5 py-4"
            style={{ background: PAPER, border: `1px solid ${RULE}`, borderRadius: 12 }}
          >
            <h3 style={{ ...serif, fontSize: 18, fontWeight: 600 }}>Applications</h3>
            {applications.length === 0 ? (
              <>
                <p className="mt-2" style={{ fontSize: 14.5, color: INK2, lineHeight: 1.6 }}>
                  Nothing applied yet. Your first application is the hardest click — after that, it gets
                  easier.
                </p>
                <p className="mt-2">
                  <HandNote size={19}>go on, pick one ↑</HandNote>
                </p>
              </>
            ) : (
              <div className="mt-2">
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="block py-2.5" style={{ borderBottom: `1.5px dashed ${RULE}` }}>
                    <p style={{ ...serif, fontSize: 16, fontWeight: 600 }}>{a.drive.company}</p>
                    <p style={{ fontSize: 13.5, color: INK2 }}>
                      {statusWords[a.status] ?? a.status}
                      {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button label="View all applications" variant="ghost" size="sm" href="/student/applications" as={Link} />
            </div>
          </section>
        </div>
      </div>

      <p className="mt-10 text-center">
        <HandNote size={21} rotate={-1.5}>you've got this — one move at a time</HandNote>
      </p>
    </div>
  );
}
