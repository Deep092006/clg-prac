"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { DriveSummary, packageText } from "@/lib/types";
import { EligibleBadge, EmptyState, Loading, PageHeader, StatusBadge } from "@/components/ui";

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

  if (!drives) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Drives"
        subtitle="Companies hiring from your college"
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          className="input max-w-xs"
          placeholder="Search company or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-2">
          {(
            [
              ["all", "All"],
              ["eligible", "Eligible for me"],
              ["closing", "Open"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={filter === key ? "btn btn-primary" : "btn btn-ghost"}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No drives found" hint="Try a different filter, or check back when new drives are published" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((d) => (
            <Link key={d.id} href={`/student/drives/${d.id}`} className="card hover:border-accent">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-bold">{d.company.name}</p>
                  <p className="text-sm text-muted">{d.role_title} · {d.title}</p>
                </div>
                <EligibleBadge eligible={d.eligible} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <span className="badge bg-accentsoft text-accent">{packageText(d.package_min_lpa, d.package_max_lpa)}</span>
                <span className="badge bg-surface2 text-muted">{d.work_mode}</span>
                {d.location && <span className="badge bg-surface2 text-muted">{d.location}</span>}
                <span className="badge bg-surface2 text-muted">{d.match.text}</span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
                <span className="text-muted">{d.deadline_ist}</span>
                {d.status === "CLOSED" || d.time_left === "Deadline passed" ? (
                  <StatusBadge status="CLOSED" />
                ) : (
                  <span className="badge bg-warningsoft text-warning">{d.time_left}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
