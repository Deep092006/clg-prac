// drive create/edit form, used by new and edit pages
"use client";

import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import { DeptDrive } from "@/lib/types";
import { Label } from "@/components/ui";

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

  function toggle(list: string[], id: string) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <h2 className="text-lg font-bold">Drive details</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {!isEdit && !hideCompany && (
            <div>
              <Label>Company</Label>
              <select className="input" value={values.company_id} onChange={(e) => set("company_id", e.target.value)}>
                <option value="">Select company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <Label>Drive title</Label>
            <input className="input" value={values.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Campus Drive 2027" />
          </div>
          <div>
            <Label>Role</Label>
            <input className="input" value={values.role_title} onChange={(e) => set("role_title", e.target.value)} placeholder="e.g. Software Engineer" />
          </div>
          <div>
            <Label>Location</Label>
            <input className="input" value={values.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Bengaluru" />
          </div>
          <div>
            <Label>Work mode</Label>
            <select className="input" value={values.work_mode} onChange={(e) => set("work_mode", e.target.value)}>
              <option value="ONSITE">Onsite</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
          <div>
            <Label>Package min (LPA)</Label>
            <input className="input" type="number" step="0.1" value={values.package_min_lpa} onChange={(e) => set("package_min_lpa", e.target.value)} placeholder="6" />
          </div>
          <div>
            <Label>Package max (LPA)</Label>
            <input className="input" type="number" step="0.1" value={values.package_max_lpa} onChange={(e) => set("package_max_lpa", e.target.value)} placeholder="10" />
          </div>
          <div>
            <Label>Openings</Label>
            <input className="input" type="number" value={values.openings} onChange={(e) => set("openings", e.target.value)} placeholder="10" />
          </div>
          <div>
            <Label>Apply deadline</Label>
            <input className="input" type="datetime-local" value={values.apply_deadline} onChange={(e) => set("apply_deadline", e.target.value)} />
          </div>
        </div>
        <div className="mt-4">
          <Label>Description</Label>
          <textarea className="input" rows={4} value={values.description} onChange={(e) => set("description", e.target.value)} placeholder="About the role, process, perks…" />
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={values.resume_required}
            onChange={(e) => set("resume_required", e.target.checked)}
          />
          Resume required to apply
        </label>
      </div>

      <div className="card">
        <h2 className="text-lg font-bold">Eligibility</h2>
        <p className="mt-1 text-sm text-muted">Leave a field empty for no rule</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <Label>Min CGPA</Label>
            <input className="input" type="number" step="0.1" value={values.min_cgpa} onChange={(e) => set("min_cgpa", e.target.value)} placeholder="7.5" />
          </div>
          <div>
            <Label>Max backlogs</Label>
            <input className="input" type="number" value={values.max_backlogs} onChange={(e) => set("max_backlogs", e.target.value)} placeholder="1" />
          </div>
          <div>
            <Label>Max gap years</Label>
            <input className="input" type="number" value={values.max_gap_years} onChange={(e) => set("max_gap_years", e.target.value)} placeholder="1" />
          </div>
          <div>
            <Label>Min 10th %</Label>
            <input className="input" type="number" value={values.min_tenth_percent} onChange={(e) => set("min_tenth_percent", e.target.value)} placeholder="60" />
          </div>
          <div>
            <Label>Min 12th %</Label>
            <input className="input" type="number" value={values.min_twelfth_percent} onChange={(e) => set("min_twelfth_percent", e.target.value)} placeholder="60" />
          </div>
          <div>
            <Label>Gender criterion</Label>
            <select className="input" value={values.gender_criterion} onChange={(e) => set("gender_criterion", e.target.value)}>
              <option value="">No criterion</option>
              <option value="FEMALE">Female only</option>
              <option value="MALE">Male only</option>
            </select>
          </div>
        </div>

        <div className="mt-5">
          <Label>Departments allowed</Label>
          <div className="flex flex-wrap gap-2">
            {departments.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => set("department_ids", toggle(values.department_ids, d.id))}
                className={values.department_ids.includes(d.id) ? "btn btn-primary" : "btn btn-ghost"}
              >
                {d.code}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <Label>Batches allowed</Label>
          <div className="flex flex-wrap gap-2">
            {batches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => set("batch_ids", toggle(values.batch_ids, b.id))}
                className={values.batch_ids.includes(b.id) ? "btn btn-primary" : "btn btn-ghost"}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <Label>Skills wanted (match only, never rejects)</Label>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => set("skill_ids", toggle(values.skill_ids, s.id))}
                className={values.skill_ids.includes(s.id) ? "btn btn-primary" : "btn btn-ghost"}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isEdit && published && (
        <div className="card" style={{ borderColor: "var(--warning)" }}>
          <Label>Reason for eligibility change (needed on published drives)</Label>
          <input
            className="input"
            value={values.reason}
            onChange={(e) => set("reason", e.target.value)}
            placeholder="e.g. Company raised the CGPA bar"
          />
          <p className="mt-2 text-sm text-muted">
            Students who no longer qualify get flagged, never auto-rejected.
          </p>
        </div>
      )}
    </div>
  );
}
