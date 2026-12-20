"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { EmptyState, Loading, PageHeader, StatusBadge } from "@/components/astryx-ui";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";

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
        <EmptyState
          title="No applications yet"
          hint="Browse drives and apply to get started"
          actionLabel="Browse drives"
          actionHref="/student/drives"
        />
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <Link key={a.id} href={`/student/applications/${a.id}`} className="block">
              <Card padding={4}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Text weight="semibold" display="block">
                      {a.drive.company}
                    </Text>
                    <Text type="supporting" color="secondary" display="block">
                      {a.drive.role_title} · {a.drive.title}
                    </Text>
                    <Text type="supporting" color="secondary" display="block">
                      Next step: {a.who_acts_next}
                    </Text>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
