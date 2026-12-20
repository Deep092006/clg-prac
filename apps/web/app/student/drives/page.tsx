// company drives: who is hiring, how long you have, and how well you match
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { DriveSummary, packageText } from "@/lib/types";
import { EligibleBadge, EmptyState, Loading } from "@/components/astryx-ui";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

// "3 days left" -> rough hours, so we can group drives and warn early
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;

  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

function isClosed(drive: DriveSummary) {
  return drive.status === "CLOSED" || drive.time_left === "Deadline passed";
}

export default function StudentDrives() {
  const [drives, setDrives] = useState<DriveSummary[] | null>(null);
  const [filter, setFilter] = useState<"all" | "eligible" | "closing">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    get<DriveSummary[]>("/student/drives").then(setDrives).catch(() => setDrives([]));
  }, []);

  const visible = useMemo(() => {
    if (!drives) return [];
    let list = drives;

    if (filter === "eligible") {
      list = list.filter((d) => d.eligible);
    }
    if (filter === "closing") {
      list = list.filter((d) => d.time_left !== "Deadline passed");
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.company.name.toLowerCase().includes(q) ||
          d.role_title.toLowerCase().includes(q),
      );
    }
    return list;
  }, [drives, filter, search]);

  // closing soon first, then open, closed at the bottom
  const groups = useMemo(() => {
    const closingSoon: DriveSummary[] = [];
    const open: DriveSummary[] = [];
    const closed: DriveSummary[] = [];

    for (const drive of visible) {
      if (isClosed(drive)) {
        closed.push(drive);
        continue;
      }
      const hours = hoursLeft(drive.time_left);
      if (hours !== null && hours <= 72) closingSoon.push(drive);
      else open.push(drive);
    }
    return { closingSoon, open, closed };
  }, [visible]);

  if (!drives) return <Loading />;

  const eligibleCount = drives.filter((d) => d.eligible && !isClosed(d)).length;

  function driveCard(d: DriveSummary) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
        <Card padding={5}>
          <div className="pp-lift">
            <div className="flex items-start gap-4">
              <CompanyTile name={d.company.name} size={52} />
              <div className="min-w-0 flex-1">
                <Heading level={3}>{d.role_title}</Heading>
                <Text type="supporting" color="secondary" display="block">
                  {d.company.name} · {d.title}
                </Text>
              </div>
              <EligibleBadge eligible={d.eligible} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              {d.package_min_lpa !== null && (
                <span className="text-base font-bold" style={{ color: "#B34A00" }}>
                  {packageText(d.package_min_lpa, d.package_max_lpa)}
                </span>
              )}
              <Text type="supporting" color="secondary">
                {d.work_mode}
                {d.location ? ` · ${d.location}` : ""}
              </Text>
              <SkillDots matched={d.match.matched} total={d.match.total} />
            </div>

            <div
              className="mt-4 flex items-center justify-between gap-2 border-t pt-3"
              style={{ borderColor: "var(--color-border)" }}
            >
              <Text type="supporting" color="secondary">
                {isClosed(d) ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
              </Text>
              {!isClosed(d) && (
                <Badge
                  variant={urgent ? "error" : hours !== null && hours <= 24 * 7 ? "warning" : "neutral"}
                  label={urgent ? `${d.time_left} — don't wait` : d.time_left}
                />
              )}
            </div>
          </div>
        </Card>
      </Link>
    );
  }

  return (
    <div>
      <div className="pp-rise">
        <Heading level={1}>Company drives</Heading>
        <Text type="supporting" color="secondary" display="block">
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </Text>
      </div>

      <div className="pp-rise pp-rise-1 mb-6 mt-5 flex flex-wrap items-center gap-3">
        <div className="w-full max-w-xs">
          <TextInput
            label="Search drives"
            isLabelHidden
            type="search"
            placeholder="Search company or role…"
            value={search}
            onChange={(value) => setSearch(value)}
          />
        </div>
        <div className="flex gap-2">
          {(
            [
              ["all", "All"],
              ["eligible", "Eligible for me"],
              ["closing", "Open"],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              label={label}
              size="sm"
              variant={filter === key ? "primary" : "ghost"}
              onClick={() => setFilter(key)}
            />
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No drives here yet"
          hint="Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you."
          actionLabel="Complete your profile"
          actionHref="/student/profile"
        />
      ) : (
        <div className="space-y-8">
          {groups.closingSoon.length > 0 && (
            <section className="pp-rise pp-rise-2 rounded-3xl p-4 sm:p-5" style={{ background: "#FFF3E8" }}>
              <div className="flex flex-wrap items-baseline gap-3">
                <Heading level={2}>Closing soon</Heading>
                <Text type="supporting" style={{ color: "#B34A00" }}>
                  These won't wait. Apply today, polish tomorrow.
                </Text>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {groups.closingSoon.map(driveCard)}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="pp-rise pp-rise-3">
              <Heading level={2}>Open for you</Heading>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {groups.open.map(driveCard)}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                <Heading level={2}>Closed ({groups.closed.length})</Heading>
              </summary>
              <div className="mt-4 grid gap-4 opacity-70 md:grid-cols-2">
                {groups.closed.map(driveCard)}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
