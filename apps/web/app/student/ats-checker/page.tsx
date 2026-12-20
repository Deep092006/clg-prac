// ats checker: score with explained breakdown plus ai role analysis
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";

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

const BAND_COLOR: Record<string, string> = {
  STRONG: "bg-green-100 text-green-700",
  OKAY: "bg-amber-100 text-amber-700",
  NEEDS_WORK: "bg-red-100 text-red-700",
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
      <p className="text-xs text-muted">
        Score journey: {ordered.map((r) => r.score).join(" → ")}
      </p>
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
        <p className="w-36 text-sm font-semibold">{label}</p>
        <div className="h-2.5 flex-1 rounded-full bg-neutral-100">
          <div
            className="h-2.5 rounded-full bg-blue-700"
            style={{
              width: `${(shown / max) * 100}%`,
              transition: "width 0.8s ease",
            }}
          />
        </div>
        <p className="text-sm text-muted">
          {points}/{max}
        </p>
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

      <div className="card mb-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Kis role ke against check karna hai?
          <select
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            value={driveId}
            onChange={(e) => setDriveId(e.target.value)}
          >
            <option value="">General fresher role</option>
            {drives.map((d) => (
              <option key={d.id} value={d.id}>
                {d.company.name} — {d.role_title}
              </option>
            ))}
          </select>
        </label>

        <button onClick={run} disabled={running} className="btn btn-primary">
          {running ? "Check chal raha hai..." : "Run ATS check"}
        </button>

        <Link href="/student/resume-builder" className="btn btn-ghost">
          Resume Builder kholo
        </Link>
      </div>

      {selected && c ? (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-center gap-5">
            <ScoreRing score={selected.score} band={selected.band} />

            <div className="min-w-52 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${BAND_COLOR[selected.band]}`}>
                  {BAND_LABEL[selected.band]}
                </span>
                <p className="text-sm text-muted">
                  {selected.report.targetLabel ??
                    (selected.report.companyName
                      ? `${selected.report.companyName} — ${selected.report.roleTitle}`
                      : selected.report.roleTitle)}
                </p>
              </div>
              <p className="mt-2 max-w-xl text-sm">
                {a?.verdict ??
                  "Instant report ready hai. AI deep analysis ke liye neeche dobara try karo."}
              </p>
            </div>

            <ScoreSparkline reports={reports} />
          </div>

          <div className="card space-y-4">
            <p className="font-bold">Score breakdown — har point kahan se aaya</p>

            <ComponentBar label="Skills match" points={c.skills.points} max={c.skills.max}>
              <div className="ml-36 mt-1.5 flex flex-wrap gap-1.5 text-xs">
                {c.skills.matched.map((s) => (
                  <span key={s} className="rounded-full bg-green-100 px-2 py-0.5 text-green-700">✓ {s}</span>
                ))}
                {c.skills.missing.map((s) => (
                  <span key={s} className="rounded-full bg-red-100 px-2 py-0.5 text-red-700">✗ {s}</span>
                ))}
                {c.skills.note && <span className="text-muted">{c.skills.note}</span>}
              </div>
            </ComponentBar>

            <ComponentBar label="Sections" points={c.sections.points} max={c.sections.max}>
              <p className="ml-36 mt-1 text-xs text-muted">
                Found: {c.sections.found.join(", ") || "none"}
                {c.sections.missing.length > 0 && ` · Missing: ${c.sections.missing.join(", ")}`}
              </p>
            </ComponentBar>

            <ComponentBar label="Numbers in bullets" points={c.quantified.points} max={c.quantified.max}>
              <p className="ml-36 mt-1 text-xs text-muted">
                {c.quantified.withNumbers} of {c.quantified.totalBullets} bullets have a number or result.
              </p>
            </ComponentBar>

            <ComponentBar label="Contact info" points={c.contact.points} max={c.contact.max}>
              <p className="ml-36 mt-1 text-xs text-muted">
                {c.contact.checks.map((x) => `${x.ok ? "✓" : "✗"} ${x.label}`).join(" · ")}
              </p>
            </ComponentBar>

            <ComponentBar label="Length" points={c.length.points} max={c.length.max}>
              <p className="ml-36 mt-1 text-xs text-muted">
                {c.length.words} words. {c.length.note}
              </p>
            </ComponentBar>
          </div>

          {!a && (
            <div className="card">
              <p className="font-bold">AI deep analysis abhi busy hai</p>
              <p className="mt-1 text-sm text-muted">
                Score aur breakdown upar ready hai — ye bina AI ke banta hai.
                AI wala hissa (top fixes, kamzor bullets) free-tier limit ki
                wajah se ruk gaya. Ek minute baad dobara Run karo, poora
                analysis mil jayega.
              </p>
              <button onClick={run} disabled={running} className="btn btn-primary mt-3">
                {running ? "Check chal raha hai..." : "AI analysis dobara try karo"}
              </button>
            </div>
          )}

          {a && (
          <>
          <div className="card">
            <p className="mb-2 font-bold">Top 3 fixes — pehle ye karo</p>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {a.topFixes.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ol>

            {a.missingKeywords.length > 0 && (
              <>
                <p className="mb-2 mt-4 font-bold">Missing keywords (role maangta hai, resume me nahi)</p>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {a.missingKeywords.map((k) => (
                    <span key={k} className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-700">{k}</span>
                  ))}
                </div>
              </>
            )}

            {a.roleFitNotes.length > 0 && (
              <>
                <p className="mb-2 mt-4 font-bold">Role fit notes</p>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {a.roleFitNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {a.weakBullets.length > 0 && (
            <div className="card">
              <p className="mb-3 font-bold">Kamzor bullets — better version ke saath</p>

              <div className="space-y-4">
                {a.weakBullets.map((w, i) => (
                  <div key={i} className="rounded-xl border border-neutral-200 p-3">
                    <p className="text-sm text-red-700">✗ {w.original}</p>
                    <p className="mt-2 text-sm text-green-800">✓ {w.better}</p>
                    <p className="mt-1 text-xs text-muted">{w.why}</p>
                    <button
                      onClick={() => copyText(w.better)}
                      className="mt-2 text-xs font-semibold text-accent"
                    >
                      Better version copy karo
                    </button>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-xs text-muted">
                [add number] wali jagah apna asli number bharna — AI number invent nahi karta.
              </p>
            </div>
          )}
          </>
          )}
        </div>
      ) : (
        <div className="card">
          <p className="text-sm text-muted">
            Abhi koi report nahi hai. Upar role choose karke Run dabao — active
            resume check hoga.
          </p>
        </div>
      )}

      {reports.length > 1 && (
        <div className="card mt-4">
          <p className="mb-2 font-bold">Purane checks</p>
          <div className="flex flex-wrap gap-2">
            {reports.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelected(r)}
                className={`rounded-full px-3 py-1.5 text-sm ${selected?.id === r.id ? "bg-neutral-900 text-white" : "border border-neutral-300 bg-white"}`}
              >
                {r.score}/100 · {r.report.companyName || "General"} ·{" "}
                {new Date(r.createdAt).toLocaleDateString("en-IN")}
                {r.report.aiStatus === "BUSY" ? " · AI pending" : ""}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
