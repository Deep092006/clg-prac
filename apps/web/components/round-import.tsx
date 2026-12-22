"use client";

// round results import: upload, map if needed, preview, apply
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { get, post, postForm, apiError } from "@/lib/api";
import { PageHeader, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

interface ImportRow {
  row_number: number;
  status: string;
  message: string | null;
  data: Record<string, string>;
}

interface ImportPreview {
  id: string;
  counts: { total: number; valid: number; duplicate: number; error: number };
  rows: ImportRow[];
}

interface ParseResult {
  headers: string[];
  suggested_mapping: Record<string, string>;
  missing_required: string[];
  total_rows: number;
  sample: Record<string, string>;
}

interface Round {
  id: string;
  name: string;
}

// fields a results file can hold
const fields: { key: string; label: string; required: boolean }[] = [
  { key: "roll_number", label: "Roll number", required: false },
  { key: "email", label: "Email", required: false },
  { key: "result", label: "Result (PASS / FAIL / ABSENT)", required: true },
  { key: "score", label: "Score", required: false },
  { key: "note", label: "Note", required: false },
];

const templateCsv = [
  "roll_number,result,score,note",
  "21CSE001,PASS,88,",
  "21CSE002,ABSENT,,",
].join("\n");

// shared round-results import: dept, company (own drive) and admin
export function RoundImport({
  driveId,
  roundId,
  basePath,
}: {
  driveId: string;
  roundId: string;
  basePath: string;
}) {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [roundName, setRoundName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [showMapping, setShowMapping] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [applied, setApplied] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    get<Round[]>(`/dept/drives/${driveId}/rounds`)
      .then((rounds) => {
        const round = rounds.find((r) => r.id === roundId);
        if (round) setRoundName(round.name);
      })
      .catch(() => {});
  }, [driveId, roundId]);

  function downloadTemplate() {
    const blob = new Blob([templateCsv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "round-results-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function runPreview(
    chosenFile: File,
    chosenMapping: Record<string, string>,
  ) {
    const form = new FormData();
    form.append("file", chosenFile);
    form.append("mapping", JSON.stringify(chosenMapping));
    const data = await postForm<ImportPreview>(
      `/dept/imports/rounds/${roundId}/preview`,
      form,
    );
    setPreview(data);
  }

  async function onFile(chosen: File) {
    setBusy(true);
    setFile(chosen);
    setParsed(null);
    setPreview(null);
    setApplied(null);
    setShowMapping(false);

    try {
      const form = new FormData();
      form.append("file", chosen);
      const data = await postForm<ParseResult>(
        `/dept/imports/rounds/${roundId}/parse`,
        form,
      );
      setParsed(data);
      setMapping(data.suggested_mapping);

      if (data.missing_required.length === 0) {
        await runPreview(chosen, data.suggested_mapping);
      } else {
        setShowMapping(true);
      }
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function previewFromMapping() {
    if (!file) return;
    setBusy(true);

    try {
      await runPreview(file, mapping);
      setShowMapping(false);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!preview) return;
    setBusy(true);

    try {
      const data = await post<{ imported: number }>(
        `/dept/imports/${preview.id}/confirm`,
      );
      setApplied(data.imported);
      toast(`${data.imported} results applied`);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setFile(null);
    setParsed(null);
    setMapping({});
    setShowMapping(false);
    setPreview(null);
    setApplied(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  // result plus roll or email must be mapped
  const mappingReady =
    Boolean(mapping.result) &&
    Boolean(mapping.roll_number || mapping.email);

  return (
    <div>
      <PageHeader
        title={`Import results — ${roundName || "round"}`}
        subtitle="Upload PASS / FAIL / ABSENT for many students at once"
        action={
          <Link href={`${basePath}/drives/${driveId}`} className="btn btn-ghost">
            Back to drive
          </Link>
        }
      />

      <div className="card">
        <h2 className="text-lg font-bold">1. Upload results file</h2>
        <p className="mt-1 text-sm text-muted">
          One row per student: roll number (or email) and result. Only
          shortlisted students can receive results. ABSENT can be corrected
          by importing again.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="btn btn-ghost" onClick={downloadTemplate}>
            Download template CSV
          </button>

          <label className="btn btn-primary cursor-pointer">
            {busy ? "Checking file…" : "Choose CSV or XLSX file"}
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                if (chosen) onFile(chosen);
              }}
            />
          </label>

          {file && <span className="text-sm text-muted">{file.name}</span>}
        </div>
      </div>

      {parsed && showMapping && (
        <div className="card mt-4">
          <h2 className="text-lg font-bold">2. Map your columns</h2>
          <p className="mt-1 text-sm text-muted">
            Result plus roll number (or email) are required.
          </p>

          <div className="mt-4 space-y-3">
            {fields.map((field) => (
              <div
                key={field.key}
                className="grid items-center gap-2 sm:grid-cols-[220px_1fr]"
              >
                <span className="text-sm font-medium">
                  {field.label}
                  {field.required && <span className="text-danger"> *</span>}
                </span>
                <select
                  className="input"
                  value={mapping[field.key] ?? ""}
                  onChange={(e) =>
                    setMapping({ ...mapping, [field.key]: e.target.value })
                  }
                >
                  <option value="">— not in file —</option>
                  {parsed.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                      {parsed.sample[header]
                        ? ` (e.g. ${parsed.sample[header]})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              className="btn btn-primary"
              disabled={busy || !mappingReady}
              onClick={previewFromMapping}
            >
              {busy ? "Checking…" : "Preview import"}
            </button>
            <button className="btn btn-ghost" onClick={reset}>
              Start over
            </button>
          </div>
        </div>
      )}

      {preview && !showMapping && (
        <div className="card mt-4">
          <h2 className="text-lg font-bold">2. Preview</h2>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="badge bg-successsoft text-success">
              {preview.counts.valid} valid
            </span>
            <span className="badge bg-warningsoft text-warning">
              {preview.counts.duplicate} duplicate
            </span>
            <span className="badge bg-dangersoft text-danger">
              {preview.counts.error} error
            </span>
            <span className="badge bg-surface2 text-muted">
              {preview.counts.total} total rows
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2 pr-3 font-medium">Row</th>
                  <th className="py-2 pr-3 font-medium">Student</th>
                  <th className="py-2 pr-3 font-medium">Result</th>
                  <th className="py-2 pr-3 font-medium">Score</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Message</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.row_number} className="border-b border-border">
                    <td className="py-2 pr-3">{row.row_number}</td>
                    <td className="py-2 pr-3">
                      {row.data.roll_number || row.data.email || "—"}
                    </td>
                    <td className="py-2 pr-3">{row.data.result || "—"}</td>
                    <td className="py-2 pr-3">{row.data.score || "—"}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="py-2 text-muted">{row.message ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {applied === null && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                className="btn btn-primary"
                disabled={busy || preview.counts.valid === 0}
                onClick={confirmImport}
              >
                {busy
                  ? "Applying…"
                  : `Apply ${preview.counts.valid} results`}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => setShowMapping(true)}
              >
                Adjust column mapping
              </button>
              <button className="btn btn-ghost" onClick={reset}>
                Start over
              </button>
            </div>
          )}
        </div>
      )}

      {applied !== null && (
        <div className="card mt-4">
          <h2 className="text-lg font-bold">3. Done</h2>
          <p className="mt-1 text-sm">
            <b>{applied}</b> results applied. PASS students moved to the next
            stage, FAIL students were rejected, ABSENT stays correctable.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`${basePath}/drives/${driveId}`} className="btn btn-primary">
              Back to drive
            </Link>
            <button className="btn btn-ghost" onClick={reset}>
              Import another file
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
