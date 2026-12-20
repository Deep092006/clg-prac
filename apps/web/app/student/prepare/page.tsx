// prepare: skill gaps with resources, full library, company packs, progress
"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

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
    <Card padding={3}>
      <div className="flex items-start gap-3">
        <CheckboxInput
          label="Mark done"
          isLabelHidden
          value={r.status === "DONE"}
          onChange={() => onToggle(r)}
        />

        <div className="min-w-0 flex-1">
          <Link href={r.url} isExternalLink weight="semibold">
            {r.title} ↗
          </Link>

          {r.description && (
            <Text type="supporting" color="secondary" display="block">
              {r.description}
            </Text>
          )}

          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="neutral" label={r.type} />
            <Badge variant="neutral" label={r.difficulty} />
            <Badge variant="neutral" label={r.isFree ? "Free" : "Freemium"} />
            {r.skillName && <Badge variant="blue" label={r.skillName} />}
            {r.companyName && (
              <Badge variant="warning" label={`${r.companyName} pack`} />
            )}
            {r.status === "DONE" && <Badge variant="success" label="done" />}
          </div>
        </div>
      </div>
    </Card>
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

      <div className="mb-4">
        <Card padding={4}>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <Text weight="semibold" display="block">
                AI Study Plan
              </Text>
              <Text type="supporting" color="secondary" display="block">
                Deadline aur gaps dekh kar day-by-day plan — chat me refine bhi hota hai.
              </Text>
            </div>
            <div className="ml-auto">
              <Button
                label="Mera study plan →"
                variant="primary"
                href="/student/study-plan"
                as={NextLink}
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="mb-6">
        <Card padding={4}>
          <Text weight="semibold" display="block">
            Overall progress — {totalDone} of {library.resources.length} resources done
          </Text>
          <div className="mt-2">
            <ProgressBar
              label="Overall progress"
              isLabelHidden
              value={totalDone}
              max={library.resources.length || 1}
              variant="success"
            />
          </div>
        </Card>
      </div>

      <Heading level={2}>Your skill gaps</Heading>

      <div className="mt-3">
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
                <Card key={g.skillId} padding={4}>
                  <Text weight="semibold" display="block">
                    Practise {g.skill} basics — about 30 minutes
                  </Text>
                  <Text type="supporting" color="secondary" display="block">
                    For your {g.company} drive ({g.role}). Why: listed for the
                    drive, not on your profile yet.
                  </Text>

                  {tagged.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {tagged.map((r) => (
                        <ResourceCard key={r.id} r={r} onToggle={toggle} />
                      ))}
                    </div>
                  )}

                  <div className="mt-3">
                    <Link
                      href={`/student/drives/${g.driveId}`}
                      as={NextLink}
                      weight="semibold"
                      type="supporting"
                    >
                      See the drive →
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-8">
        <Heading level={2}>Resource library</Heading>
      </div>

      <div className="mb-4 mt-3 flex flex-wrap items-center gap-2">
        <Button
          label="All"
          size="sm"
          variant={category === "ALL" ? "primary" : "secondary"}
          onClick={() => setCategory("ALL")}
        />

        {CATEGORY_ORDER.map((c) => (
          <Button
            key={c}
            label={CATEGORY_LABELS[c]}
            size="sm"
            variant={category === c ? "primary" : "secondary"}
            onClick={() => setCategory(c)}
          />
        ))}

        {companies.length > 0 && (
          <Selector
            label="Company pack"
            isLabelHidden
            size="sm"
            value={company}
            onChange={(v) => setCompany(v ?? "ALL")}
            options={[
              { value: "ALL", label: "All company packs" },
              ...companies.map(([id, name]) => ({
                value: id,
                label: `${name} pack`,
              })),
            ]}
          />
        )}

        <CheckboxInput
          label="Only my gaps"
          value={onlyGaps}
          onChange={(checked) => setOnlyGaps(checked)}
        />

        <div className="ml-auto">
          <TextInput
            label="Search resources"
            isLabelHidden
            type="search"
            value={search}
            onChange={(v) => setSearch(v)}
            placeholder="Search resources..."
          />
        </div>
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
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <Heading level={3}>{CATEGORY_LABELS[c]}</Heading>

                {counts && (
                  <>
                    <Text type="supporting" color="secondary">
                      {counts.done} of {counts.total} done
                    </Text>
                    <div className="w-32">
                      <ProgressBar
                        label={`${CATEGORY_LABELS[c]} progress`}
                        isLabelHidden
                        value={counts.done}
                        max={counts.total || 1}
                        variant="success"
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

      <Text type="supporting" color="secondary" display="block">
        Adding a skill to your profile after practising it updates your match on
        every drive — matches are explained in words, never a percentage.
      </Text>
    </div>
  );
}
