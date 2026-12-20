// console style home: precision tool — mono data, hairlines, one disciplined accent
"use client";

import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const MONO = "[font-family:var(--font-mono)]";
const LABEL =
  "text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-secondary)]";

// "3 days left" -> rough hours for dot color
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

function Dot({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="inline-block h-2 w-2 shrink-0 rounded-full"
      style={{ background: color }}
    />
  );
}

function SectionLabel({ children, count }: { children: string; count?: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={LABEL}>{children}</span>
      {count !== undefined && (
        <span className={`${MONO} text-[11px] text-[var(--color-text-secondary)]`}>
          · {count}
        </span>
      )}
    </div>
  );
}

function driveDot(d: DriveSummary) {
  const hours = hoursLeft(d.time_left);
  if (hours !== null && hours < 48) return "var(--color-error)";
  if (hours !== null && hours <= 24 * 7) return "var(--color-warning)";
  return "var(--color-success)";
}

function timeLeftClass(d: DriveSummary) {
  const hours = hoursLeft(d.time_left);
  if (hours !== null && hours < 48) return "text-[var(--color-text-error)]";
  if (hours !== null && hours <= 24 * 7) return "text-[var(--color-text-warning)]";
  return "text-[var(--color-text-secondary)]";
}

export function HomeConsole(p: HomeViewProps) {
  const {
    firstName, greeting, seniorLine, heroCta, ready,
    totalDone, totalFields, neededDone, neededTotal, nextNeededLabel,
    stages, stats, pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const nextMovesCount =
    pendingOffers.length + roundApps.length + Math.min(eligibleDrives.length, 4);

  const statItems: { label: string; value: string; accent?: boolean }[] = [
    { label: "Applied", value: String(stats.applied).padStart(2, "0") },
    { label: "In rounds", value: String(stats.inRounds).padStart(2, "0") },
    {
      label: "Offers",
      value: String(stats.offers).padStart(2, "0"),
      accent: stats.offers > 0,
    },
    { label: "Profile", value: `${totalDone}/${totalFields}` },
  ];

  return (
    <div className="pp-rise [font-family:var(--font-public)] text-[15px] text-[var(--color-text-primary)]">
      {/* header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-[260px] flex-1">
          <p className={LABEL}>{greeting}</p>
          <h1 className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.01em]">
            {firstName}, here is where things stand.
          </h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
            {seniorLine}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className={`${MONO} hidden items-center gap-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-[11px] text-[var(--color-text-secondary)] sm:inline-flex`}
          >
            <kbd>⌘</kbd>
            <kbd>K</kbd>
          </span>
          {heroCta && (
            <Button label={heroCta.label} variant="primary" size="sm" href={heroCta.href} as={Link} />
          )}
        </div>
      </header>

      {/* stat strip */}
      <div className="mt-6 grid grid-cols-2 border-y border-[var(--color-border)] sm:grid-cols-4">
        {statItems.map((s, i) => (
          <div
            key={s.label}
            className={`px-4 py-3 ${i > 0 ? "border-l border-[var(--color-border)]" : ""} ${i === 2 ? "max-sm:border-l-0 max-sm:border-t max-sm:border-[var(--color-border)]" : ""} ${i === 3 ? "max-sm:border-t max-sm:border-[var(--color-border)]" : ""}`}
          >
            <div
              className={`${MONO} text-[15px] font-semibold leading-none ${s.accent ? "text-[var(--color-text-accent)]" : ""}`}
            >
              {s.value}
            </div>
            <div className={`${LABEL} mt-1.5`}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* journey segments */}
      <section className="mt-6">
        <div className="flex items-baseline justify-between gap-2">
          <SectionLabel>Placement journey</SectionLabel>
          <span className={`${MONO} text-[11px] text-[var(--color-text-secondary)]`}>
            {ready ? "READY TO APPLY" : `${neededDone}/${neededTotal} NEEDED`}
          </span>
        </div>
        <div className="mt-3 flex gap-1.5">
          {stages.map((stage) => (
            <div key={stage.label} className="min-w-0 flex-1">
              <div
                aria-hidden
                className="h-[3px] rounded-full"
                style={{
                  background:
                    stage.state === "done"
                      ? "var(--color-text-primary)"
                      : stage.state === "current"
                        ? "var(--color-accent)"
                        : "var(--color-border-emphasized)",
                }}
              />
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span
                  className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${stage.state === "todo" ? "text-[var(--color-text-secondary)]" : ""}`}
                >
                  {stage.label}
                </span>
                <span className={`${MONO} text-[11px] text-[var(--color-text-secondary)]`}>
                  {stage.detail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
        {/* next moves */}
        <section className="min-w-0">
          <SectionLabel count={nextMovesCount}>Next moves</SectionLabel>
          <div className="mt-3 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)]">
            {nextMovesCount === 0 ? (
              <p className="px-4 py-4 text-[13px] text-[var(--color-text-secondary)]">
                Nothing waiting on you. New deadlines, rounds and offers will
                appear here first.
              </p>
            ) : (
              <div className="divide-y divide-[var(--color-border)]">
                {pendingOffers.map((o) => (
                  <Link
                    key={o.id}
                    href="/student/offers"
                    className="flex items-center gap-3 px-4 py-3 transition-colors duration-[120ms] hover:bg-[var(--color-background-muted)]"
                  >
                    <Dot color="var(--color-success)" />
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      <span className="font-semibold">{o.drive.company}</span>
                      <span className="text-[var(--color-text-secondary)]">
                        {" "}— offer, {o.drive.role_title}
                      </span>
                    </span>
                    <span className={`${MONO} shrink-0 text-[12px] text-[var(--color-text-secondary)]`}>
                      {o.expires_ist}
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-success)]">
                      Respond
                    </span>
                  </Link>
                ))}

                {roundApps.map((a) => {
                  const round = a.next_round!;
                  const confirmed =
                    round.attendance_confirmed || confirmedRounds.has(round.id);
                  return (
                    <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                      <Dot color={confirmed ? "var(--color-success)" : "var(--color-warning)"} />
                      <span className="min-w-0 flex-1 truncate text-[13px]">
                        <span className="font-semibold">{a.drive.company}</span>
                        <span className="text-[var(--color-text-secondary)]">
                          {" "}— {round.name}
                        </span>
                      </span>
                      <span className={`${MONO} hidden shrink-0 text-[12px] text-[var(--color-text-secondary)] md:block`}>
                        {round.scheduled_at_ist ?? "Date TBA"}
                      </span>
                      {confirmed ? (
                        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-success)]">
                          Confirmed
                        </span>
                      ) : (
                        <Button
                          label="Confirm"
                          size="sm"
                          variant="primary"
                          onClick={() => onConfirm(a.id, round.id)}
                        />
                      )}
                    </div>
                  );
                })}

                {eligibleDrives.slice(0, 4).map((d) => (
                  <Link
                    key={d.id}
                    href={`/student/drives/${d.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors duration-[120ms] hover:bg-[var(--color-background-muted)]"
                  >
                    <Dot color={driveDot(d)} />
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      <span className="font-semibold">{d.company.name}</span>
                      <span className="text-[var(--color-text-secondary)]">
                        {" "}— {d.role_title}
                      </span>
                    </span>
                    {d.match.total > 0 && (
                      <span className={`${MONO} hidden shrink-0 text-[12px] text-[var(--color-text-secondary)] md:block`}>
                        {d.match.matched}/{d.match.total}
                      </span>
                    )}
                    <span className={`${MONO} hidden shrink-0 text-[12px] text-[var(--color-text-secondary)] sm:block`}>
                      {d.deadline_ist}
                    </span>
                    <span className={`${MONO} shrink-0 text-[12px] font-medium ${timeLeftClass(d)}`}>
                      {d.time_left.replace(" left", "")}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="mt-3">
            <Link
              href="/student/drives"
              className="text-[13px] font-medium text-[var(--color-text-accent)] hover:underline"
            >
              All drives →
            </Link>
          </div>
        </section>

        {/* right column */}
        <div className="min-w-0 space-y-8">
          <section>
            <SectionLabel count={applications.length}>Applications</SectionLabel>
            <div className="mt-3 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)]">
              {applications.length === 0 ? (
                <p className="px-4 py-4 text-[13px] text-[var(--color-text-secondary)]">
                  No applications yet.{" "}
                  <Link href="/student/drives" className="font-medium text-[var(--color-text-accent)] hover:underline">
                    Browse drives
                  </Link>
                </p>
              ) : (
                <div className="divide-y divide-[var(--color-border)]">
                  {applications.slice(0, 4).map((a) => (
                    <Link
                      key={a.id}
                      href={`/student/applications/${a.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors duration-[120ms] hover:bg-[var(--color-background-muted)]"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold">
                          {a.drive.company}
                        </span>
                        <span className={`${MONO} block truncate text-[11px] text-[var(--color-text-secondary)]`}>
                          {a.next_round ? `NEXT · ${a.next_round.name}` : a.drive.role_title}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-secondary)]">
                        {statusWords[a.status] ?? a.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section>
            <SectionLabel>Prepare</SectionLabel>
            <div className="mt-3 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)]">
              <Link
                href={prepare ? "/student/prepare" : "/student/mock-interview"}
                className="flex items-center gap-3 px-4 py-3 transition-colors duration-[120ms] hover:bg-[var(--color-background-muted)]"
              >
                <span className={`${MONO} shrink-0 rounded border border-[var(--color-border)] px-1.5 py-0.5 text-[11px] font-medium`}>
                  30 MIN
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px]">
                  {prepare ? (
                    <>
                      <span className="font-semibold">{prepare.skill} basics</span>
                      <span className="text-[var(--color-text-secondary)]">
                        {" "}— listed by {prepare.company}, not on your profile
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold">Mock interview</span>
                      <span className="text-[var(--color-text-secondary)]">
                        {" "}— your skills cover your eligible drives
                      </span>
                    </>
                  )}
                </span>
                <span aria-hidden className="shrink-0 text-[var(--color-text-secondary)]">→</span>
              </Link>
            </div>
          </section>

          <section>
            <SectionLabel>Profile</SectionLabel>
            <div className="mt-3 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)]">
              <Link
                href="/student/profile"
                className="flex items-center gap-3 px-4 py-3 transition-colors duration-[120ms] hover:bg-[var(--color-background-muted)]"
              >
                <span className={`${MONO} shrink-0 text-[13px] font-semibold`}>
                  {neededDone}/{neededTotal}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--color-text-secondary)]">
                  {ready
                    ? "Everything needed to apply is complete"
                    : `Next: add ${nextNeededLabel ?? "your details"}`}
                </span>
                <span
                  className={`shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] ${ready ? "text-[var(--color-text-success)]" : "text-[var(--color-text-warning)]"}`}
                >
                  {ready ? "Ready" : "Incomplete"}
                </span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
