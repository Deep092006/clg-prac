"use client";

// company drives list: same figma admin drives design, own drives only
import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import { Loading } from "@/components/ui";
import { ErrorCard } from "@/components/admin-clay";
import { AdminDrivesList } from "@/components/admin-drives-list";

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
  const [failed, setFailed] = useState(false);

  function load() {
    setFailed(false);
    get<CompanyDrive[]>("/company/drives")
      .then(setDrives)
      .catch(() => setFailed(true));
  }

  useEffect(load, []);

  if (failed && !drives)
    return (
      <ErrorCard
        message="Could not load your drives — check your connection."
        onRetry={load}
      />
    );
  if (!drives) return <Loading />;

  const live = drives.filter((d) => d.status === "PUBLISHED").length;

  return (
    <AdminDrivesList
      title="My drives"
      subtitle={`${live} live. Create and run your own drives: rounds, shortlists, offers. Deadlines in IST.`}
      newHref="/company/drives/new"
      newLabel="Create drive"
      drives={drives.map((d) => ({
        id: d.id,
        companyName: d.company?.name ?? "My company",
        title: d.title,
        roleTitle: d.role_title,
        status: d.status,
        deadlineText: `Deadline ${d.deadline_ist}`,
        deadlineSub: d.time_left,
        daysLeft: d.time_left,
        href: `/company/drives/${d.id}`,
      }))}
    />
  );
}
