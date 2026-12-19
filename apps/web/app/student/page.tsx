// student home: same layout, colors and words as the figma low-fi wireframe
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Loading } from "@/components/ui";
import { ApplicationSummary, DriveSummary, Offer } from "@/lib/types";

// wireframe palette
const ink = "#212933";
const muted = "#616e80";
const line = "#8c99a8";
const panel = "#f5f7fa";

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

  if (!home) return <Loading />;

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
    <div style={{ color: ink }}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-[42px] font-bold leading-tight">
          Hi, {user?.full_name.split(" ")[0]}
        </h1>
        <p className="text-[18px]" style={{ color: muted }}>
          {todayIst} · IST
        </p>
      </div>

      {/* needs your attention */}
      <section
        className="mt-5 rounded-[16px] border-[1.5px] p-[26px]"
        style={{ background: panel, borderColor: line }}
      >
        <h2 className="text-[28px] font-bold">
          Needs your attention ({attentionCount})
        </h2>

        {attentionCount === 0 ? (
          <p className="mt-3 text-[18px]" style={{ color: muted }}>
            Nothing waiting on you right now. New deadlines, rounds and offers
            will show up here first.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {pendingOffers.map((o) => (
              <Link
                key={o.id}
                href="/student/offers"
                className="block rounded-[16px] border-[1.5px] bg-white px-5 py-2.5 sm:rounded-full text-[19px] font-bold transition-colors hover:border-[#212933]"
                style={{ borderColor: line }}
              >
                Offer — {o.drive.company}, {o.drive.role_title} · Respond by{" "}
                {o.expires_ist}
              </Link>
            ))}

            {eligibleDrives.slice(0, 2).map((d) => (
              <Link
                key={d.id}
                href={`/student/drives/${d.id}`}
                className="block rounded-[16px] border-[1.5px] bg-white px-5 py-2.5 sm:rounded-full text-[19px] font-bold transition-colors hover:border-[#212933]"
                style={{ borderColor: line }}
              >
                Deadline — {d.company.name}, {d.role_title} · Apply by{" "}
                {d.deadline_ist}
              </Link>
            ))}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed =
                round.attendance_confirmed || confirmedRounds.has(round.id);
              return (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center gap-x-2 rounded-[16px] border-[1.5px] bg-white px-5 py-2.5 sm:rounded-full text-[19px] font-bold"
                  style={{ borderColor: line }}
                >
                  <span>
                    Next round — {a.drive.company} {round.name}
                    {round.scheduled_at_ist
                      ? ` · ${round.scheduled_at_ist}`
                      : ""}
                  </span>
                  {confirmed ? (
                    <span style={{ color: muted }}>· Attendance confirmed ✓</span>
                  ) : (
                    <button
                      onClick={() => confirmAttendance(a.id, round.id)}
                      className="underline underline-offset-4"
                    >
                      · Confirm attendance
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* two columns: drives left, summaries right */}
      <div className="mt-9 grid gap-10 lg:grid-cols-[850fr_470fr]">
        <section className="min-w-0">
          <h2 className="text-[32px] font-bold leading-tight">
            Open drives you&apos;re eligible for
          </h2>
          <p className="mt-1 text-[18px]" style={{ color: muted }}>
            Summary only — full details in Company drives
          </p>

          {driveRows.length === 0 ? (
            <p className="mt-5 text-[18px]" style={{ color: muted }}>
              No open drives right now. New drives appear here as soon as your
              placement cell publishes them.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {driveRows.map((d) => (
                <Link
                  key={d.id}
                  href={`/student/drives/${d.id}`}
                  className="relative flex min-h-24 items-center gap-5 rounded-[16px] border-[1.5px] bg-white px-[18px] py-3 transition-colors hover:border-[#212933]"
                  style={{ borderColor: line }}
                >
                  <span
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] text-[20px] font-bold"
                    style={{ background: panel, borderColor: line }}
                  >
                    {initials(d.company.name)}
                  </span>
                  <span className="min-w-0 sm:pr-[110px]">
                    <span className="block text-[22px] font-bold leading-snug sm:truncate">
                      {d.role_title} — {d.company.name}
                    </span>
                    <span
                      className="block text-[17px] font-bold"
                      style={{ color: muted }}
                    >
                      {d.eligible
                        ? "✓ Eligible"
                        : "✕ Not eligible — see why in Company drives"}
                    </span>
                    <span
                      className="block text-[16px]"
                      style={{ color: muted }}
                    >
                      {d.eligible
                        ? `Apply by ${d.deadline_ist}`
                        : "No Apply button on Home"}
                    </span>
                    {d.eligible && d.match.total > 0 && (
                      <span className="block text-[16px] font-bold sm:hidden">
                        {d.match.matched} of {d.match.total} skills
                      </span>
                    )}
                  </span>
                  {d.eligible && d.match.total > 0 && (
                    <span className="absolute right-[18px] top-[14px] hidden text-[17px] font-bold sm:block">
                      {d.match.matched} of {d.match.total} skills
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}

          <Link
            href="/student/drives"
            className="mt-4 inline-block text-[20px] font-bold"
          >
            See all company drives →
          </Link>
        </section>

        <section className="min-w-0 space-y-6">
          <div
            className="rounded-[16px] border-[1.5px] bg-white p-[22px]"
            style={{ borderColor: line }}
          >
            <h3 className="text-[26px] font-bold">Your applications</h3>
            {latestApplication ? (
              <>
                <p className="mt-3 text-[20px] font-bold">
                  {latestApplication.drive.company} —{" "}
                  {statusWords[latestApplication.status] ??
                    latestApplication.status}
                </p>
                <p className="mt-1.5 text-[18px]" style={{ color: muted }}>
                  Next:{" "}
                  {latestApplication.who_acts_next === "You"
                    ? "waiting on you — respond to your offer."
                    : latestApplication.who_acts_next === "Nobody"
                      ? "nothing pending."
                      : `placement cell reviews after ${dateOnly(latestApplication.drive.deadline_ist)} deadline.`}
                </p>
              </>
            ) : (
              <p className="mt-3 text-[18px]" style={{ color: muted }}>
                No applications yet. Eligible drives are a good start.
              </p>
            )}
            <Link
              href="/student/applications"
              className="mt-4 inline-block text-[18px] font-bold"
            >
              View applications →
            </Link>
          </div>

          <div
            className="rounded-[16px] border-[1.5px] p-[22px]"
            style={{ background: panel, borderColor: line }}
          >
            <h3 className="text-[26px] font-bold">Prepare</h3>
            {prepare ? (
              <>
                <p className="mt-3 text-[20px] font-bold">
                  Practise {prepare.skill} basics — about 30 minutes
                </p>
                <p className="mt-1.5 text-[18px]" style={{ color: muted }}>
                  For your {prepare.company} drive. Why: listed for the drive,
                  not on your profile.
                </p>
              </>
            ) : (
              <p className="mt-3 text-[18px]" style={{ color: muted }}>
                Your skills cover the drives you are eligible for. Keep them
                sharp.
              </p>
            )}
            <Link
              href="/student/prepare"
              className="mt-4 inline-block text-[18px] font-bold"
            >
              Open prepare →
            </Link>
          </div>

          <div
            className="rounded-[16px] border-[1.5px] bg-white p-[22px]"
            style={{ borderColor: line }}
          >
            <h3 className="text-[24px] font-bold">
              Profile checklist — {neededDone + optionalDone} of{" "}
              {neededFields.length + optionalFields.length} done
            </h3>
            <p className="mt-3 text-[19px] font-bold">
              Needed to apply: {neededDone} of {neededFields.length} done
            </p>
            <p className="mt-1.5 text-[18px]" style={{ color: muted }}>
              {nextNeeded
                ? `Next: add ${nextNeeded.label}.`
                : "Everything needed to apply is complete."}{" "}
              Optional: {optionalDone} of {optionalFields.length} done.
            </p>
            <p className="mt-2 text-[16px]" style={{ color: muted }}>
              Checklist with exact counts — not a percentage.
            </p>
            <Link
              href="/student/profile"
              className="mt-4 inline-block text-[18px] font-bold"
            >
              {home.ready_to_apply ? "View profile →" : "Complete profile →"}
            </Link>
          </div>
        </section>
      </div>

      <p className="mt-12 text-[17px]" style={{ color: muted }}>
        Home shows summaries only. Eligibility, deadlines and next steps first;
        full drive detail lives in Company drives.
      </p>
    </div>
  );
}
