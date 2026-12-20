// prepare: skill gaps with resources, full library, company packs, progress
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, get, apiError } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";

interface Profile {
  skills: { id: string; name: string }[];
}

interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category: string;
  type: string;
  difficulty: string;
  isFree: boolean;
  skillId: string | null;
  skillName: string | null;
  companyId: string | null;
  companyName: string | null;
  status: "TODO" | "DONE";
}

interface Library {
  resources: Resource[];
  categories: Record<string, { done: number; total: number }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  DSA: "DSA",
  APTITUDE: "Aptitude",
  CORE_CS: "Core CS",
  SQL: "SQL",
  WEB: "Web Dev",
  SYSTEM_DESIGN: "System Design",
  HR: "HR Prep",
  COMPANY: "Company-wise",
};

const CATEGORY_ORDER = [
  "DSA",
  "APTITUDE",
  "CORE_CS",
  "SQL",
  "WEB",
  "SYSTEM_DESIGN",
  "HR",
  "COMPANY",
];

function ResourceCard({
  r,
  onToggle,
}: {
  r: Resource;
  onToggle: (r: Resource) => void;
}) {
  return (
    <div className="card flex items-start gap-3">
      <input
        type="checkbox"
        checked={r.status === "DONE"}
        onChange={() => onToggle(r)}
        className="mt-1 h-4 w-4"
        title="Mark done"
      />

      <div className="flex-1">
        <a
          href={r.url}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-accent"
        >
          {r.title} ↗
        </a>

        {r.description && (
          <p className="mt-1 text-sm text-muted">{r.description}</p>
        )}

        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-full bg-neutral-100 px-2 py-0.5">{r.type}</span>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5">
            {r.difficulty}
          </span>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5">
            {r.isFree ? "Free" : "Freemium"}
          </span>
          {r.skillName && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">
              {r.skillName}
            </span>
          )}
          {r.companyName && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
              {r.companyName} pack
            </span>
          )}
          {r.status === "DONE" && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700">
              done
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PreparePage() {
  const toast = useToast();
  const [drives, setDrives] = useState<DriveSummary[] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [library, setLibrary] = useState<Library | null>(null);
  const [category, setCategory] = useState("ALL");
  const [company, setCompany] = useState("ALL");
  const [search, setSearch] = useState("");
  const [onlyGaps, setOnlyGaps] = useState(false);

  function loadLibrary() {
    get<Library>("/student/prepare/resources")
      .then(setLibrary)
      .catch(() => setLibrary({ resources: [], categories: {} }));
  }

  useEffect(() => {
    get<DriveSummary[]>("/student/drives").then(setDrives).catch(() => setDrives([]));
    get<Profile>("/student/profile").then(setProfile).catch(() => {});
    loadLibrary();
  }, []);

  async function toggle(r: Resource) {
    const next = r.status === "DONE" ? "TODO" : "DONE";

    try {
      await api.put(`/student/prepare/resources/${r.id}/progress`, {
        status: next,
      });
      loadLibrary();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (!drives || !library) return <Loading />;

  const mySkillIds = new Set((profile?.skills ?? []).map((s) => s.id));
  const eligible = drives.filter((d) => d.eligible);

  // one gap row per missing skill, nearest deadline first
  const gaps: { skill: string; skillId: string; company: string; role: string; driveId: string }[] = [];
  const seen = new Set<string>();

  for (const d of eligible) {
    for (const s of d.skills) {
      if (!mySkillIds.has(s.id) && !seen.has(s.id)) {
        seen.add(s.id);
        gaps.push({
          skill: s.name,
          skillId: s.id,
          company: d.company.name,
          role: d.role_title,
          driveId: d.id,
        });
      }
    }
  }

  const gapSkillIds = new Set(gaps.map((g) => g.skillId));

  const companies = [
    ...new Map(
      library.resources
        .filter((r) => r.companyId)
        .map((r) => [r.companyId as string, r.companyName as string]),
    ).entries(),
  ];

  const filtered = library.resources.filter((r) => {
    if (category !== "ALL" && r.category !== category) return false;
    if (company !== "ALL" && r.companyId !== company) return false;
    if (onlyGaps && (!r.skillId || !gapSkillIds.has(r.skillId))) return false;

    if (search.trim() !== "") {
      const q = search.toLowerCase();
      const hay = `${r.title} ${r.description ?? ""} ${r.skillName ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const totalDone = library.resources.filter((r) => r.status === "DONE").length;

  return (
    <div>
      <PageHeader
        title="Prepare"
        subtitle="Skill gaps first, then the full resource library. Tick things off as you finish them."
      />

      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <div>
          <p className="font-bold">AI Study Plan</p>
          <p className="text-sm text-muted">
            Deadline aur gaps dekh kar day-by-day plan — chat me refine bhi hota hai.
          </p>
        </div>
        <Link href="/student/study-plan" className="btn btn-primary ml-auto">
          Mera study plan →
        </Link>
      </div>

      <div className="card mb-6">
        <p className="font-bold">
          Overall progress — {totalDone} of {library.resources.length} resources done
        </p>
        <div className="mt-2 h-2.5 rounded-full bg-neutral-100">
          <div
            className="h-2.5 rounded-full bg-green-600"
            style={{
              width: `${library.resources.length ? (totalDone / library.resources.length) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      <h2 className="mb-3 text-lg font-bold">Your skill gaps</h2>

      {gaps.length === 0 ? (
        <EmptyState
          title="No skill gaps right now"
          hint="Your profile skills cover every drive you are eligible for. The library below still has plenty to sharpen."
        />
      ) : (
        <div className="space-y-3">
          {gaps.map((g) => {
            const tagged = library.resources
              .filter((r) => r.skillId === g.skillId)
              .slice(0, 3);

            return (
              <div key={g.skillId} className="card">
                <p className="font-bold">Practise {g.skill} basics — about 30 minutes</p>
                <p className="mt-1 text-sm text-muted">
                  For your {g.company} drive ({g.role}). Why: listed for the
                  drive, not on your profile yet.
                </p>

                {tagged.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {tagged.map((r) => (
                      <ResourceCard key={r.id} r={r} onToggle={toggle} />
                    ))}
                  </div>
                )}

                <Link
                  href={`/student/drives/${g.driveId}`}
                  className="mt-3 inline-block text-sm font-semibold text-accent"
                >
                  See the drive →
                </Link>
              </div>
            );
          })}
        </div>
      )}

      <h2 className="mb-3 mt-8 text-lg font-bold">Resource library</h2>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setCategory("ALL")}
          className={`rounded-full px-3 py-1.5 text-sm ${category === "ALL" ? "bg-neutral-900 text-white" : "border border-neutral-300 bg-white"}`}
        >
          All
        </button>

        {CATEGORY_ORDER.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-full px-3 py-1.5 text-sm ${category === c ? "bg-neutral-900 text-white" : "border border-neutral-300 bg-white"}`}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}

        {companies.length > 0 && (
          <select
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="ALL">All company packs</option>
            {companies.map(([id, name]) => (
              <option key={id} value={id}>
                {name} pack
              </option>
            ))}
          </select>
        )}

        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={onlyGaps}
            onChange={(e) => setOnlyGaps(e.target.checked)}
          />
          Only my gaps
        </label>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search resources..."
          className="ml-auto rounded-full border border-neutral-300 px-3 py-1.5 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No resources match"
          hint="Try a different category, or clear the search."
        />
      ) : (
        CATEGORY_ORDER.map((c) => {
          const rows = filtered.filter((r) => r.category === c);
          if (rows.length === 0) return null;

          const counts = library.categories[c];

          return (
            <div key={c} className="mb-6">
              <div className="mb-2 flex items-center gap-3">
                <h3 className="font-bold">{CATEGORY_LABELS[c]}</h3>

                {counts && (
                  <>
                    <span className="text-sm text-muted">
                      {counts.done} of {counts.total} done
                    </span>
                    <div className="h-2 w-32 rounded-full bg-neutral-100">
                      <div
                        className="h-2 rounded-full bg-green-600"
                        style={{ width: `${(counts.done / counts.total) * 100}%` }}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {rows.map((r) => (
                  <ResourceCard key={r.id} r={r} onToggle={toggle} />
                ))}
              </div>
            </div>
          );
        })
      )}

      <p className="mt-8 text-sm text-muted">
        Adding a skill to your profile after practising it updates your match on
        every drive — matches are explained in words, never a percentage.
      </p>
    </div>
  );
}
