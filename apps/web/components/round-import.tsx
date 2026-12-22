"use client";

// round results import: upload, map if needed, preview, apply
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { get, post, postForm, apiError } from "@/lib/api";
import { useToast } from "@/components/toast";
import { Check, ChevronDown, FileSpreadsheet, TriangleAlert } from "lucide-react";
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
  const [showAllRows, setShowAllRows] = useState(false);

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

  const step = applied !== null ? 3 : preview || showMapping ? 2 : 1;
  const skipped = preview ? preview.counts.duplicate + preview.counts.error : 0;

  return (
    <div style={{ color: ink }}>
      <ImportTitle
        crumb="COMPANY DRIVES / ROUNDS / IMPORT"
        title={`Import results${roundName ? ` — ${roundName}` : ""}`}
        subtitle="PASS / FAIL / ABSENT for many students at once."
        action={
          <Link
            href={`${basePath}/drives/${driveId}`}
            className="inline-flex min-h-11 items-center rounded-full px-5 text-[14.5px]"
            style={{ ...softBtn, minHeight: 44, background: "#fff" }}
          >
            ‹ Back to drive
          </Link>
        }
      />

      <StepsBar
        labels={["Upload", "Preview & fix rows", "Apply & notify"]}
        current={step as 1 | 2 | 3}
      />

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {/* results file */}
        <div style={{ ...cardStyle, borderRadius: 28 }} className="lg:!rounded-[32px]">
          <h2
            className="flex items-center gap-2 text-[18px] lg:text-[20px]"
            style={{ fontFamily: fredoka, fontWeight: 600 }}
          >
            <FileSpreadsheet size={20} style={{ color: "#5F3FE0" }} />
            1 · Results file
          </h2>

          {file ? (
            <>
              <p className="mt-3 break-all text-[15px] font-bold">{file.name}</p>
              <p className="mt-1 text-[13.5px]" style={{ color: muted }}>
                {parsed
                  ? `${parsed.total_rows} rows · ${
                      mappingReady ? "columns recognised" : "map the columns below"
                    }`
                  : "Checking the file…"}
              </p>
              {parsed && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {fields
                    .filter((f) => mapping[f.key])
                    .map((f) => (
                      <span
                        key={f.key}
                        className="inline-flex min-h-8 items-center rounded-full px-3.5 text-[12.5px] font-bold"
                        style={{ background: lavender, color: "#5F3FE0" }}
                      >
                        {mapping[f.key]} → {f.label.replace(" (PASS / FAIL / ABSENT)", "")}
                        {f.required ? " *" : ""}
                      </span>
                    ))}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: muted }}>
                One row per student: roll number (or email) and result. Only
                shortlisted students can receive results. ABSENT can be
                corrected by importing again.
              </p>
              <DropHint text="CSV or XLSX — every row is previewed before anything is applied." />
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
          <p className="mt-3 hidden text-[12.5px] lg:block" style={{ color: muted }}>
            Only shortlisted students can receive results. ABSENT is
            correctable by re-import.
          </p>
        </div>

        {/* preview counts / mapping */}
        <div style={{ ...cardStyle, borderRadius: 28 }} className="lg:!rounded-[32px]">
          {parsed && showMapping ? (
            <>
              <h2
                className="text-[18px] lg:text-[20px]"
                style={{ fontFamily: fredoka, fontWeight: 600 }}
              >
                Map your columns
              </h2>
              <p className="mt-2 text-[13.5px]" style={{ color: muted }}>
                Result plus roll number (or email) are required.
              </p>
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
                  disabled={busy || !mappingReady}
                  onClick={previewFromMapping}
                  style={{ ...confirmPrimary, opacity: busy || !mappingReady ? 0.55 : 1 }}
                >
                  {busy ? "Checking…" : "Preview import"}
                </button>
                <button type="button" onClick={reset} style={confirmSoft}>
                  Start over
                </button>
              </div>
            </>
          ) : (
            <>
              <h2
                className="text-[18px] lg:text-[20px]"
                style={{ fontFamily: fredoka, fontWeight: 600 }}
              >
                Preview counts
              </h2>
              {preview ? (
                <>
                  <div className="mt-4 grid grid-cols-4 gap-2.5">
                    {[
                      { v: preview.counts.valid, l: "valid", bg: mintBg, c: mintText },
                      { v: preview.counts.duplicate, l: "duplicate", bg: butterBg, c: butterText },
                      { v: preview.counts.error, l: "error", bg: peachBg, c: danger },
                      { v: preview.counts.total, l: "total rows", bg: lavender, c: muted },
                    ].map((s) => (
                      <div
                        key={s.l}
                        className="rounded-[20px] px-2 py-3 text-center"
                        style={{ background: s.bg }}
                      >
                        <p
                          className="text-[24px] leading-none lg:text-[30px]"
                          style={{ fontFamily: fredoka, fontWeight: 600, color: ink }}
                        >
                          {s.v}
                        </p>
                        <p className="mt-1 text-[11.5px] font-bold" style={{ color: s.c }}>
                          {s.l}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[13.5px]" style={{ color: muted }}>
                    Errors are listed row by row below — fix the file or apply
                    only the {preview.counts.valid} valid rows.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowMapping(true)}
                    className="mt-3 inline-flex min-h-11 items-center rounded-full px-5 text-[14.5px]"
                    style={{ ...softBtn, minHeight: 44 }}
                  >
                    Adjust mapping
                  </button>
                </>
              ) : (
                <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: muted }}>
                  Upload the results file to see valid, duplicate and error
                  counts here. Nothing is applied until you confirm.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {preview && !showMapping && (
        <>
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
              Fix errors in the file, or apply only valid rows.
            </p>
          </div>

          <RowsToFix
            rows={preview.rows}
            titleOf={(row) => row.data.roll_number || row.data.email || "student"}
          />

          {/* mobile: all rows collapsed like the figma frame */}
          <div
            className="mt-4 rounded-[28px] p-4 lg:hidden"
            style={{ background: "#fff", boxShadow: claySmallShadow }}
          >
            <button
              type="button"
              onClick={() => setShowAllRows(!showAllRows)}
              className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
            >
              <span>
                <span className="block text-[15px] font-bold">
                  All {preview.counts.total} preview rows
                </span>
                <span className="block text-[12.5px]" style={{ color: muted }}>
                  {showAllRows ? "Tap to collapse" : "Collapsed — tap to expand"}
                </span>
              </span>
              <ChevronDown
                size={22}
                style={{
                  color: muted,
                  transform: showAllRows ? "rotate(180deg)" : undefined,
                }}
              />
            </button>
            {showAllRows && (
              <div className="mt-3 space-y-2.5">
                {preview.rows.map((row) => (
                  <div
                    key={row.row_number}
                    className="rounded-[20px] px-4 py-3"
                    style={{ background: lavender }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-bold">
                          Row {row.row_number} ·{" "}
                          {row.data.roll_number || row.data.email || "—"}
                        </p>
                        <p className="mt-0.5 text-[12.5px]" style={{ color: muted }}>
                          {row.data.result || "no result"}
                          {row.data.score ? ` · score ${row.data.score}` : ""}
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
            )}
          </div>

          {/* desktop preview table */}
          <div
            style={{ ...cardStyle, borderRadius: 32 }}
            className="mt-5 hidden lg:block"
          >
            <h2
              className="text-[20px]"
              style={{ fontFamily: fredoka, fontWeight: 600 }}
            >
              2 · Preview — check every row before applying
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13.5px]">
                <thead>
                  <tr style={{ color: muted }}>
                    {["Row", "Student", "Result", "Score", "Status", "What to fix"].map((h) => (
                      <th
                        key={h}
                        className="border-b-2 px-3 py-2.5 font-semibold"
                        style={{ borderColor: lavender }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, i) => (
                    <tr
                      key={row.row_number}
                      style={{ background: i % 2 ? lavender : "transparent" }}
                    >
                      <td className="px-3 py-2.5">{row.row_number}</td>
                      <td className="px-3 py-2.5 font-bold">
                        {row.data.roll_number || row.data.email || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">{row.data.result || "—"}</td>
                      <td className="px-3 py-2.5">{row.data.score || "—"}</td>
                      <td className="px-3 py-2">
                        <StatusPill status={row.status} />
                      </td>
                      <td className="px-3 py-2.5" style={{ color: muted }}>
                        {row.message ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {applied === null && (
            <ConfirmBar
              tint={butterBg}
              title={`Apply ${preview.counts.valid} results?`}
              text={`PASS moves students to the next stage, FAIL rejects, ABSENT stays correctable. ${skipped} duplicate/error rows are skipped and stay listed here — nothing is applied silently.`}
              note="After applying: applied count + Back to drive / Import another file. If the server fails, this preview stays and you can retry."
              noteColor={butterText}
            >
              <button type="button" onClick={reset} style={confirmSoft}>
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || preview.counts.valid === 0}
                onClick={confirmImport}
                style={{ ...confirmPrimary, opacity: busy || preview.counts.valid === 0 ? 0.55 : 1 }}
              >
                <Check size={18} strokeWidth={3} />
                {busy ? "Applying…" : `Apply ${preview.counts.valid} results`}
              </button>
            </ConfirmBar>
          )}
        </>
      )}

      {applied !== null && (
        <ConfirmBar
          tint={mintBg}
          title="3 · Done"
          text={`${applied} results applied. PASS students moved to the next stage, FAIL students were rejected, ABSENT stays correctable.`}
        >
          <Link
            href={`${basePath}/drives/${driveId}`}
            style={{ ...confirmPrimary, textDecoration: "none" }}
          >
            Back to drive
          </Link>
          <button type="button" onClick={reset} style={confirmSoft}>
            Import another file
          </button>
        </ConfirmBar>
      )}

      {preview && applied === null && (
        <p className="mt-3 flex items-center gap-2 text-[12.5px] lg:hidden" style={{ color: muted }}>
          <TriangleAlert size={15} />
          Confirm step names skipped rows. Failure keeps this preview for retry.
        </p>
      )}
    </div>
  );
}
