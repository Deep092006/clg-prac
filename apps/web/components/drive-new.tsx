"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, ShieldCheck } from "lucide-react";
import { get, post, apiError } from "@/lib/api";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import {
  DriveForm,
  DriveFormValues,
  emptyDriveForm,
  formToBody,
} from "@/components/drive-form";
import { C, ClayButton, MobileActionBar, clay, claySmall, fredoka } from "@/components/drive-clay";

// shared new-drive page. company users get their own company fixed,
// dept/admin pick the company. basePath = where to go after saving.
export function NewDrive({ basePath }: { basePath: string }) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<DriveFormValues>(emptyDriveForm);
  const [busy, setBusy] = useState(false);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const { user } = useAuth();
  const ownCompany = user?.role === "COMPANY";

  // company drive always belongs to the signed-in company
  useEffect(() => {
    if (ownCompany && user?.company_id) {
      setValues((v) => ({ ...v, company_id: user.company_id! }));
    }
  }, [ownCompany, user?.company_id]);

  // company names for the student preview rail
  useEffect(() => {
    if (!ownCompany) {
      get<{ id: string; name: string }[]>("/dept/companies").then(setCompanies).catch(() => {});
    }
  }, [ownCompany]);

  async function save(publish: boolean) {
    if (!values.company_id) return toast("Select a company", "error");
    if (!values.title || !values.role_title) return toast("Title and role are required", "error");
    if (!values.apply_deadline) return toast("Set the apply deadline", "error");
    if (values.department_ids.length === 0) return toast("Pick at least one department", "error");
    if (values.batch_ids.length === 0) return toast("Pick at least one batch", "error");

    setBusy(true);
    try {
      const drive = await post<{ id: string }>("/dept/drives", formToBody(values, false));
      if (publish) {
        await post(`/dept/drives/${drive.id}/publish`);
        toast("Drive published");
      } else {
        toast("Draft saved");
      }
      router.push(`${basePath}/drives/${drive.id}`);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const companyName =
    companies.find((c) => c.id === values.company_id)?.name ??
    (ownCompany ? "Your company" : "Company name");
  const deadlineText = values.apply_deadline
    ? new Date(values.apply_deadline).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }) + " IST"
    : "— IST";
  const packageText = values.package_min_lpa
    ? `₹ ${values.package_min_lpa}${values.package_max_lpa ? `–${values.package_max_lpa}` : ""} LPA`
    : "₹ — LPA";

  // before-you-publish checklist, live from the form
  const checks = [
    { done: values.resume_required, label: "Resume required to apply" },
    {
      done: values.department_ids.length > 0 && values.batch_ids.length > 0,
      label: "Departments & batch picked",
    },
    { done: Boolean(values.company_id), label: ownCompany ? "Your company is fixed" : "Select a company" },
    {
      done: Boolean(values.title && values.role_title && values.apply_deadline),
      label: "Title, role & deadline set",
    },
    {
      done: Boolean(
        values.min_cgpa || values.max_backlogs || values.min_tenth_percent ||
          values.min_twelfth_percent || values.max_gap_years || values.skill_ids.length,
      ),
      label: "Eligibility checked once",
    },
  ];

  return (
    <div>
      {/* page header, actions on desktop */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold lg:text-[34px]" style={{ fontFamily: fredoka, color: C.ink }}>
            New drive
          </h1>
          <p className="mt-1 max-w-[560px] text-[15px]" style={{ color: C.muted }}>
            Draft first. Students see it only after you publish — nothing goes live by accident.
          </p>
        </div>
        <div className="hidden gap-3 lg:flex">
          <ClayButton soft disabled={busy} onClick={() => save(false)}>
            Save draft
          </ClayButton>
          <ClayButton disabled={busy} onClick={() => save(true)}>
            {busy ? "Saving…" : "Publish drive"}
          </ClayButton>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <DriveForm values={values} onChange={setValues} isEdit={false} hideCompany={ownCompany} />

        {/* right rail */}
        <aside className="space-y-5">
          <section className="p-6 lg:p-7" style={clay(C.white, 36)}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: fredoka, color: C.ink }}>
              Before you publish
            </h2>
            <ul className="mt-4 space-y-3">
              {checks.map((check) => (
                <li key={check.label} className="flex items-center gap-3 text-[14px]" style={{ color: check.done ? C.ink : C.muted }}>
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                    style={
                      check.done
                        ? { background: "#9BE8C8", color: "#14532D" }
                        : { background: C.lavenderPale, color: C.muted }
                    }
                  >
                    {check.done ? "✓" : ""}
                  </span>
                  {check.label}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12.5px]" style={{ color: C.muted }}>
              Publish stays off until the list is complete — errors sit next to the field, not in a toast.
            </p>
          </section>

          <section className="p-6 lg:p-7" style={clay(C.lavenderPale, 36)}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: fredoka, color: C.ink }}>
              <span className="inline-flex items-center gap-2"><Eye size={20} /> Student preview</span>
            </h2>
            <div className="mt-4 p-5" style={clay(C.white, 28)}>
              <div className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] text-[17px] font-semibold text-white"
                  style={{ background: C.violet, fontFamily: fredoka }}
                >
                  {companyName[0] ?? "?"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold" style={{ color: C.ink }}>{companyName}</p>
                  <p className="truncate text-[13px]" style={{ color: C.muted }}>
                    {values.role_title || "Role"} · {values.title || "Drive title"}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[17px] font-semibold" style={{ fontFamily: fredoka, color: C.violetDeep }}>
                {packageText}
              </p>
              <p className="mt-1 text-[13px]" style={{ color: C.muted }}>
                Apply by {deadlineText} · eligibility appears here
              </p>
            </div>
            <p className="mt-3 text-[12.5px]" style={{ color: C.muted }}>
              Updates as you type.
            </p>
          </section>

          <section className="p-6 lg:p-7" style={clay(C.butterTint, 36)}>
            <h2 className="text-[19px] font-semibold" style={{ fontFamily: fredoka, color: "#6B4E00" }}>
              <span className="inline-flex items-center gap-2"><ShieldCheck size={20} /> Publishing is safe</span>
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "#6B4E00" }}>
              Publishing notifies eligible students. You can close the drive later; cancelling asks
              for a reason in a proper dialog and tells applicants — no browser pop-ups.
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "#6B4E00" }}>
              If publishing fails after the draft saves, you&rsquo;ll land on that draft with
              &ldquo;Publish again&rdquo; — never a duplicate.
            </p>
          </section>
        </aside>
      </div>

      {/* mobile: save draft soft, then one big publish bar */}
      <div className="mt-5 flex justify-end lg:hidden">
        <ClayButton soft disabled={busy} onClick={() => save(false)}>
          Save draft
        </ClayButton>
      </div>
      <MobileActionBar note="Students see nothing until you publish.">
        <ClayButton disabled={busy} onClick={() => save(true)} className="w-full">
          {busy ? "Saving…" : "Publish drive"}
        </ClayButton>
      </MobileActionBar>
    </div>
  );
}
