// student home: a senior's morning brief — where you stand, your next move, your journey
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ApplicationSummary, DriveSummary, Offer } from "@/lib/types";
import { JourneyStage } from "@/components/vibe";
import { useDesignStyle } from "@/components/style-context";
import { HomeViewProps } from "@/components/styles/types";
import { HomeFresh } from "@/components/styles/home-fresh";
import { HomeEditorial } from "@/components/styles/home-editorial";
import { HomeConsole } from "@/components/styles/home-console";
import { HomeNotebook } from "@/components/styles/home-notebook";
import { HomeBento } from "@/components/styles/home-bento";
import { HomeKinetic } from "@/components/styles/home-kinetic";
import { HomeBrutal } from "@/components/styles/home-brutal";
import { HomeGlass } from "@/components/styles/home-glass";
import { HomeSwiss } from "@/components/styles/home-swiss";
import { HomeClay } from "@/components/styles/home-clay";
import { HomeAurora } from "@/components/styles/home-aurora";
import { HomeY2k } from "@/components/styles/home-y2k";
import { HomeRiso } from "@/components/styles/home-riso";
import { HomeBanker } from "@/components/styles/home-banker";
import { HomePrecision } from "@/components/styles/home-precision";
import { HomeAtelier } from "@/components/styles/home-atelier";
import { HomeLuxe } from "@/components/styles/home-luxe";
import { HomePop } from "@/components/styles/home-pop";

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

export default function StudentHome() {
  const style = useDesignStyle();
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


  const headline =
    acceptedOffers.length > 0
      ? "You're placed. Now enjoy the view."
      : pendingOffers.length > 0
        ? "An offer is waiting for you."
        : "Your placement season, one move at a time.";

  const props: HomeViewProps = {
    firstName,
    greeting: greeting(),
    headline,
    seniorLine,
    heroCta,
    ready: home.ready_to_apply,
    totalDone,
    totalFields,
    neededDone,
    neededTotal: neededFields.length,
    nextNeededLabel: nextNeeded?.label ?? null,
    stages,
    stats: { applied: applications.length, inRounds: inRounds.length, offers: offers.length },
    pendingOffers,
    roundApps,
    confirmedRounds,
    onConfirm: confirmAttendance,
    eligibleDrives,
    applications,
    prepare,
    statusWords,
  };

  if (style === "editorial") return <HomeEditorial {...props} />;
  if (style === "console") return <HomeConsole {...props} />;
  if (style === "notebook") return <HomeNotebook {...props} />;
  if (style === "bento") return <HomeBento {...props} />;
  if (style === "luxe") return <HomeLuxe {...props} />;
  if (style === "pop") return <HomePop {...props} />;
  if (style === "kinetic") return <HomeKinetic {...props} />;
  if (style === "brutal") return <HomeBrutal {...props} />;
  if (style === "glass") return <HomeGlass {...props} />;
  if (style === "swiss") return <HomeSwiss {...props} />;
  if (style === "clay") return <HomeClay {...props} />;
  if (style === "aurora") return <HomeAurora {...props} />;
  if (style === "y2k") return <HomeY2k {...props} />;
  if (style === "riso") return <HomeRiso {...props} />;
  if (style === "banker") return <HomeBanker {...props} />;
  if (style === "precision") return <HomePrecision {...props} />;
  if (style === "atelier") return <HomeAtelier {...props} />;
  return <HomeFresh {...props} />;
}
