"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { EmptyState, Loading, PageHeader, StatusBadge } from "@/components/ui";

export default function ApplicationsPage() {
  const [apps, setApps] = useState<ApplicationSummary[] | null>(null);

  useEffect(() => {
    get<ApplicationSummary[]>("/student/applications").then(setApps).catch(() => setApps([]));
  }, []);

  if (!apps) return <Loading />;

  return (
    <div>
      <PageHeader title="My Applications" subtitle="Track every application in one place" />

      {apps.length === 0 ? (
        <EmptyState title="No applications yet" hint="Browse drives and apply to get started" />
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <Link key={a.id} href={`/student/applications/${a.id}`} className="card flex flex-wrap items-center justify-between gap-3 hover:border-accent">
              <div>
                <p className="font-semibold">{a.drive.company}</p>
                <p className="text-sm text-muted">{a.drive.role_title} · {a.drive.title}</p>
                <p className="mt-1 text-xs text-muted">
                  Next step: {a.who_acts_next}
                </p>
              </div>
              <StatusBadge status={a.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
