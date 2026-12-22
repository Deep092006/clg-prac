"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye } from "lucide-react";
import { get, patch, apiError } from "@/lib/api";
import { Applicant, DeptDrive } from "@/lib/types";
import { useToast } from "@/components/toast";
import {
  DriveForm,
  DriveFormValues,
  driveToForm,
  formToBody,
} from "@/components/drive-form";
import { C, ClayButton, MobileActionBar, clay, claySmall, fredoka } from "@/components/drive-clay";

// shared edit-drive page for dept, company and admin
export function EditDrive({ id, basePath }: { id: string; basePath: string }) {
  const router = useRouter();
  const toast = useToast();
  const [drive, setDrive] = useState<DeptDrive | null>(null);
  const [values, setValues] = useState<DriveFormValues | null>(null);
  const [applicants, setApplicants] = useState<Applicant[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoadError(false);
    get<DeptDrive>(`/dept/drives/${id}`).then((d) => {
      setDrive(d);
      setValues(driveToForm(d));
    }).catch(() => setLoadError(true));
    // real impact numbers for the rail, quiet if it fails
    get<Applicant[]>(`/dept/drives/${id}/applicants`).then(setApplicants).catch(() => {});
  }, [id]);

  useEffect(load, [load]);

  async function save() {
    if (!values) return;
    setBusy(true);
    try {
      await patch(`/dept/drives/${id}`, formToBody(values, true));
      toast("Drive updated");
      router.push(`${basePath}/drives/${id}`);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  // loading failed: honest error with retry, never an endless spinner
  if (loadError) {
    return (
      <section className="mx-auto max-w-[560px] p-10 text-center" style={clay(C.white, 36)} role="alert">
        <h1 className="text-[22px] font-semibold" style={{ fontFamily: fredoka, color: C.ink }}>
          Couldn&rsquo;t load this drive.
        </h1>
        <p className="mt-2 text-[14px]" style={{ color: C.muted }}>
          This is on us, not you. Retry reloads in place.
        </p>
        <ClayButton onClick={load} className="mt-5">
          Retry loading
        </ClayButton>
      </section>
    );
  }

  if (!drive || !values) {
    return (
      <p className="py-16 text-center text-[15px]" style={{ color: C.muted }}>
        Loading drive…
      </p>
    );
  }

  const published = drive.status === "PUBLISHED";
  const flagged = applicants?.filter((a) => a.flag).length;

  return (
    <div>
      {/* page header, actions on desktop */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold lg:text-[34px]" style={{ fontFamily: fredoka, color: C.ink }}>
            Edit drive — {drive.company.name}
          </h1>
          <p className="mt-1 max-w-[560px] text-[15px]" style={{ color: C.muted }}>
            {published
              ? "Published drive · deadlines can only move later. Students see changes after you save."
              : "Deadlines can only move later. Students see changes after you save."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-bold"
              style={{
                ...claySmall(published ? C.mintTint : C.lavenderPale),
                color: published ? "#14532D" : C.muted,
              }}
            >
              ● {drive.status[0] + drive.status.slice(1).toLowerCase()}
            </span>
            <span
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-bold"
              style={{ ...claySmall(C.butterTint), color: "#6B4E00" }}
            >
              Unsaved changes
            </span>
          </div>
        </div>
        <div className="hidden gap-3 lg:flex">
          <ClayButton soft disabled={busy} onClick={() => router.push(`${basePath}/drives/${id}`)}>
            Discard
          </ClayButton>
          <ClayButton disabled={busy} onClick={save}>
            <span className="inline-flex items-center gap-2">
              <Check size={18} /> {busy ? "Saving…" : "Save changes"}
            </span>
          </ClayButton>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <DriveForm values={values} onChange={setValues} isEdit published={published} />

        {/* impact rail */}
        <aside className="space-y-5">
          <section className="p-6 lg:p-7" style={clay(C.white, 36)}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: fredoka, color: C.ink }}>
              <span className="inline-flex items-center gap-2">
                Impact preview <Eye size={19} />
              </span>
            </h2>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-[22px] px-5 py-3.5" style={{ background: C.lavenderPale }}>
                <span className="text-[13.5px]" style={{ color: C.muted }}>Applied so far</span>
                <span className="text-[15px] font-bold" style={{ color: C.ink }}>
                  {applicants ? `${applicants.length} students` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[22px] px-5 py-3.5" style={{ background: "#FFE9E1" }}>
                <span className="text-[13.5px]" style={{ color: "#9A3F0E" }}>Flagged</span>
                <span className="text-[15px] font-bold" style={{ color: "#9A3F0E" }}>
                  {flagged === undefined ? "—" : `${flagged} students`}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[22px] px-5 py-3.5" style={{ background: C.mintTint }}>
                <span className="text-[13.5px]" style={{ color: "#14532D" }}>Auto-rejected</span>
                <span className="text-[15px] font-bold" style={{ color: "#14532D" }}>0 — never</span>
              </div>
            </div>
            <p className="mt-4 text-[12.5px]" style={{ color: C.muted }}>
              Flagged students get a correction route, not a rejection.
            </p>
          </section>

          <section className="p-6 lg:p-7" style={clay(C.skyTint, 36)}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: fredoka, color: "#1D4E79" }}>
              Next steps
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "#1D4E79" }}>
              Save → back to drive → notify flagged students. Your unsaved edits stay on screen
              if saving fails — never a blank form.
            </p>
          </section>
        </aside>
      </div>

      {/* mobile: discard soft, then one big save bar */}
      <div className="mt-5 flex justify-end lg:hidden">
        <ClayButton soft disabled={busy} onClick={() => router.push(`${basePath}/drives/${id}`)}>
          Discard
        </ClayButton>
      </div>
      <MobileActionBar
        note={
          published && !values.reason
            ? "Add the reason above before saving · Discard keeps the published version"
            : "Discard keeps the published version"
        }
      >
        <ClayButton disabled={busy} onClick={save} className="w-full">
          <span className="inline-flex items-center gap-2">
            <Check size={18} /> {busy ? "Saving…" : "Save changes"}
          </span>
        </ClayButton>
      </MobileActionBar>
    </div>
  );
}
