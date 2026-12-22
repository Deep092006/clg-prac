"use client";

// bulk import: upload, map columns if needed, preview, confirm, credentials
import { useRef, useState } from "react";
import { post, postForm, downloadFile, apiError } from "@/lib/api";
import { useToast } from "@/components/toast";
import { Check, Lock, Users } from "lucide-react";
import {
  cardStyle,
  claySmallShadow,
  fredoka,
  ink,
  inputStyle,
  labelStyle,
  lavender,
  muted,
  softBtn,
} from "@/components/admin-clay";
import {
  ConfirmBar,
  CountChip,
  DropHint,
  FileButtons,
  ImportTitle,
  RowsToFix,
  StatusPill,
  StepsBar,
  butterBg,
  butterText,
  confirmPrimary,
  confirmSoft,
  danger,
  mintBg,
  mintText,
  peachBg,
} from "@/components/import-clay";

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

  const step = result ? 3 : preview || showMapping ? 2 : 1;
  const mappedCount = fields.filter((f) => f.required && mapping[f.key]).length;
  const requiredCount = fields.filter((f) => f.required).length;

  return (
    <div style={{ color: ink }}>
      <ImportTitle
        crumb="ADMIN / IMPORTS"
        title="Bulk import students"
        subtitle="Add many students from one CSV or Excel file. Preview first — nothing is created until you confirm."
      />

      <StepsBar
        labels={["Upload", "Map & preview", "Import & credentials"]}
        current={step as 1 | 2 | 3}
      />

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {/* students file */}
        <div style={{ ...cardStyle, borderRadius: 28 }} className="lg:!rounded-[32px]">
          <h2
            className="flex items-center gap-2 text-[18px] lg:text-[20px]"
            style={{ fontFamily: fredoka, fontWeight: 600 }}
          >
            <Users size={20} style={{ color: "#5F3FE0" }} />
            1 · Students file
          </h2>

          {file ? (
            <>
              <p className="mt-3 break-all text-[15px] font-bold">{file.name}</p>
              <p className="mt-1 text-[13.5px]" style={{ color: muted }}>
                {parsed
                  ? `${parsed.total_rows} rows · ${
                      missingRequired.length === 0
                        ? "all required columns mapped ✓"
                        : `${mappedCount} of ${requiredCount} required columns mapped`
                    }`
                  : "Checking the file…"}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: muted }}>
                Required: full name, email, roll number, department, batch.
                Different headers? Map them — recognised columns are pre-filled.
              </p>
              <DropHint text="CSV or XLSX — preview shows every row before anything is created." />
            </>
          )}

          <div className="mt-4">
            <FileButtons
              busy={busy}
              hasFile={Boolean(file)}
              onTemplate={downloadTemplate}
              onFile={onFile}
              inputRef={fileInput}
            />
          </div>
        </div>

        {/* column mapping summary / editor */}
        <div style={{ ...cardStyle, borderRadius: 28 }} className="lg:!rounded-[32px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              className="text-[18px] lg:text-[20px]"
              style={{ fontFamily: fredoka, fontWeight: 600 }}
            >
              Column mapping
            </h2>
            {parsed && missingRequired.length === 0 && (
              <span
                className="inline-flex min-h-8 items-center rounded-full px-3.5 text-[12.5px] font-bold"
                style={{ background: mintBg, color: mintText }}
              >
                All required mapped ✓
              </span>
            )}
          </div>

          {!parsed && (
            <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: muted }}>
              Upload a file and PlacePath matches your headers to full name,
              email, roll, department and batch. You can adjust anything
              before previewing.
            </p>
          )}

          {parsed && !showMapping && (
            <>
              <div className="mt-3 space-y-2.5">
                {fields
                  .filter((f) => f.required)
                  .map((field) => (
                    <div
                      key={field.key}
                      className="flex items-center gap-3 text-[14px]"
                    >
                      <span className="w-28 shrink-0 font-semibold">
                        {field.label} *
                      </span>
                      {mapping[field.key] ? (
                        <span className="flex min-w-0 items-center gap-1.5" style={{ color: muted }}>
                          <Check size={16} strokeWidth={3} style={{ color: mintText }} />
                          <span className="truncate">{mapping[field.key]}</span>
                        </span>
                      ) : (
                        <span style={{ color: danger }}>not mapped</span>
                      )}
                    </div>
                  ))}
              </div>
              <button
                type="button"
                onClick={() => setShowMapping(true)}
                className="mt-4 inline-flex min-h-11 items-center rounded-full px-5 text-[14.5px]"
                style={{ ...softBtn, minHeight: 44 }}
              >
                Adjust mapping
              </button>
            </>
          )}

          {parsed && showMapping && (
            <>
              <p className="mt-2 text-[13.5px]" style={{ color: muted }}>
                Tell PlacePath which column holds what. Recognised columns are
                already filled in.
              </p>
              {missingRequired.length > 0 && (
                <p className="mt-2 text-[13.5px] font-semibold" style={{ color: danger }}>
                  Still missing: {missingRequired.map((f) => f.label).join(", ")}
                </p>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.key}>
                    <label style={labelStyle}>
                      {field.label}
                      {field.required && <span style={{ color: danger }}> *</span>}
                    </label>
                    <select
                      style={{ ...inputStyle, height: 48, fontSize: 15 }}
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
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy || missingRequired.length > 0}
                  onClick={previewFromMapping}
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full px-5 text-[15px] disabled:opacity-50 sm:flex-none"
                  style={confirmPrimary}
                >
                  {busy ? "Checking…" : "Preview import"}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full px-5 text-[15px] sm:flex-none"
                  style={confirmSoft}
                >
                  Start over
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {preview && !showMapping && (
        <>
          {/* counts, mobile first like the figma frame */}
          <div
            className="mt-4 rounded-[28px] p-4 lg:hidden"
            style={{ background: "#fff", boxShadow: claySmallShadow }}
          >
            <div className="flex flex-wrap gap-2">
              <CountChip value={preview.counts.valid} label="valid" bg={mintBg} color={mintText} />
              <CountChip value={preview.counts.duplicate} label="duplicate" bg={butterBg} color={butterText} />
              <CountChip value={preview.counts.error} label="error" bg={peachBg} color={danger} />
            </div>
            <p className="mt-3 text-[13.5px]" style={{ color: muted }}>
              Import valid rows only, or fix the file first.
            </p>
          </div>

          <RowsToFix
            rows={preview.rows}
            titleOf={(row) =>
              row.data.full_name || row.data.email || row.data.roll_number || "student"
            }
          />

          {/* preview table */}
          <div
            style={{ ...cardStyle, borderRadius: 28 }}
            className="mt-4 lg:mt-5 lg:!rounded-[32px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                className="text-[18px] lg:text-[20px]"
                style={{ fontFamily: fredoka, fontWeight: 600 }}
              >
                2 · Preview — fix rows, then import valid ones
              </h2>
              <div className="hidden flex-wrap gap-2 lg:flex">
                <CountChip value={preview.counts.valid} label="valid" bg={mintBg} color={mintText} />
                <CountChip value={preview.counts.duplicate} label="duplicate" bg={butterBg} color={butterText} />
                <CountChip value={preview.counts.error} label="error" bg={peachBg} color={danger} />
                <CountChip value={preview.counts.total} label="total" bg={lavender} color={muted} />
              </div>
            </div>

            {/* desktop table */}
            <div className="mt-4 hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[760px] text-left text-[13.5px]">
                <thead>
                  <tr style={{ color: muted }}>
                    {["Row", "Student", "Email", "Roll", "Dept / Batch", "Status", "What to fix"].map(
                      (h) => (
                        <th key={h} className="border-b-2 px-3 py-2.5 font-semibold" style={{ borderColor: lavender }}>
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, i) => (
                    <tr
                      key={row.row_number}
                      style={{ background: i % 2 ? lavender : "transparent" }}
                      className="rounded-full"
                    >
                      <td className="px-3 py-2.5">{row.row_number}</td>
                      <td className="px-3 py-2.5 font-bold">{row.data.full_name ?? "—"}</td>
                      <td className="px-3 py-2.5" style={{ color: muted }}>{row.data.email ?? "—"}</td>
                      <td className="px-3 py-2.5 font-semibold">{row.data.roll_number ?? "—"}</td>
                      <td className="px-3 py-2.5" style={{ color: muted }}>
                        {[row.data.department, row.data.batch].filter(Boolean).join(" · ") || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <StatusPill status={row.status} />
                      </td>
                      <td className="px-3 py-2.5" style={{ color: muted }}>{row.message ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* mobile stacked rows */}
            <div className="mt-3 space-y-2.5 lg:hidden">
              {preview.rows.map((row) => (
                <div
                  key={row.row_number}
                  className="rounded-[20px] px-4 py-3"
                  style={{ background: lavender }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-bold">
                        Row {row.row_number} · {row.data.full_name ?? "—"}
                      </p>
                      <p className="mt-0.5 break-all text-[12.5px]" style={{ color: muted }}>
                        {row.data.email ?? "—"} · {row.data.roll_number ?? "no roll"}
                      </p>
                    </div>
                    <StatusPill status={row.status} />
                  </div>
                  {row.message && (
                    <p className="mt-1.5 text-[12.5px] font-semibold" style={{ color: danger }}>
                      {row.message}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {!result && (
            <>
              <div
                className="mt-4 flex gap-3 rounded-[24px] p-4 lg:hidden"
                style={{ background: butterBg }}
              >
                <Lock size={18} className="mt-0.5 shrink-0" style={{ color: butterText }} />
                <div>
                  <p className="text-[14px] font-bold" style={{ color: butterText }}>
                    Credentials download only once
                  </p>
                  <p className="mt-0.5 text-[13px]" style={{ color: butterText }}>
                    Temp passwords valid 7 days — share privately.
                  </p>
                </div>
              </div>
              <ConfirmBar
                title={`3 · Import ${preview.counts.valid} valid students?`}
                text={`${preview.counts.duplicate + preview.counts.error} duplicate/error rows are skipped and stay listed. Each imported student gets a temp password valid 7 days. Credentials CSV downloads only once — keep it safe, share passwords privately.`}
                note="If import fails mid-way: imported vs failed counts are shown — never claim success for rows the server rejected."
              >
                <button type="button" onClick={reset} style={confirmSoft}>
                  Start over
                </button>
                <button
                  type="button"
                  disabled={busy || preview.counts.valid === 0}
                  onClick={confirmImport}
                  style={{ ...confirmPrimary, opacity: busy || preview.counts.valid === 0 ? 0.55 : 1 }}
                >
                  <Check size={18} strokeWidth={3} />
                  {busy ? "Importing…" : `Import ${preview.counts.valid} students`}
                </button>
              </ConfirmBar>
              {preview.counts.valid === 0 && (
                <p className="mt-3 text-[13.5px]" style={{ color: muted }}>
                  No valid rows yet — check the mapping or fix the file.
                </p>
              )}
            </>
          )}
        </>
      )}

      {result && (
        <ConfirmBar
          title="3 · Done"
          tint={mintBg}
          text={`${result.imported} students imported${result.failed > 0 ? `, ${result.failed} failed` : ""}. Each student got a temp password that works for 7 days.`}
          note={
            result.credentials_available
              ? "This file has every temp password. It can be downloaded only once — keep it safe and share passwords privately."
              : undefined
          }
          noteColor={butterText}
        >
          {result.credentials_available && (
            <button
              type="button"
              disabled={downloaded}
              onClick={downloadCredentials}
              style={{ ...confirmPrimary, opacity: downloaded ? 0.6 : 1 }}
            >
              {downloaded ? "Credentials downloaded" : "Download credentials CSV"}
            </button>
          )}
          <button type="button" onClick={reset} style={confirmSoft}>
            Import another file
          </button>
        </ConfirmBar>
      )}
    </div>
  );
}
