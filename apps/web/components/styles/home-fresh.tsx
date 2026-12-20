// fresh style home: midnight hero, readiness ring, journey track
"use client";

import Link from "next/link";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { CompanyTile, JourneyTrack, ReadinessRing, SkillDots } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// deadline urgency in plain words
function urgencyChip(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const isHours = drive.time_left.includes("hour");
  const totalHours = isHours ? hours : hours * 24;
  if (totalHours <= 48) return { label: drive.time_left, variant: "error" as const };
  if (totalHours <= 24 * 7) return { label: drive.time_left, variant: "warning" as const };
  return { label: drive.time_left, variant: "neutral" as const };
}

export function HomeFresh(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  return (
    <div>
      {/* hero: midnight panel, sunrise glow, readiness ring */}
      <section
        className="pp-rise relative overflow-hidden rounded-3xl p-6 sm:p-8"
        style={{
          background:
            "radial-gradient(560px 300px at 88% -40px, rgba(255,122,26,0.32), transparent 65%), #141B34",
        }}
      >
        <div className="flex flex-wrap items-center gap-8">
          <div className="min-w-[260px] flex-1">
            <p className="text-sm font-semibold uppercase tracking-widest" style={{ color: "#FFB37A" }}>
              {greeting}, {firstName}
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl" style={{ color: "#FFFFFF" }}>
{headline}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed" style={{ color: "#C7CEE2" }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div className="mt-5">
                <Button label={heroCta.label} variant="primary" href={heroCta.href} as={Link} />
              </div>
            )}
          </div>
          <div className="flex flex-col items-center gap-2">
            <ReadinessRing done={totalDone} total={totalFields} ready={ready} />
            <p className="text-xs" style={{ color: "#A7B0C4" }}>
              {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
            </p>
          </div>
        </div>
      </section>

      {/* journey track */}
      <section className="pp-rise pp-rise-1 mt-6">
        <Card padding={5}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Heading level={2}>Your placement journey</Heading>
            <Text type="supporting" color="secondary">
              {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
            </Text>
          </div>
          <div className="mt-5">
            <JourneyTrack stages={stages} />
          </div>
        </Card>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          {/* next moves */}
          <section className="pp-rise pp-rise-2">
            <Heading level={2}>Your next moves</Heading>
            <div className="mt-3 space-y-3">
              {pendingOffers.map((o) => (
                <Link key={o.id} href="/student/offers" className="block">
                  <Card padding={4}>
                    <div className="pp-lift flex items-center gap-4">
                      <CompanyTile name={o.drive.company} />
                      <div className="min-w-0 flex-1">
                        <Text weight="semibold" display="block">
                          Offer from {o.drive.company} — {o.drive.role_title}
                        </Text>
                        <Text type="supporting" color="secondary" display="block">
                          Respond by {o.expires_ist}. Take your time, read every line.
                        </Text>
                      </div>
                      <Badge variant="success" label="Offer" />
                    </div>
                  </Card>
                </Link>
              ))}

              {roundApps.map((a) => {
                const round = a.next_round!;
                const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                return (
                  <Card key={a.id} padding={4}>
                    <div className="flex flex-wrap items-center gap-4">
                      <CompanyTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <Text weight="semibold" display="block">
                          {round.name} — {a.drive.company}
                        </Text>
                        <Text type="supporting" color="secondary" display="block">
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </Text>
                      </div>
                      {confirmed ? (
                        <Badge variant="success" label="You're confirmed" />
                      ) : (
                        <Button
                          label="I'll be there"
                          size="sm"
                          variant="primary"
                          onClick={() => onConfirm(a.id, round.id)}
                        />
                      )}
                    </div>
                  </Card>
                );
              })}

              {eligibleDrives.slice(0, 3).map((d) => {
                const chip = urgencyChip(d);
                return (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
                    <Card padding={4}>
                      <div className="pp-lift flex items-center gap-4">
                        <CompanyTile name={d.company.name} />
                        <div className="min-w-0 flex-1">
                          <Text weight="semibold" display="block">
                            {d.role_title} — {d.company.name}
                          </Text>
                          <div className="mt-1 flex flex-wrap items-center gap-3">
                            <SkillDots matched={d.match.matched} total={d.match.total} />
                            <Text type="supporting" color="secondary">
                              Apply by {d.deadline_ist}
                            </Text>
                          </div>
                        </div>
                        <Badge variant={chip.variant} label={chip.label} />
                      </div>
                    </Card>
                  </Link>
                );
              })}

              {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                <Card variant="muted" padding={4}>
                  <Text weight="semibold" display="block">
                    A quiet day. That's fine — seasons have quiet days.
                  </Text>
                  <Text type="supporting" color="secondary" display="block">
                    New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                  </Text>
                </Card>
              )}
            </div>
            <div className="mt-4">
              <Button label="See all company drives" variant="secondary" href="/student/drives" as={Link} />
            </div>
          </section>
        </div>

        {/* right rail */}
        <div className="min-w-0 space-y-6">
          <section className="pp-rise pp-rise-3">
            <Card padding={5}>
              <Heading level={3}>Applications at a glance</Heading>
              {applications.length === 0 ? (
                <Text type="supporting" color="secondary" display="block">
                  Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
                </Text>
              ) : (
                <div className="mt-3 space-y-3">
                  {applications.slice(0, 3).map((a) => (
                    <Link key={a.id} href={`/student/applications/${a.id}`} className="block">
                      <div className="flex items-center gap-3">
                        <CompanyTile name={a.drive.company} size={36} />
                        <div className="min-w-0 flex-1">
                          <Text weight="semibold" display="block">
                            {a.drive.company}
                          </Text>
                          <Text type="supporting" color="secondary" display="block">
                            {statusWords[a.status] ?? a.status}
                            {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                          </Text>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Button label="View all applications" variant="ghost" size="sm" href="/student/applications" as={Link} />
              </div>
            </Card>
          </section>

          <section className="pp-rise pp-rise-4">
            <Card variant="muted" padding={5}>
              <Heading level={3}>Today's small win</Heading>
              {prepare ? (
                <>
                  <Text weight="semibold" display="block">
                    30 minutes of {prepare.skill} basics
                  </Text>
                  <Text type="supporting" color="secondary" display="block">
                    {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                  </Text>
                </>
              ) : (
                <Text type="supporting" color="secondary" display="block">
                  Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
                </Text>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button label="Open prepare" variant="primary" size="sm" href="/student/prepare" as={Link} />
                <Button label="Mock interview" variant="ghost" size="sm" href="/student/mock-interview" as={Link} />
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
