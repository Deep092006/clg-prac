"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { EmptyState, Loading, PageHeader, StatusBadge } from "@/components/ui";

interface CompanyDrive {
  id: string;
  company?: { id: string; name: string };
  title: string;
  role_title: string;
  status: string;
  deadline_ist: string;
  time_left: string;
}

export default function CompanyDrives() {
  const [drives, setDrives] = useState<CompanyDrive[] | null>(null);

  useEffect(() => {
    get<CompanyDrive[]>("/company/drives").then(setDrives).catch(() => setDrives([]));
  }, []);

  if (!drives) return <Loading />;

  return (
    <div>
      <PageHeader
        title="My Drives"
        subtitle="Create and run your own drives: rounds, shortlists, offers"
        action={
          <Link href="/company/drives/new" className="btn btn-primary">
            Create drive
          </Link>
        }
      />

      {drives.length === 0 ? (
        <EmptyState title="No drives yet" hint="Create your first drive with the button above" />
      ) : (
        <div className="space-y-3">
          {drives.map((d) => (
            <Link key={d.id} href={`/company/drives/${d.id}`} className="card flex flex-wrap items-center justify-between gap-3 hover:border-accent">
              <div>
                <p className="font-semibold">{d.role_title}</p>
                <p className="text-sm text-muted">{d.company ? `${d.company.name} · ` : ""}{d.title} · Deadline {d.deadline_ist}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="badge bg-warningsoft text-warning">{d.time_left}</span>
                <StatusBadge status={d.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
