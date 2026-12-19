"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { Loading, PageHeader } from "@/components/ui";

interface Dashboard {
  drives: number;
  applications: number;
  shortlisted: number;
  offered: number;
  accepted: number;
}

export default function CompanyDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);

  useEffect(() => {
    get<Dashboard>("/company/dashboard").then(setData).catch(() => {});
  }, []);

  if (!data) return <Loading />;

  return (
    <div>
      <PageHeader title="Company Dashboard" subtitle="Your hiring at this college" />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.drives}</p>
          <p className="text-sm text-muted">Drives</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.applications}</p>
          <p className="text-sm text-muted">Applications</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.shortlisted}</p>
          <p className="text-sm text-muted">In process</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{data.offered}</p>
          <p className="text-sm text-muted">Offers open</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-success">{data.accepted}</p>
          <p className="text-sm text-muted">Hired</p>
        </div>
      </div>

      <Link href="/company/drives" className="btn btn-primary">
        View my drives
      </Link>
    </div>
  );
}
