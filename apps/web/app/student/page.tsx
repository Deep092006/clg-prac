// student home: a senior's morning brief — where you stand, your next move, your journey
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ApplicationSummary, DriveSummary, Offer } from "@/lib/types";
import {
  CompanyTile,
  JourneyTrack,
  ReadinessRing,
  SkillDots,
  JourneyStage,
} from "@/components/vibe";

interface Home {
  ready_to_apply: boolean;
  missing_fields: string[];
  has_active_resume: boolean;
  application_counts: Record<string, number>;
  upcoming_deadlines: {
    id: string;
    title: string;
    role_title: string;
    deadline_ist: string;
    time_left: string;
  }[];
}

interface Profile {
  skills: { id: string; name: string }[];
}

const neededFields: { key: string; label: string }[] = [
  { key: "roll_number", label: "roll number" },
  { key: "department", label: "department" },
  { key: "batch", label: "batch" },
  { key: "cgpa", label: "CGPA" },
  { key: "tenth_percent", label: "10th marks" },
  { key: "twelfth_percent", label: "12th marks" },
  { key: "resume", label: "resume" },
];

const optionalFields: { key: string; label: string }[] = [
  { key: "phone", label: "phone number" },
  { key: "skills", label: "skills" },
];

const statusWords: Record<string, string> = {
  APPLIED: "Under review",
  SHORTLISTED: "Shortlisted",
  IN_ROUNDS: "In rounds",
  OFFERED: "Offer received",
  ACCEPTED: "Offer accepted",
  DECLINED: "Offer declined",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

// greeting by ist time of day
function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// deadline urgency in plain words
function urgencyChip(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const isHours = drive.time_left.includes("hour");
  const totalHours = isHours ? hours : hours * 24;
  if (totalHours <= 48) return { label: drive.time_left, variant: "error" as const };
  if (totalHours <= 24 * 7) return { label: drive.time_left, variant: "warning" as const };
  return { label: drive.time_left, variant: "neutral" as const };
}

export default function StudentHome() {
  const { user } = useAuth();
  const [home, setHome] = useState<Home | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [confirmedRounds, setConfirmedRounds] = useState<Set<string>>(new Set());

  useEffect(() => {
    get<Home>("/student/home").then(setHome).catch(() => {});
    get<DriveSummary[]>("/student/drives").then(setDrives).catch(() => {});
    get<ApplicationSummary[]>("/student/applications").then(setApplications).catch(() => {});
    get<Offer[]>("/student/offers").then(setOffers).catch(() => {});
    get<Profile>("/student/profile").then(setProfile).catch(() => {});
  }, []);

  if (!home) {
    return (
      <div className="space-y-4">
        <Skeleton height={190} />
        <Skeleton height={110} />
        <Skeleton height={220} />
      </div>
    );
  }

  const appliedDriveIds = new Set(applications.map((a) => a.drive.id));
  const eligibleDrives = drives.filter((d) => d.eligible && !appliedDriveIds.has(d.id));
  const pendingOffers = offers.filter((o) => o.status === "ISSUED");
  const acceptedOffers = offers.filter((o) => o.status === "ACCEPTED");
  const roundApps = applications.filter((a) => a.next_round !== null);
  const inRounds = applications.filter((a) => a.status === "IN_ROUNDS" || a.status === "SHORTLISTED");
  const mySkillIds = new Set((profile?.skills ?? []).map((s) => s.id));

  const missing = new Set(home.missing_fields);
  if (mySkillIds.size === 0) missing.add("skills");
  const neededDone = neededFields.filter((f) => !missing.has(f.key)).length;
  const optionalDone = optionalFields.filter((f) => !missing.has(f.key)).length;
  const totalDone = neededDone + optionalDone;
  const totalFields = neededFields.length + optionalFields.length;
  const nextNeeded = neededFields.find((f) => missing.has(f.key));

  async function confirmAttendance(applicationId: string, roundId: string) {
    await post(`/student/applications/${applicationId}/confirm-attendance`, {
      round_id: roundId,
    }).catch(() => {});
    setConfirmedRounds((prev) => new Set(prev).add(roundId));
  }

  // the senior line: the one thing that matters most right now
  const nearest = eligibleDrives[0];
  let seniorLine = "No drives need you today. Use the quiet to sharpen one skill — future you says thanks.";
  let heroCta: { label: string; href: string } | null = {
    label: "Open prepare",
    href: "/student/prepare",
  };
  if (acceptedOffers.length > 0) {
    seniorLine = `You accepted ${acceptedOffers[0].drive.company}. The hard part is done — now it's paperwork, prep, and telling people the good news.`;
    heroCta = { label: "See your offer", href: "/student/offers" };
  } else if (pendingOffers.length > 0) {
    seniorLine = `You have an offer from ${pendingOffers[0].drive.company}. Read it slowly, then decide — this is the moment everything pointed to.`;
    heroCta = { label: "See your offer", href: "/student/offers" };
  } else if (roundApps.length > 0) {
    const a = roundApps[0];
    seniorLine = `Your ${a.next_round!.name} at ${a.drive.company} is next. Confirm you're coming, then prep like it's the only round.`;
    heroCta = { label: "Open application", href: `/student/applications/${a.id}` };
  } else if (!home.ready_to_apply && nextNeeded) {
    seniorLine = `One thing stands between you and applying: your ${nextNeeded.label}. Two minutes, and every drive opens up.`;
    heroCta = { label: `Add ${nextNeeded.label}`, href: "/student/profile" };
  } else if (nearest) {
    seniorLine = nearest.match.total > 0
      ? `${nearest.company.name} closes in ${nearest.time_left.replace(" left", "")}. Your profile matches ${nearest.match.matched} of ${nearest.match.total} listed skills — you're ready. Apply first, prep after.`
      : `${nearest.company.name} closes in ${nearest.time_left.replace(" left", "")}. No skill list to match — your profile speaks for itself. Apply first, prep after.`;
    heroCta = { label: `Apply to ${nearest.company.name}`, href: `/student/drives/${nearest.id}` };
  }

  // journey stages from real data (an offer implies the earlier stages happened)
  const hasOffer = offers.length > 0;
  const stages: JourneyStage[] = [
    {
      label: "Profile ready",
      detail: home.ready_to_apply ? "Complete" : `${neededDone} of ${neededFields.length} needed`,
      state: home.ready_to_apply ? "done" : "current",
    },
    {
      label: "Applied",
      detail: applications.length === 0 ? (hasOffer ? "Done" : "Not yet") : `${applications.length} application${applications.length > 1 ? "s" : ""}`,
      state: applications.length > 0 || hasOffer ? "done" : home.ready_to_apply ? "current" : "todo",
    },
    {
      label: "In rounds",
      detail: inRounds.length === 0 ? (hasOffer ? "Cleared" : "Ahead of you") : `${inRounds.length} live`,
      state: inRounds.length > 0 ? "current" : hasOffer ? "done" : "todo",
    },
    {
      label: "Offer",
      detail: acceptedOffers.length > 0 ? "Accepted — placed" : pendingOffers.length > 0 ? "Waiting on you" : "The goal",
      state: acceptedOffers.length > 0 ? "done" : pendingOffers.length > 0 ? "current" : "todo",
    },
  ];

  // prepare suggestion: first missing skill on the nearest eligible drive
  let prepare: { skill: string; company: string } | null = null;
  for (const d of eligibleDrives) {
    const miss = d.skills.find((s) => !mySkillIds.has(s.id));
    if (miss) {
      prepare = { skill: miss.name, company: d.company.name };
      break;
    }
  }

  const firstName = user?.full_name.split(" ")[0] ?? "there";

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
              {greeting()}, {firstName}
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl" style={{ color: "#FFFFFF" }}>
              {acceptedOffers.length > 0
                ? "You're placed. Now enjoy the view."
                : pendingOffers.length > 0
                  ? "An offer is waiting for you."
                  : "Your placement season, one move at a time."}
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
            <ReadinessRing done={totalDone} total={totalFields} ready={home.ready_to_apply} />
            <p className="text-xs" style={{ color: "#A7B0C4" }}>
              {home.ready_to_apply ? "Ready to apply" : `Next: add ${nextNeeded?.label ?? "your details"}`}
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
              {applications.length} applied · {inRounds.length} in rounds · {offers.length} offer{offers.length === 1 ? "" : "s"}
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
                          onClick={() => confirmAttendance(a.id, round.id)}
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
