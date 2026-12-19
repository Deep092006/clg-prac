// prepare: skill gaps from the drives you are eligible for, in plain words
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/ui";
import { DriveSummary } from "@/lib/types";

interface Profile {
  skills: { id: string; name: string }[];
}

export default function PreparePage() {
  const [drives, setDrives] = useState<DriveSummary[] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    get<DriveSummary[]>("/student/drives").then(setDrives).catch(() => setDrives([]));
    get<Profile>("/student/profile").then(setProfile).catch(() => {});
  }, []);

  if (!drives) return <Loading />;

  const mySkillIds = new Set((profile?.skills ?? []).map((s) => s.id));
  const eligible = drives.filter((d) => d.eligible);

  // one practice row per missing skill, nearest deadline first
  const rows: { skill: string; company: string; role: string; driveId: string }[] = [];
  const seen = new Set<string>();
  for (const d of eligible) {
    for (const s of d.skills) {
      if (!mySkillIds.has(s.id) && !seen.has(s.id)) {
        seen.add(s.id);
        rows.push({ skill: s.name, company: d.company.name, role: d.role_title, driveId: d.id });
      }
    }
  }

  return (
    <div>
      <PageHeader
        title="Prepare"
        subtitle="Skills listed on drives you are eligible for, but not on your profile yet"
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No skill gaps right now"
          hint="Your profile skills cover every drive you are eligible for. When a new drive lists a skill you do not have, it will show up here."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.skill} className="card">
              <p className="font-bold">Practise {r.skill} basics — about 30 minutes</p>
              <p className="mt-1 text-sm text-muted">
                For your {r.company} drive ({r.role}). Why: listed for the drive,
                not on your profile yet.
              </p>
              <Link
                href={`/student/drives/${r.driveId}`}
                className="mt-3 inline-block text-sm font-semibold text-accent"
              >
                See the drive →
              </Link>
            </div>
          ))}
        </div>
      )}

      <p className="mt-8 text-sm text-muted">
        Adding a skill to your profile after practising it updates your match on
        every drive — matches are explained in words, never a percentage.
      </p>
    </div>
  );
}
