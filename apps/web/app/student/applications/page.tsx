// my applications: every application with its place in the journey
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { EmptyState, Loading, StatusBadge } from "@/components/astryx-ui";
import { CompanyTile, JourneyTrack, JourneyStage } from "@/components/vibe";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

// where this application stands, in journey words
function stagesFor(a: ApplicationSummary): JourneyStage[] {
  const s = a.status;
  const applied: JourneyStage = {
    label: "Applied",
    detail: "Sent",
    state: "done",
  };
  const review: JourneyStage = {
    label: "Review",
    detail:
      s === "APPLIED"
        ? "With the cell"
        : s === "REJECTED"
          ? "Not selected"
          : s === "WITHDRAWN"
            ? "Withdrawn"
            : "Cleared",
    state:
      s === "APPLIED"
        ? "current"
        : s === "REJECTED" || s === "WITHDRAWN"
          ? "todo"
          : "done",
  };
  const rounds: JourneyStage = {
    label: "Rounds",
    detail:
      s === "IN_ROUNDS"
        ? a.next_round
          ? `Next: ${a.next_round.name}`
          : "In progress"
        : s === "SHORTLISTED"
          ? "Shortlisted"
          : s === "OFFERED" || s === "ACCEPTED" || s === "DECLINED"
            ? "Cleared"
            : "Ahead",
    state:
      s === "IN_ROUNDS" || s === "SHORTLISTED"
        ? "current"
        : s === "OFFERED" || s === "ACCEPTED" || s === "DECLINED"
          ? "done"
          : "todo",
  };
  const offer: JourneyStage = {
    label: "Offer",
    detail:
      s === "ACCEPTED"
        ? "Accepted"
        : s === "OFFERED"
          ? "Waiting on you"
          : s === "DECLINED"
            ? "Declined"
            : "The goal",
    state: s === "ACCEPTED" ? "done" : s === "OFFERED" ? "current" : "todo",
  };
  return [applied, review, rounds, offer];
}

function nextLine(a: ApplicationSummary) {
  if (a.who_acts_next === "You") {
    return a.status === "OFFERED"
      ? "Your move: respond to the offer."
      : "Your move: check the application page.";
  }
  if (a.who_acts_next === "Nobody") return "Nothing pending on this one.";
  return `With the placement cell — results usually land after the ${a.drive.deadline_ist.split(",")[0]} deadline.`;
}

export default function ApplicationsPage() {
  const [apps, setApps] = useState<ApplicationSummary[] | null>(null);

  useEffect(() => {
    get<ApplicationSummary[]>("/student/applications").then(setApps).catch(() => setApps([]));
  }, []);

  if (!apps) return <Loading />;

  const live = apps.filter((a) => a.status !== "REJECTED" && a.status !== "WITHDRAWN" && a.status !== "DECLINED");

  return (
    <div>
      <div className="pp-rise">
        <Heading level={1}>My applications</Heading>
        <Text type="supporting" color="secondary" display="block">
          {apps.length === 0
            ? "Every application you send will live here, with its next step in plain words."
            : `${live.length} live, ${apps.length - live.length} closed. Waiting is part of the season — each card tells you whose move it is.`}
        </Text>
      </div>

      {apps.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Your first application starts here"
            hint="Pick a drive that matches your profile and apply. After that, this page tracks every step for you."
            actionLabel="Browse drives"
            actionHref="/student/drives"
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {apps.map((a) => (
            <Link key={a.id} href={`/student/applications/${a.id}`} className="pp-rise block">
              <Card padding={5}>
                <div className="pp-lift">
                  <div className="flex flex-wrap items-start gap-4">
                    <CompanyTile name={a.drive.company} size={48} />
                    <div className="min-w-0 flex-1">
                      <Text weight="semibold" display="block">
                        {a.drive.company} — {a.drive.role_title}
                      </Text>
                      <Text type="supporting" color="secondary" display="block">
                        {nextLine(a)}
                      </Text>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="mt-5">
                    <JourneyTrack stages={stagesFor(a)} />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
