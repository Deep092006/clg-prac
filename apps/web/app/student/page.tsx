"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { EmptyState, Loading, PageHeader } from "@/components/ui";

interface Home {
  ready_to_apply: boolean;
  missing_fields: string[];
  has_active_resume: boolean;
  application_counts: Record<string, number>;
  upcoming_deadlines: {
    id: string;
    title: string;
    role_title: string;
    deadline_ist: string;
    time_left: string;
  }[];
}

const fieldLabels: Record<string, string> = {
  roll_number: "Roll number",
  phone: "Phone number",
  department: "Department",
  batch: "Batch",
  cgpa: "CGPA",
  tenth_percent: "10th percent",
  twelfth_percent: "12th / diploma percent",
  resume: "Resume",
};

export default function StudentHome() {
  const { user } = useAuth();
  const [home, setHome] = useState<Home | null>(null);

  useEffect(() => {
    get<Home>("/student/home").then(setHome).catch(() => {});
  }, []);

  if (!home) return <Loading />;

  const totalApplications = Object.values(home.application_counts).reduce(
    (a, b) => a + b,
    0,
  );

  return (
    <div>
      <PageHeader
        title={`Hi, ${user?.full_name.split(" ")[0]}`}
        subtitle="Your placement journey at a glance"
      />

      {/* readiness */}
      <div className="card mb-6">
        {home.ready_to_apply ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold text-success">You are ready to apply</p>
              <p className="text-sm text-muted">Profile complete and resume uploaded</p>
            </div>
            <Link href="/student/drives" className="btn btn-primary">
              Browse drives
            </Link>
          </div>
        ) : (
          <div>
            <p className="text-lg font-semibold">Complete your profile to apply</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {home.missing_fields.map((f) => (
                <span key={f} className="badge bg-warningsoft text-warning">
                  {fieldLabels[f] ?? f} missing
                </span>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Link href="/student/profile" className="btn btn-primary">
                Complete profile
              </Link>
              {!home.has_active_resume && (
                <Link href="/student/resumes" className="btn btn-ghost">
                  Upload resume
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* counts */}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card text-center">
          <p className="text-3xl font-bold">{totalApplications}</p>
          <p className="text-sm text-muted">Applications</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{home.application_counts.SHORTLISTED ?? 0}</p>
          <p className="text-sm text-muted">Shortlisted</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{home.application_counts.OFFERED ?? 0}</p>
          <p className="text-sm text-muted">Offers</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-success">{home.application_counts.ACCEPTED ?? 0}</p>
          <p className="text-sm text-muted">Placed</p>
        </div>
      </div>

      {/* deadlines */}
      <h2 className="mb-3 text-lg font-bold">Upcoming deadlines</h2>
      {home.upcoming_deadlines.length === 0 ? (
        <EmptyState title="No open drives right now" hint="New drives will appear here when your college publishes them" />
      ) : (
        <div className="space-y-3">
          {home.upcoming_deadlines.map((d) => (
            <Link key={d.id} href={`/student/drives/${d.id}`} className="card flex items-center justify-between gap-3 hover:border-accent">
              <div>
                <p className="font-semibold">{d.title}</p>
                <p className="text-sm text-muted">{d.role_title} · {d.deadline_ist}</p>
              </div>
              <span className="badge bg-warningsoft text-warning">{d.time_left}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
