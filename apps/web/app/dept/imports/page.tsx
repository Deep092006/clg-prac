"use client";

// bulk import: upload a students file, preview, confirm, download credentials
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

const templateCsv = [
  "full_name,email,roll_number,department,batch,cgpa,tenth_percent,twelfth_percent,backlogs,gap_years,phone,skills",
  'Example Student,example@college.edu,21CSE001,CSE,2027,8.5,90,85,0,0,9876543210,"JavaScript, React"',
].join("\n");

export default function ImportsPage() {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState("");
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

  // file picked -> straight to preview
  async function onFile(file: File) {
    setBusy(true);
    setPreview(null);
    setResult(null);
    setDownloaded(false);
    setFileName(file.name);

    try {
      const form = new FormData();
      form.append("file", file);
      const data = await postForm<ImportPreview>(
        "/dept/imports/students/preview",
        form,
      );
      setPreview(data);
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
    setPreview(null);
    setResult(null);
    setDownloaded(false);
    setFileName("");
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <div>
      <PageHeader
        title="Bulk import"
        subtitle="Add many students from one CSV or Excel file"
      />

      <div className="card">
        <h2 className="text-lg font-bold">1. Upload students file</h2>
        <p className="mt-1 text-sm text-muted">
          Required columns: full name, email, roll number, department, batch.
          Headers like "Roll No" and "Branch" also work.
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
                const file = e.target.files?.[0];
                if (file) onFile(file);
              }}
            />
          </label>

          {fileName && <span className="text-sm text-muted">{fileName}</span>}
        </div>
      </div>

      {preview && (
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
              <button className="btn btn-ghost" onClick={reset}>
                Start over
              </button>
              {preview.counts.valid === 0 && (
                <span className="text-sm text-muted">
                  Fix the file and upload again — no valid rows yet.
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
