// student home: a senior's morning brief — where you stand, your next move, your journey
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { get, post, apiError} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ErrorState } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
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
  const toast = useToast();
  const [home, setHome] = useState<Home | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [confirmedRounds, setConfirmedRounds] = useState<Set<string>>(new Set());
  const [pendingRounds, setPendingRounds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [partialErrors, setPartialErrors] = useState<string[]>([]);

  // only the newest load may paint: an older slow run must not overwrite it
  const loadRun = useRef(0);

  // wait for every fetch to settle: no half-painted dashboard, no silent gaps
  async function load() {
    const run = ++loadRun.current;
    setLoading(true);
    setLoadError(null);
    setPartialErrors([]);

    const failed: string[] = [];

    const results = await Promise.allSettled([
      get<Home>("/student/home"),
      get<DriveSummary[]>("/student/drives"),
      get<ApplicationSummary[]>("/student/applications"),
      get<Offer[]>("/student/offers"),
      get<Profile>("/student/profile"),
    ]);

    if (run !== loadRun.current) return;

    const [homeRes, drivesRes, appsRes, offersRes, profileRes] = results;

    if (homeRes.status === "fulfilled") setHome(homeRes.value);
    else setLoadError(apiError(homeRes.reason));

    if (drivesRes.status === "fulfilled") setDrives(drivesRes.value);
    else failed.push("drives");

    if (appsRes.status === "fulfilled") setApplications(appsRes.value);
    else failed.push("applications");

    if (offersRes.status === "fulfilled") setOffers(offersRes.value);
    else failed.push("offers");

    if (profileRes.status === "fulfilled") setProfile(profileRes.value);
    else failed.push("profile");

    setPartialErrors(failed);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your dashboard"
        message="This is on us, not you — your applications and offers are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (loading || !home) {
    return (
      <div className="space-y-4" role="status" aria-busy="true" aria-label="Loading">
        <span className="sr-only">Loading…</span>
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

  // confirmed means the server said yes, never before
  async function confirmAttendance(applicationId: string, roundId: string) {
    if (pendingRounds.has(roundId)) return;

    setPendingRounds((prev) => new Set(prev).add(roundId));

    try {
      await post(`/student/applications/${applicationId}/confirm-attendance`, {
        round_id: roundId,
      });
      setConfirmedRounds((prev) => new Set(prev).add(roundId));
    } catch {
      toast("Couldn't confirm — try again", "error");
    } finally {
      setPendingRounds((prev) => {
        const next = new Set(prev);
        next.delete(roundId);
        return next;
      });
    }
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

  // upcoming deadlines: company name joined from the drives list by id
  const upcomingDeadlines = home.upcoming_deadlines.slice(0, 3).map((u) => {
    const drive = drives.find((d) => d.id === u.id);
    return {
      id: u.id,
      company: drive?.company.name ?? u.title,
      role: u.role_title,
      // "27 Dec 2026, 11:59 PM IST" -> "27 Dec"
      dateShort: u.deadline_ist.split(",")[0].replace(/ \d{4}$/, ""),
      timeLeft: u.time_left,
    };
  });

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
    acceptedOffer: acceptedOffers[0] ?? null,
    roundApps,
    confirmedRounds,
    pendingRounds,
    onConfirm: confirmAttendance,
    eligibleDrives,
    applications,
    upcomingDeadlines,
    prepare,
    statusWords,
  };

  let view = <HomeFresh {...props} />;
  if (style === "editorial") view = <HomeEditorial {...props} />;
  if (style === "console") view = <HomeConsole {...props} />;
  if (style === "notebook") view = <HomeNotebook {...props} />;
  if (style === "bento") view = <HomeBento {...props} />;
  if (style === "luxe") view = <HomeLuxe {...props} />;
  if (style === "pop") view = <HomePop {...props} />;
  if (style === "kinetic") view = <HomeKinetic {...props} />;
  if (style === "brutal") view = <HomeBrutal {...props} />;
  if (style === "glass") view = <HomeGlass {...props} />;
  if (style === "swiss") view = <HomeSwiss {...props} />;
  if (style === "clay") view = <HomeClay {...props} />;
  if (style === "aurora") view = <HomeAurora {...props} />;
  if (style === "y2k") view = <HomeY2k {...props} />;
  if (style === "riso") view = <HomeRiso {...props} />;
  if (style === "banker") view = <HomeBanker {...props} />;
  if (style === "precision") view = <HomePrecision {...props} />;
  if (style === "atelier") view = <HomeAtelier {...props} />;

  // a secondary fetch failed: say so above the cards, never show wrong numbers quietly
  return (
    <div>
      {partialErrors.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <ErrorState
        detail={loadError}
            title="Some parts couldn't load"
            message={`We couldn't load your ${partialErrors.join(", ")} just now, so the numbers below may be incomplete. Your data is safe.`}
            onRetry={load}
          />
        </div>
      )}
      {view}
    </div>
  );
}
