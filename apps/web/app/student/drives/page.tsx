"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { DriveSummary, packageText } from "@/lib/types";
import { EligibleBadge, EmptyState, Loading, PageHeader, StatusBadge } from "@/components/astryx-ui";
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

  function driveCard(d: DriveSummary) {
    const hours = hoursLeft(d.time_left);

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
        <Card padding={4}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <Heading level={3}>{d.role_title}</Heading>
              <Text type="supporting" color="secondary" display="block">
                {d.company.name} · {d.title}
              </Text>
            </div>
            <EligibleBadge eligible={d.eligible} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {d.package_min_lpa !== null && (
              <Badge variant="info" label={packageText(d.package_min_lpa, d.package_max_lpa)} />
            )}
            <Badge variant="neutral" label={d.work_mode} />
            {d.location && <Badge variant="neutral" label={d.location} />}
            <Badge variant="neutral" label={d.match.text} />
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <Text type="supporting" color="secondary">
              {d.deadline_ist}
            </Text>
            {isClosed(d) ? (
              <StatusBadge status="CLOSED" />
            ) : (
              <Badge
                variant={hours !== null && hours < 48 ? "error" : "warning"}
                label={d.time_left}
              />
            )}
          </div>
        </Card>
      </Link>
    );
  }

  return (
    <div>
      <PageHeader
        title="Drives"
        subtitle="Companies hiring from your college"
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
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
          title="No drives found"
          hint="Try a different filter, or check back when new drives are published"
          actionLabel="Complete your profile"
          actionHref="/student/profile"
        />
      ) : (
        <div className="space-y-8">
          {groups.closingSoon.length > 0 && (
            <section>
              <Heading level={2}>Closing soon</Heading>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {groups.closingSoon.map(driveCard)}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section>
              <Heading level={2}>Open</Heading>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {groups.open.map(driveCard)}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                <Heading level={2}>Closed ({groups.closed.length})</Heading>
              </summary>
              <div className="mt-3 grid gap-4 opacity-70 md:grid-cols-2">
                {groups.closed.map(driveCard)}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
