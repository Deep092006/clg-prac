"use client";

// bulk import: upload, map columns if needed, preview, confirm, credentials
import { useRef, useState } from "react";
import { post, postForm, downloadFile, apiError } from "@/lib/api";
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
  status: string;
  counts: { total: number; valid: number; duplicate: number; error: number };
  rows: ImportRow[];
}

interface ImportResult {
  imported: number;
  failed: number;
  credentials_available: boolean;
}

interface ParseResult {
  headers: string[];
  suggested_mapping: Record<string, string>;
  missing_required: string[];
  total_rows: number;
  sample: Record<string, string>;
}

// fields the import understands, required ones first
const fields: { key: string; label: string; required: boolean }[] = [
  { key: "full_name", label: "Full name", required: true },
  { key: "email", label: "Email", required: true },
  { key: "roll_number", label: "Roll number", required: true },
  { key: "department", label: "Department", required: true },
  { key: "batch", label: "Batch", required: true },
  { key: "cgpa", label: "CGPA", required: false },
  { key: "backlogs", label: "Backlogs", required: false },
  { key: "gap_years", label: "Gap years", required: false },
  { key: "phone", label: "Phone", required: false },
  { key: "skills", label: "Skills", required: false },
];

const templateCsv = [
  "full_name,email,roll_number,department,batch,cgpa,backlogs,gap_years,phone,skills",
  'Example Student,example@college.edu,21CSE001,CSE,2027,8.5,0,0,9876543210,"JavaScript, React"',
].join("\n");

export default function ImportsPage() {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [showMapping, setShowMapping] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [busy, setBusy] = useState(false);

  // save the template csv in the browser
  function downloadTemplate() {
    const blob = new Blob([templateCsv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "students-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  // run the preview with a column mapping
  async function runPreview(
    chosenFile: File,
    chosenMapping: Record<string, string>,
  ) {
    const form = new FormData();
    form.append("file", chosenFile);
    form.append("mapping", JSON.stringify(chosenMapping));
    const data = await postForm<ImportPreview>(
      "/dept/imports/students/preview",
      form,
    );
    setPreview(data);
  }

  // file picked -> read headers; map by hand if something is missing
  async function onFile(chosen: File) {
    setBusy(true);
    setFile(chosen);
    setParsed(null);
    setPreview(null);
    setResult(null);
    setDownloaded(false);
    setShowMapping(false);

    try {
      const form = new FormData();
      form.append("file", chosen);
      const data = await postForm<ParseResult>(
        "/dept/imports/students/parse",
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

  // preview from the mapping screen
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

  // create the students from the valid rows
  async function confirmImport() {
    if (!preview) return;
    setBusy(true);

    try {
      const data = await post<ImportResult>(
        `/dept/imports/${preview.id}/confirm`,
      );
      setResult(data);
      toast(`${data.imported} students imported`);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  // credentials csv can be downloaded only once
  async function downloadCredentials() {
    if (!preview) return;

    try {
      await downloadFile(
        `/dept/imports/${preview.id}/credentials`,
        "import-credentials.csv",
      );
      setDownloaded(true);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  function reset() {
    setFile(null);
    setParsed(null);
    setMapping({});
    setShowMapping(false);
    setPreview(null);
    setResult(null);
    setDownloaded(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  const missingRequired = fields.filter(
    (f) => f.required && !mapping[f.key],
  );

  return (
    <div>
      <PageHeader
        title="Bulk import"
        subtitle="Add many students from one CSV or Excel file"
      />

      <div className="card">
        <h2 className="text-lg font-bold">1. Upload students file</h2>
        <p className="mt-1 text-sm text-muted">
          Required: full name, email, roll number, department, batch. If your
          file uses different headers, you can map the columns in the next
          step.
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
            Tell PlacePath which column in your file holds what. Columns we
            recognised are already filled in.
          </p>

          {missingRequired.length > 0 && (
            <p className="mt-3 text-sm text-danger">
              Still missing:{" "}
              {missingRequired.map((f) => f.label).join(", ")}
            </p>
          )}

          <div className="mt-4 space-y-3">
            {fields.map((field) => (
              <div
                key={field.key}
                className="grid items-center gap-2 sm:grid-cols-[180px_1fr]"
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
              disabled={busy || missingRequired.length > 0}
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
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2 pr-3 font-medium">Row</th>
                  <th className="py-2 pr-3 font-medium">Name</th>
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Roll</th>
                  <th className="py-2 pr-3 font-medium">Dept</th>
                  <th className="py-2 pr-3 font-medium">Batch</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Message</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.row_number} className="border-b border-border">
                    <td className="py-2 pr-3">{row.row_number}</td>
                    <td className="py-2 pr-3">{row.data.full_name ?? "—"}</td>
                    <td className="py-2 pr-3">{row.data.email ?? "—"}</td>
                    <td className="py-2 pr-3">{row.data.roll_number ?? "—"}</td>
                    <td className="py-2 pr-3">{row.data.department ?? "—"}</td>
                    <td className="py-2 pr-3">{row.data.batch ?? "—"}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="py-2 text-muted">{row.message ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!result && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                className="btn btn-primary"
                disabled={busy || preview.counts.valid === 0}
                onClick={confirmImport}
              >
                {busy
                  ? "Importing…"
                  : `Import ${preview.counts.valid} valid students`}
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
              {preview.counts.valid === 0 && (
                <span className="text-sm text-muted">
                  No valid rows yet — check the mapping or fix the file.
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {result && (
        <div className="card mt-4">
          <h2 className="text-lg font-bold">3. Done</h2>
          <p className="mt-1 text-sm">
            <b>{result.imported}</b> students imported
            {result.failed > 0 && (
              <>
                , <b>{result.failed}</b> failed
              </>
            )}
            . Each student got a temp password that works for 7 days.
          </p>

          {result.credentials_available && (
            <div className="mt-4">
              <button
                className="btn btn-primary"
                disabled={downloaded}
                onClick={downloadCredentials}
              >
                {downloaded
                  ? "Credentials downloaded"
                  : "Download credentials CSV"}
              </button>
              <p className="mt-2 text-sm text-muted">
                This file has every temp password. It can be downloaded only
                once — keep it safe and share passwords privately.
              </p>
            </div>
          )}

          <button className="btn btn-ghost mt-4" onClick={reset}>
            Import another file
          </button>
        </div>
      )}
    </div>
  );
}
