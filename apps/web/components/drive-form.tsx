// drive create/edit form, used by new and edit pages
"use client";

import { ReactNode, useEffect, useState } from "react";
import { C, clay, claySmall, fredoka } from "@/components/drive-clay";
import { get } from "@/lib/api";
import { DeptDrive } from "@/lib/types";

interface Master {
  id: string;
  name: string;
  code?: string;
}

export interface DriveFormValues {
  company_id: string;
  title: string;
  role_title: string;
  description: string;
  location: string;
  work_mode: string;
  package_min_lpa: string;
  package_max_lpa: string;
  openings: string;
  apply_deadline: string;
  resume_required: boolean;
  min_cgpa: string;
  max_backlogs: string;
  min_tenth_percent: string;
  min_twelfth_percent: string;
  max_gap_years: string;
  gender_criterion: string;
  department_ids: string[];
  batch_ids: string[];
  skill_ids: string[];
  reason: string;
}

export const emptyDriveForm: DriveFormValues = {
  company_id: "",
  title: "",
  role_title: "",
  description: "",
  location: "",
  work_mode: "ONSITE",
  package_min_lpa: "",
  package_max_lpa: "",
  openings: "",
  apply_deadline: "",
  resume_required: true,
  min_cgpa: "",
  max_backlogs: "",
  min_tenth_percent: "",
  min_twelfth_percent: "",
  max_gap_years: "",
  gender_criterion: "",
  department_ids: [],
  batch_ids: [],
  skill_ids: [],
  reason: "",
};

export function driveToForm(d: DeptDrive): DriveFormValues {
  return {
    company_id: d.company.id,
    title: d.title,
    role_title: d.role_title,
    description: d.description ?? "",
    location: d.location ?? "",
    work_mode: d.work_mode,
    package_min_lpa: d.package_min_lpa?.toString() ?? "",
    package_max_lpa: d.package_max_lpa?.toString() ?? "",
    openings: d.openings?.toString() ?? "",
    apply_deadline: d.apply_deadline.slice(0, 16),
    resume_required: d.resume_required,
    min_cgpa: d.min_cgpa?.toString() ?? "",
    max_backlogs: d.max_backlogs?.toString() ?? "",
    min_tenth_percent: d.min_tenth_percent?.toString() ?? "",
    min_twelfth_percent: d.min_twelfth_percent?.toString() ?? "",
    max_gap_years: d.max_gap_years?.toString() ?? "",
    gender_criterion: d.gender_criterion ?? "",
    department_ids: d.departments.map((x) => x.id),
    batch_ids: d.batches.map((x) => x.id),
    skill_ids: d.skills.map((x) => x.id),
    reason: "",
  };
}

// turn form strings into the api body, empty means not set
export function formToBody(v: DriveFormValues, isEdit: boolean) {
  const body: Record<string, unknown> = {
    title: v.title,
    role_title: v.role_title,
    work_mode: v.work_mode,
    resume_required: v.resume_required,
    department_ids: v.department_ids,
    batch_ids: v.batch_ids,
    skill_ids: v.skill_ids,
  };

  if (!isEdit) body.company_id = v.company_id;
  if (v.description) body.description = v.description;
  if (v.location) body.location = v.location;
  if (v.package_min_lpa) body.package_min_lpa = Number(v.package_min_lpa);
  if (v.package_max_lpa) body.package_max_lpa = Number(v.package_max_lpa);
  if (v.openings) body.openings = Number(v.openings);
  if (v.apply_deadline) body.apply_deadline = new Date(v.apply_deadline).toISOString();
  if (v.min_cgpa) body.min_cgpa = Number(v.min_cgpa);
  if (v.max_backlogs) body.max_backlogs = Number(v.max_backlogs);
  if (v.min_tenth_percent) body.min_tenth_percent = Number(v.min_tenth_percent);
  if (v.min_twelfth_percent) body.min_twelfth_percent = Number(v.min_twelfth_percent);
  if (v.max_gap_years) body.max_gap_years = Number(v.max_gap_years);
  if (v.gender_criterion) body.gender_criterion = v.gender_criterion;
  if (isEdit && v.reason) body.reason = v.reason;

  return body;
}

export function DriveForm({
  values,
  onChange,
  isEdit,
  published,
  hideCompany,
}: {
  values: DriveFormValues;
  onChange: (v: DriveFormValues) => void;
  isEdit: boolean;
  published?: boolean;
  // company users create only for their own company, no picker
  hideCompany?: boolean;
}) {
  const [companies, setCompanies] = useState<Master[]>([]);
  const [departments, setDepartments] = useState<Master[]>([]);
  const [batches, setBatches] = useState<Master[]>([]);
  const [skills, setSkills] = useState<Master[]>([]);

  useEffect(() => {
    if (!hideCompany) {
      get<Master[]>("/dept/companies").then(setCompanies).catch(() => {});
    }
    get<Master[]>("/masters/departments").then(setDepartments).catch(() => {});
    get<Master[]>("/masters/batches").then(setBatches).catch(() => {});
    get<Master[]>("/masters/skills").then(setSkills).catch(() => {});
  }, [hideCompany]);

  function set<K extends keyof DriveFormValues>(key: K, value: DriveFormValues[K]) {
    onChange({ ...values, [key]: value });
  }

  // numeric fields as text + decimal keypad: type="number" let mouse
  // wheel / spinner change a typed 7 into 5 while scrolling the form.
  // filter keeps digits + one dot, value holds exactly what was typed.
  function numProps(key: keyof DriveFormValues, decimal = true) {
    return {
      type: "text" as const,
      inputMode: decimal ? ("decimal" as const) : ("numeric" as const),
      value: values[key] as string,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        let v = e.target.value.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, "");
        const parts = v.split(".");
        if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
        set(key, v as never);
      },
      onWheel: (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur(),
    };
  }

  function toggle(list: string[], id: string) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  // ---- clay hi-fi render (Figma Admin 94:3901 / 94:4092 / 94:1434 / 94:1598) ----
  const inputCls =
    "h-[52px] w-full rounded-[22px] border border-[#7E6CC4] bg-white px-[14px] text-[14.5px] text-[#2B2145] outline-none placeholder:text-[#655691] focus:border-[#6A45E8]";
  const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-[#5945B5]";

  function field(label: string, node: ReactNode, hint?: ReactNode) {
    return (
      <div>
        <label className={labelCls}>{label}</label>
        {node}
        {hint}
      </div>
    );
  }

  // puffy toggle pill for departments / batches / skills / work mode
  function pill(active: boolean, label: string, onClick: () => void) {
    return (
      <button
        key={label}
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className="clay-btn min-h-[44px] rounded-full px-5 text-[14.5px] font-semibold"
        style={{
          ...(active ? clay(C.violet, 999, true) : claySmall(C.lavenderPale)),
          color: active ? "#FFFFFF" : C.ink,
          fontFamily: fredoka,
          border: "none",
          cursor: "pointer",
        }}
      >
        {active ? `✓ ${label}` : label}
      </button>
    );
  }

  return (
    <div className="space-y-5">
      {/* drive details card */}
      <section className="p-6 lg:p-8" style={clay(C.white, 36)}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[21px] font-semibold" style={{ fontFamily: fredoka, color: C.ink }}>
            Drive details
          </h2>
          {!isEdit && (
            <span
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-bold"
              style={{ ...claySmall(C.lavender), color: C.violetDeep }}
            >
              * required
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {!isEdit && !hideCompany &&
            field(
              "Company *",
              <select
                className={inputCls}
                value={values.company_id}
                onChange={(e) => set("company_id", e.target.value)}
              >
                <option value="">Select company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>,
              !values.company_id ? (
                <p className="mt-1.5 text-[12.5px] font-semibold text-[#B3261E]">
                  ⚠ Select a company to continue.
                </p>
              ) : undefined,
            )}
          {field(
            "Drive title *",
            <input className={inputCls} value={values.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Campus Drive 2027" />,
          )}
          {field(
            "Role *",
            <input className={inputCls} value={values.role_title} onChange={(e) => set("role_title", e.target.value)} placeholder="e.g. Software Engineer" />,
          )}
          {field(
            "Location",
            <input className={inputCls} value={values.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Bengaluru / Remote" />,
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Work mode</label>
            <div className="flex flex-wrap gap-2">
              {["ONSITE", "REMOTE", "HYBRID"].map((mode) =>
                pill(values.work_mode === mode, mode[0] + mode.slice(1).toLowerCase(), () => set("work_mode", mode)),
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field(
              "Package min (LPA)",
              <input className={inputCls} {...numProps("package_min_lpa")} placeholder="6" />,
            )}
            {field(
              "Package max (LPA)",
              <input className={inputCls} {...numProps("package_max_lpa")} placeholder="10" />,
            )}
          </div>
          {field(
            "Openings",
            <input className={inputCls} {...numProps("openings", false)} placeholder="10" />,
          )}
          {field(
            "Apply deadline — date & time (IST) *",
            <input className={inputCls} type="datetime-local" value={values.apply_deadline} onChange={(e) => set("apply_deadline", e.target.value)} />,
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px]" style={{ color: C.muted }}>
              <span className="rounded-full px-3 py-1 font-bold" style={{ ...claySmall(C.skyTint), color: "#1D4E79" }}>
                IST (Asia/Kolkata)
              </span>
              Shown to students in IST, always.
              {isEdit && " Deadlines can only move later."}
            </p>,
          )}
        </div>

        <div className="mt-4">
          {field(
            "Description",
            <textarea
              className="w-full rounded-[22px] border border-[#7E6CC4] bg-white px-[14px] py-3 text-[14.5px] text-[#2B2145] outline-none placeholder:text-[#655691] focus:border-[#6A45E8]"
              rows={3}
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="About the role, process, perks…"
            />,
          )}
        </div>

        <button
          type="button"
          aria-pressed={values.resume_required}
          onClick={() => set("resume_required", !values.resume_required)}
          className="clay-btn mt-4 min-h-[44px] rounded-full px-5 text-[13.5px] font-bold"
          style={{
            ...(values.resume_required ? claySmall(C.mintTint) : claySmall(C.lavenderPale)),
            color: values.resume_required ? "#14532D" : C.muted,
            border: "none",
            cursor: "pointer",
          }}
        >
          {values.resume_required ? "✓ Resume required to apply" : "Resume not required to apply"}
        </button>
      </section>

      {/* eligibility card */}
      <section className="p-6 lg:p-8" style={clay(C.white, 36)}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[21px] font-semibold" style={{ fontFamily: fredoka, color: C.ink }}>
            Eligibility
          </h2>
          <p className="text-[13px]" style={{ color: C.muted }}>
            Leave a field empty for no rule. Skills only match — they never reject.
          </p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {field("Min CGPA (out of 10)", <input className={inputCls} {...numProps("min_cgpa")} placeholder="e.g. 7.0" />)}
          {field("Max backlogs", <input className={inputCls} {...numProps("max_backlogs", false)} placeholder="1" />)}
          {field("Max gap years", <input className={inputCls} {...numProps("max_gap_years", false)} placeholder="1" />)}
          {field("Min 10th %", <input className={inputCls} {...numProps("min_tenth_percent")} placeholder="60" />)}
          {field("Min 12th %", <input className={inputCls} {...numProps("min_twelfth_percent")} placeholder="60" />)}
          {field(
            "Gender criterion",
            <select className={inputCls} value={values.gender_criterion} onChange={(e) => set("gender_criterion", e.target.value)}>
              <option value="">No criterion</option>
              <option value="FEMALE">Female only</option>
              <option value="MALE">Male only</option>
            </select>,
          )}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <label className={labelCls}>Departments allowed * — tap to select</label>
            <div className="flex flex-wrap gap-2">
              {departments.map((d) =>
                pill(values.department_ids.includes(d.id), d.code ?? d.name, () =>
                  set("department_ids", toggle(values.department_ids, d.id)),
                ),
              )}
            </div>
          </div>
          <div>
            <label className={labelCls}>Batches allowed * — tap to select</label>
            <div className="flex flex-wrap gap-2">
              {batches.map((b) =>
                pill(values.batch_ids.includes(b.id), b.name, () =>
                  set("batch_ids", toggle(values.batch_ids, b.id)),
                ),
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <label className={labelCls}>Skills wanted (match only, never rejects) — tap to select</label>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) =>
              pill(values.skill_ids.includes(s.id), s.name, () =>
                set("skill_ids", toggle(values.skill_ids, s.id)),
              ),
            )}
          </div>
        </div>
      </section>

      {/* reason card, published drives only */}
      {isEdit && published && (
        <section className="p-6 lg:p-7" style={clay(C.butterTint, 32)}>
          <h2 className="text-[19px] font-semibold" style={{ fontFamily: fredoka, color: "#6B4E00" }}>
            ⚠ Reason required
          </h2>
          <p className="mt-1 text-[13.5px]" style={{ color: "#6B4E00" }}>
            Eligibility changed on a published drive. Add a reason before saving — it goes to the audit log.
          </p>
          <div className="mt-4">
            {field(
              "Reason for change *",
              <input
                className={`${inputCls} ${values.reason ? "" : "!border-[#B3261E]"}`}
                value={values.reason}
                onChange={(e) => set("reason", e.target.value)}
                placeholder="e.g. Company raised the CGPA bar"
              />,
              <p className="mt-1.5 text-[12.5px] font-semibold text-[#B3261E]">
                {values.reason
                  ? "Students who no longer qualify get flagged, never auto-rejected."
                  : "Required before Save unlocks. No silent save."}
              </p>,
            )}
          </div>
        </section>
      )}
    </div>
  );
}

