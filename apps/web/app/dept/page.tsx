"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { Loading, PageHeader } from "@/components/ui";

interface Dashboard {
  drives_by_status: Record<string, number>;
  applications_by_status: Record<string, number>;
  placements_by_branch: Record<string, number>;
  upcoming_rounds: { drive: string; round: string; scheduled_ist: string }[];
  actions_needed: { waiting_shortlist: number; expiring_offers: number };
}

export default function DeptDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);

  useEffect(() => {
    get<Dashboard>("/dept/dashboard").then(setData).catch(() => {});
  }, []);

  if (!data) return <Loading />;

  const placed = data.applications_by_status.ACCEPTED ?? 0;

  return (
    <div>
      <PageHeader
        title="Placement Dashboard"
        subtitle="Everything happening this season"
        action={
          <Link href="/dept/drives/new" className="btn btn-primary">
            New drive
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.drives_by_status.PUBLISHED ?? 0}</p>
          <p className="text-sm text-muted">Live drives</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.actions_needed.waiting_shortlist}</p>
          <p className="text-sm text-muted">Waiting for shortlist</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.applications_by_status.OFFERED ?? 0}</p>
          <p className="text-sm text-muted">Offers open</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-success">{placed}</p>
          <p className="text-sm text-muted">Students placed</p>
        </div>
      </div>

      {data.actions_needed.expiring_offers > 0 && (
        <div className="card mb-6" style={{ borderColor: "var(--warning)" }}>
          <p className="font-semibold text-warning">
            {data.actions_needed.expiring_offers} offer(s) expire in the next 2 days
          </p>
          <p className="text-sm text-muted">Extend them from the drive page if students need more time</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold">Placements by branch</h2>
          {Object.keys(data.placements_by_branch).length === 0 ? (
            <p className="mt-3 text-sm text-muted">No placements yet</p>
          ) : (
            <div className="mt-3 space-y-2">
              {Object.entries(data.placements_by_branch).map(([branch, count]) => (
                <div key={branch} className="flex items-center justify-between">
                  <span className="badge bg-accentsoft text-accent">{branch}</span>
                  <span className="font-semibold">{count} placed</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="text-lg font-bold">Upcoming rounds</h2>
          {data.upcoming_rounds.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No rounds scheduled</p>
          ) : (
            <div className="mt-3 space-y-3">
              {data.upcoming_rounds.map((r, i) => (
                <div key={i}>
                  <p className="font-semibold">{r.round}</p>
                  <p className="text-sm text-muted">{r.drive} · {r.scheduled_ist}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="text-lg font-bold">Applications by stage</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(data.applications_by_status).map(([status, count]) => (
            <span key={status} className="badge bg-surface2 text-muted">
              {status.replaceAll("_", " ")}: {count}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
