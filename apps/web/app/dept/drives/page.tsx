"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { DeptDrive, packageText } from "@/lib/types";
import { EmptyState, Loading, PageHeader, StatusBadge } from "@/components/ui";

export default function DeptDrives() {
  const [drives, setDrives] = useState<DeptDrive[] | null>(null);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    get<DeptDrive[]>("/dept/drives").then(setDrives).catch(() => setDrives([]));
  }, []);

  if (!drives) return <Loading />;

  const visible = filter === "ALL" ? drives : drives.filter((d) => d.status === filter);

  return (
    <div>
      <PageHeader
        title="Drives"
        subtitle="Placement drives for your college"
        action={
          <Link href="/dept/drives/new" className="btn btn-primary">
            New drive
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {["ALL", "PUBLISHED", "DRAFT", "CLOSED", "CANCELLED"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={filter === f ? "btn btn-primary" : "btn btn-ghost"}
          >
            {f === "ALL" ? "All" : f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No drives here" hint="Create a drive to start a placement round" />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Package</th>
                <th className="px-5 py-3 font-medium">Deadline</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((d) => (
                <tr key={d.id} className="table-row">
                  <td className="px-5 py-3">
                    <Link href={`/dept/drives/${d.id}`} className="font-semibold text-accent hover:underline">
                      {d.company.name}
                    </Link>
                    <p className="text-xs text-muted">{d.title}</p>
                  </td>
                  <td className="px-5 py-3">{d.role_title}</td>
                  <td className="px-5 py-3">{packageText(d.package_min_lpa, d.package_max_lpa)}</td>
                  <td className="px-5 py-3">
                    {new Date(d.apply_deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={d.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
