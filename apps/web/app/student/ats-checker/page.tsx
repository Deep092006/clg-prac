// ats checker: score with explained breakdown plus ai role analysis
"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";

interface Report {
  id: string;
  driveId: string | null;
  score: number;
  band: string;
  createdAt: string;
  report: {
    roleTitle: string;
    companyName: string;
    targetLabel?: string;
    aiStatus?: string;
    components: {
      skills: { points: number; max: number; matched: string[]; missing: string[]; note?: string };
      sections: { points: number; max: number; found: string[]; missing: string[] };
      quantified: { points: number; max: number; withNumbers: number; totalBullets: number };
      contact: { points: number; max: number; checks: { label: string; ok: boolean }[] };
      length: { points: number; max: number; words: number; note: string };
    };
    analysis: {
      verdict: string;
      topFixes: string[];
      weakBullets: { original: string; better: string; why: string }[];
      missingKeywords: string[];
      roleFitNotes: string[];
    } | null;
  };
}

const BAND_LABEL: Record<string, string> = {
  STRONG: "Strong",
  OKAY: "Okay",
  NEEDS_WORK: "Needs work",
};

const BAND_VARIANT: Record<string, "success" | "warning" | "error"> = {
  STRONG: "success",
  OKAY: "warning",
  NEEDS_WORK: "error",
};

// animated score ring: fills up when the report opens
function ScoreRing({ score, band }: { score: number; band: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setShown(score), 80);
    return () => clearTimeout(t);
  }, [score]);

  const radius = 52;
  const circle = 2 * Math.PI * radius;
  const color = band === "STRONG" ? "#16a34a" : band === "OKAY" ? "#d97706" : "#dc2626";

  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circle}
          strokeDashoffset={circle - (shown / 100) * circle}
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-3xl font-bold">{score}</p>
        <p className="text-xs text-muted">out of 100</p>
      </div>
    </div>
  );
}

// score history as a small line chart: progress over checks
function ScoreSparkline({ reports }: { reports: Report[] }) {
  const ordered = [...reports].reverse();
  if (ordered.length < 2) return null;

  const w = 260;
  const h = 64;
  const step = w / (ordered.length - 1);

  const points = ordered
    .map((r, i) => `${i * step},${h - (r.score / 100) * (h - 10) - 5}`)
    .join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-64">
        <polyline points={points} fill="none" stroke="#1d4ed8" strokeWidth="2.5" strokeLinejoin="round" />
        {ordered.map((r, i) => (
          <circle
            key={r.id}
            cx={i * step}
            cy={h - (r.score / 100) * (h - 10) - 5}
            r="3.5"
            fill="#1d4ed8"
          />
        ))}
      </svg>
      <Text type="supporting" color="secondary" display="block">
        Score journey: {ordered.map((r) => r.score).join(" → ")}
      </Text>
    </div>
  );
}

function ComponentBar({
  label,
  points,
  max,
  children,
}: {
  label: string;
  points: number;
  max: number;
  children?: React.ReactNode;
}) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setShown(points), 120);
    return () => clearTimeout(t);
  }, [points]);

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="w-36 shrink-0">
          <Text weight="semibold">{label}</Text>
        </span>
        <div className="h-2.5 flex-1 rounded-full bg-neutral-100">
          <div
            className="h-2.5 rounded-full bg-blue-700"
            style={{
              width: `${(shown / max) * 100}%`,
              transition: "width 0.8s ease",
            }}
          />
        </div>
        <Text type="supporting" color="secondary">
          {points}/{max}
        </Text>
      </div>
      {children}
    </div>
  );
}

export default function AtsCheckerPage() {
  const toast = useToast();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [driveId, setDriveId] = useState("");
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);

  function load() {
    get<Report[]>("/student/ats-check")
      .then((r) => {
        setReports(r);
        setSelected((prev) => prev ?? r[0] ?? null);
      })
      .catch(() => setReports([]));
  }

  useEffect(() => {
    load();
    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrives([]));
  }, []);

  async function run() {
    setRunning(true);
    try {
      const res = await api.post("/student/ats-check", {
        driveId: driveId || undefined,
      });
      setSelected(res.data.data);
      load();

      if (res.data.data.report.aiStatus === "BUSY") {
        toast("Score ready — AI analysis busy hai, ek minute baad dobara try karo");
      } else {
        toast("ATS report ready");
      }
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setRunning(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied — Resume Builder me paste kar do");
    } catch {
      toast("Copy failed, manually select kar lo", "error");
    }
  }

  if (!reports) return <Loading />;

  const c = selected?.report.components;
  const a = selected?.report.analysis;

  return (
    <div>
      <PageHeader
        title="Resume ATS Checker"
        subtitle="Score har point ke explanation ke saath, aur AI ka deep analysis tumhare target role ke against."
      />

      <div className="mb-6">
        <Card padding={4}>
          <div className="flex flex-wrap items-end gap-3">
            <Selector
              label="Kis role ke against check karna hai?"
              placeholder="General fresher role"
              value={driveId || undefined}
              onChange={(v) => setDriveId(v ?? "")}
              options={drives.map((d) => ({
                value: d.id,
                label: `${d.company.name} — ${d.role_title}`,
              }))}
            />

            <Button
              label={running ? "Check chal raha hai..." : "Run ATS check"}
              variant="primary"
              isLoading={running}
              onClick={run}
            />

            <Button
              label="Resume Builder kholo"
              variant="ghost"
              href="/student/resume-builder"
              as={NextLink}
            />
          </div>
        </Card>
      </div>

      {selected && c ? (
        <div className="space-y-4">
          <Card padding={4}>
            <div className="flex flex-wrap items-center gap-5">
              <ScoreRing score={selected.score} band={selected.band} />

              <div className="min-w-52 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={BAND_VARIANT[selected.band] ?? "neutral"}
                    label={BAND_LABEL[selected.band]}
                  />
                  <Text type="supporting" color="secondary">
                    {selected.report.targetLabel ??
                      (selected.report.companyName
                        ? `${selected.report.companyName} — ${selected.report.roleTitle}`
                        : selected.report.roleTitle)}
                  </Text>
                </div>
                <div className="mt-2 max-w-xl">
                  <Text display="block">
                    {a?.verdict ??
                      "Instant report ready hai. AI deep analysis ke liye neeche dobara try karo."}
                  </Text>
                </div>
              </div>

              <ScoreSparkline reports={reports} />
            </div>
          </Card>

          <Card padding={4}>
            <div className="space-y-4">
              <Heading level={3}>
                Score breakdown — har point kahan se aaya
              </Heading>

              <ComponentBar label="Skills match" points={c.skills.points} max={c.skills.max}>
                <div className="ml-36 mt-1.5 flex flex-wrap items-center gap-1.5">
                  {c.skills.matched.map((s) => (
                    <Badge key={s} variant="success" label={`✓ ${s}`} />
                  ))}
                  {c.skills.missing.map((s) => (
                    <Badge key={s} variant="error" label={`✗ ${s}`} />
                  ))}
                  {c.skills.note && (
                    <Text type="supporting" color="secondary">
                      {c.skills.note}
                    </Text>
                  )}
                </div>
              </ComponentBar>

              <ComponentBar label="Sections" points={c.sections.points} max={c.sections.max}>
                <div className="ml-36 mt-1">
                  <Text type="supporting" color="secondary" display="block">
                    Found: {c.sections.found.join(", ") || "none"}
                    {c.sections.missing.length > 0 && ` · Missing: ${c.sections.missing.join(", ")}`}
                  </Text>
                </div>
              </ComponentBar>

              <ComponentBar label="Numbers in bullets" points={c.quantified.points} max={c.quantified.max}>
                <div className="ml-36 mt-1">
                  <Text type="supporting" color="secondary" display="block">
                    {c.quantified.withNumbers} of {c.quantified.totalBullets} bullets have a number or result.
                  </Text>
                </div>
              </ComponentBar>

              <ComponentBar label="Contact info" points={c.contact.points} max={c.contact.max}>
                <div className="ml-36 mt-1">
                  <Text type="supporting" color="secondary" display="block">
                    {c.contact.checks.map((x) => `${x.ok ? "✓" : "✗"} ${x.label}`).join(" · ")}
                  </Text>
                </div>
              </ComponentBar>

              <ComponentBar label="Length" points={c.length.points} max={c.length.max}>
                <div className="ml-36 mt-1">
                  <Text type="supporting" color="secondary" display="block">
                    {c.length.words} words. {c.length.note}
                  </Text>
                </div>
              </ComponentBar>
            </div>
          </Card>

          {!a && (
            <Card padding={4}>
              <Heading level={3}>AI deep analysis abhi busy hai</Heading>
              <Text type="supporting" color="secondary" display="block">
                Score aur breakdown upar ready hai — ye bina AI ke banta hai.
                AI wala hissa (top fixes, kamzor bullets) free-tier limit ki
                wajah se ruk gaya. Ek minute baad dobara Run karo, poora
                analysis mil jayega.
              </Text>
              <div className="mt-3">
                <Button
                  label={running ? "Check chal raha hai..." : "AI analysis dobara try karo"}
                  variant="primary"
                  isLoading={running}
                  onClick={run}
                />
              </div>
            </Card>
          )}

          {a && (
          <>
          <Card padding={4}>
            <Heading level={3}>Top 3 fixes — pehle ye karo</Heading>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {a.topFixes.map((f, i) => (
                <li key={i}>
                  <Text>{f}</Text>
                </li>
              ))}
            </ol>

            {a.missingKeywords.length > 0 && (
              <>
                <div className="mt-4">
                  <Heading level={3}>
                    Missing keywords (role maangta hai, resume me nahi)
                  </Heading>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {a.missingKeywords.map((k) => (
                    <Badge key={k} variant="warning" label={k} />
                  ))}
                </div>
              </>
            )}

            {a.roleFitNotes.length > 0 && (
              <>
                <div className="mt-4">
                  <Heading level={3}>Role fit notes</Heading>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {a.roleFitNotes.map((n, i) => (
                    <li key={i}>
                      <Text>{n}</Text>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          {a.weakBullets.length > 0 && (
            <Card padding={4}>
              <Heading level={3}>
                Kamzor bullets — better version ke saath
              </Heading>

              <div className="mt-3 space-y-4">
                {a.weakBullets.map((w, i) => (
                  <Card key={i} padding={3} variant="muted">
                    <Text display="block">
                      <span className="text-red-700">✗ {w.original}</span>
                    </Text>
                    <Text display="block">
                      <span className="text-green-800">✓ {w.better}</span>
                    </Text>
                    <Text type="supporting" color="secondary" display="block">
                      {w.why}
                    </Text>
                    <div className="mt-2">
                      <Button
                        label="Better version copy karo"
                        variant="ghost"
                        size="sm"
                        onClick={() => copyText(w.better)}
                      />
                    </div>
                  </Card>
                ))}
              </div>

              <Text type="supporting" color="secondary" display="block">
                [add number] wali jagah apna asli number bharna — AI number invent nahi karta.
              </Text>
            </Card>
          )}
          </>
          )}
        </div>
      ) : (
        <Card padding={4}>
          <Text type="supporting" color="secondary" display="block">
            Abhi koi report nahi hai. Upar role choose karke Run dabao — active
            resume check hoga.
          </Text>
        </Card>
      )}

      {reports.length > 1 && (
        <div className="mt-4">
          <Card padding={4}>
            <Heading level={3}>Purane checks</Heading>
            <div className="mt-2 flex flex-wrap gap-2">
              {reports.map((r) => (
                <Button
                  key={r.id}
                  label={`${r.score}/100 · ${r.report.companyName || "General"} · ${new Date(r.createdAt).toLocaleDateString("en-IN")}${r.report.aiStatus === "BUSY" ? " · AI pending" : ""}`}
                  size="sm"
                  variant={selected?.id === r.id ? "primary" : "secondary"}
                  onClick={() => setSelected(r)}
                />
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
