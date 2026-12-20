// student home: same layout, colors and words as the figma low-fi wireframe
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
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ApplicationSummary, DriveSummary, Offer } from "@/lib/types";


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

// fields a student must have before applying (exact counts, never a percentage)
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

// status in plain words, like the wireframe "Under review"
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

// two-letter tile like the wireframe logo placeholder
function initials(name: string) {
  const parts = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

// "23 Dec 2026, 10:55 pm IST" -> "23 Dec 2026"
function dateOnly(istText: string) {
  return istText.replace(/,\s*\d{1,2}:\d{2}\s*(am|pm)\s*IST$/i, "");
}

export default function StudentHome() {
  const { user } = useAuth();
  const [home, setHome] = useState<Home | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [confirmedRounds, setConfirmedRounds] = useState<Set<string>>(
    new Set(),
  );

  useEffect(() => {
    get<Home>("/student/home").then(setHome).catch(() => {});
    get<DriveSummary[]>("/student/drives").then(setDrives).catch(() => {});
    get<ApplicationSummary[]>("/student/applications")
      .then(setApplications)
      .catch(() => {});
    get<Offer[]>("/student/offers").then(setOffers).catch(() => {});
    get<Profile>("/student/profile").then(setProfile).catch(() => {});
  }, []);

  if (!home) {
    return (
      <div className="space-y-4">
        <Skeleton height={40} width="40%" />
        <Skeleton height={140} />
        <Skeleton height={220} />
      </div>
    );
  }

  const appliedDriveIds = new Set(applications.map((a) => a.drive.id));
  const eligibleDrives = drives.filter(
    (d) => d.eligible && !appliedDriveIds.has(d.id),
  );
  const notEligibleDrives = drives.filter(
    (d) => !d.eligible && !appliedDriveIds.has(d.id),
  );
  const pendingOffers = offers.filter((o) => o.status === "PENDING");
  const mySkillIds = new Set((profile?.skills ?? []).map((s) => s.id));

  // wireframe shows two eligible rows and one not-eligible row
  const driveRows = [
    ...eligibleDrives.slice(0, 2),
    ...notEligibleDrives.slice(0, 1),
  ];

  // applications with a round coming up
  const roundApps = applications.filter((a) => a.next_round !== null);

  async function confirmAttendance(applicationId: string, roundId: string) {
    await post(`/student/applications/${applicationId}/confirm-attendance`, {
      round_id: roundId,
    }).catch(() => {});
    setConfirmedRounds((prev) => new Set(prev).add(roundId));
  }

  // attention count: offers + nearest deadlines + upcoming rounds
  const attentionCount =
    pendingOffers.length +
    Math.min(eligibleDrives.length, 2) +
    roundApps.length;

  // prepare suggestion: first missing skill on the nearest eligible drive
  let prepare: { skill: string; company: string } | null = null;
  for (const d of eligibleDrives) {
    const missing = d.skills.find((s) => !mySkillIds.has(s.id));
    if (missing) {
      prepare = { skill: missing.name, company: d.company.name };
      break;
    }
  }

  // checklist counts
  const missing = new Set(home.missing_fields);
  if (mySkillIds.size === 0) missing.add("skills");
  const neededDone = neededFields.filter((f) => !missing.has(f.key)).length;
  const optionalDone = optionalFields.filter((f) => !missing.has(f.key)).length;
  const nextNeeded = neededFields.find((f) => missing.has(f.key));
  const latestApplication = applications[0];

  const todayIst = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date()).replace(", 20", " 20");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <Heading level={1}>Hi, {user?.full_name.split(" ")[0]}</Heading>
        <Text type="supporting" color="secondary">
          {todayIst} · IST
        </Text>
      </div>

      {/* needs your attention */}
      <Card variant="muted" padding={5}>
        <Heading level={2}>Needs your attention ({attentionCount})</Heading>
        {attentionCount === 0 ? (
          <Text type="supporting" color="secondary" display="block">
            Nothing waiting on you right now. New deadlines, rounds and offers
            will show up here first.
          </Text>
        ) : (
          <div className="mt-3 space-y-2">
            {pendingOffers.map((o) => (
              <Link key={o.id} href="/student/offers" className="block">
                <Card padding={3}>
                  <Text weight="semibold">
                    Offer — {o.drive.company}, {o.drive.role_title} · Respond
                    by {o.expires_ist}
                  </Text>
                </Card>
              </Link>
            ))}

            {eligibleDrives.slice(0, 2).map((d) => (
              <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
                <Card padding={3}>
                  <Text weight="semibold">
                    Deadline — {d.company.name}, {d.role_title} · Apply by{" "}
                    {d.deadline_ist}
                  </Text>
                </Card>
              </Link>
            ))}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed =
                round.attendance_confirmed || confirmedRounds.has(round.id);
              return (
                <Card key={a.id} padding={3}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Text weight="semibold">
                      Next round — {a.drive.company} {round.name}
                      {round.scheduled_at_ist
                        ? ` · ${round.scheduled_at_ist}`
                        : ""}
                    </Text>
                    {confirmed ? (
                      <Badge variant="success" label="Attendance confirmed" />
                    ) : (
                      <Button
                        label="Confirm attendance"
                        size="sm"
                        variant="primary"
                        onClick={() => confirmAttendance(a.id, round.id)}
                      />
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Card>

      {/* two columns: drives left, summaries right */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
        <section className="min-w-0">
          <Heading level={2}>Open drives you&apos;re eligible for</Heading>
          <Text type="supporting" color="secondary" display="block">
            Summary only — full details in Company drives
          </Text>

          {driveRows.length === 0 ? (
            <Text type="supporting" color="secondary" display="block">
              No open drives right now. New drives appear here as soon as your
              placement cell publishes them.
            </Text>
          ) : (
            <div className="mt-4 space-y-3">
              {driveRows.map((d) => (
                <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
                  <Card padding={4}>
                    <div className="flex items-center gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface2 font-bold">
                        {initials(d.company.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Text weight="semibold" display="block">
                          {d.role_title} — {d.company.name}
                        </Text>
                        <span className="mt-1 flex flex-wrap items-center gap-2">
                          {d.eligible ? (
                            <Badge variant="success" label="Eligible" />
                          ) : (
                            <Badge variant="error" label="Not eligible" />
                          )}
                          <Text type="supporting" color="secondary">
                            {d.eligible
                              ? `Apply by ${d.deadline_ist}`
                              : "Open the drive to see why"}
                          </Text>
                        </span>
                      </span>
                      {d.eligible && d.match.total > 0 && (
                        <Text weight="semibold">
                          {d.match.matched} of {d.match.total} skills
                        </Text>
                      )}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-4">
            <Button
              label="See all company drives"
              variant="secondary"
              href="/student/drives"
              as={Link}
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <Card padding={4}>
            <Heading level={3}>Your applications</Heading>
            {latestApplication ? (
              <>
                <Text weight="semibold" display="block">
                  {latestApplication.drive.company} —{" "}
                  {statusWords[latestApplication.status] ??
                    latestApplication.status}
                </Text>
                <Text type="supporting" color="secondary" display="block">
                  Next:{" "}
                  {latestApplication.who_acts_next === "You"
                    ? "waiting on you — respond to your offer."
                    : latestApplication.who_acts_next === "Nobody"
                      ? "nothing pending."
                      : `placement cell reviews after ${dateOnly(latestApplication.drive.deadline_ist)} deadline.`}
                </Text>
              </>
            ) : (
              <Text type="supporting" color="secondary" display="block">
                No applications yet. Eligible drives are a good start.
              </Text>
            )}
            <div className="mt-3">
              <Button
                label="View applications"
                variant="ghost"
                size="sm"
                href="/student/applications"
                as={Link}
              />
            </div>
          </Card>

          <Card variant="muted" padding={4}>
            <Heading level={3}>Prepare</Heading>
            {prepare ? (
              <>
                <Text weight="semibold" display="block">
                  Practise {prepare.skill} basics — about 30 minutes
                </Text>
                <Text type="supporting" color="secondary" display="block">
                  For your {prepare.company} drive. Why: listed for the drive,
                  not on your profile.
                </Text>
              </>
            ) : (
              <Text type="supporting" color="secondary" display="block">
                Your skills cover the drives you are eligible for. Keep them
                sharp.
              </Text>
            )}
            <div className="mt-3">
              <Button
                label="Open prepare"
                variant="ghost"
                size="sm"
                href="/student/prepare"
                as={Link}
              />
            </div>
          </Card>

          <Card padding={4}>
            <Heading level={3}>
              Profile checklist — {neededDone + optionalDone} of{" "}
              {neededFields.length + optionalFields.length} done
            </Heading>
            <div className="mt-3">
              <ProgressBar
                label="Profile completeness"
                value={neededDone + optionalDone}
                max={neededFields.length + optionalFields.length}
                variant={home.ready_to_apply ? "success" : "accent"}
              />
            </div>
            <Text weight="semibold" display="block">
              Needed to apply: {neededDone} of {neededFields.length} done
            </Text>
            <Text type="supporting" color="secondary" display="block">
              {nextNeeded
                ? `Next: add ${nextNeeded.label}.`
                : "Everything needed to apply is complete."}{" "}
              Optional: {optionalDone} of {optionalFields.length} done.
            </Text>
            <div className="mt-3">
              <Button
                label={home.ready_to_apply ? "View profile" : "Complete profile"}
                variant={home.ready_to_apply ? "ghost" : "primary"}
                size="sm"
                href="/student/profile"
                as={Link}
              />
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
