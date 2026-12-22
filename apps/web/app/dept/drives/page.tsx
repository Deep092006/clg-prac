"use client";

// dept drives list: figma 05 Hi-fi — Admin, company drives 94:3632 / 94:3812
import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import { DeptDrive, packageText } from "@/lib/types";
import { Loading } from "@/components/ui";
import { ErrorCard } from "@/components/admin-clay";
import { AdminDrivesList, deadlineParts } from "@/components/admin-drives-list";

export default function DeptDrives() {
  const [drives, setDrives] = useState<DeptDrive[] | null>(null);
  const [failed, setFailed] = useState(false);

  function load() {
    setFailed(false);
    get<DeptDrive[]>("/dept/drives")
      .then(setDrives)
      .catch(() => setFailed(true));
  }

  useEffect(load, []);

  if (failed && !drives)
    return (
      <ErrorCard
        message="Could not load drives — check your connection. Your filters stay as they are."
        onRetry={load}
      />
    );
  if (!drives) return <Loading />;

  const live = drives.filter((d) => d.status === "PUBLISHED").length;
  const draft = drives.filter((d) => d.status === "DRAFT").length;
  const closed = drives.filter((d) => d.status === "CLOSED").length;

  return (
    <AdminDrivesList
      title="Company drives"
      subtitle={`${live} live · ${draft} draft · ${closed} closed. Deadlines in IST, next step on every row.`}
      newHref="/dept/drives/new"
      newLabel="New drive"
      drives={drives.map((d) => {
        const parts = deadlineParts(d.apply_deadline);
        return {
          id: d.id,
          companyName: d.company.name,
          title: d.title,
          roleTitle: d.role_title,
          status: d.status,
          packageText: packageText(d.package_min_lpa, d.package_max_lpa),
          deadlineText: `Closes ${parts.day}`,
          deadlineSub: `${parts.time} IST · ${parts.left}`,
          daysLeft: parts.left,
          openings: d.openings,
          href: `/dept/drives/${d.id}`,
        };
      })}
    />
  );
}
