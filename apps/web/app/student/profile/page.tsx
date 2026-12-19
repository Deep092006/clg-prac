"use client";

import { useEffect, useState } from "react";
import { get, patch, put, apiError } from "@/lib/api";
import { Label, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

interface Profile {
  full_name: string;
  email: string;
  roll_number: string | null;
  phone: string | null;
  department: { id: string; code: string; name: string } | null;
  batch: { id: string; name: string } | null;
  section: string | null;
  gender: string | null;
  current_semester: number | null;
  cgpa: number | null;
  active_backlogs: number | null;
  tenth_percent: number | null;
  twelfth_percent: number | null;
  diploma_percent: number | null;
  gap_years: number | null;
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  skills: { id: string; name: string }[];
  missing_fields: string[];
}

interface Master {
  id: string;
  name: string;
  code?: string;
}

// number input value: empty string means not filled
function num(value: string) {
  return value === "" ? undefined : Number(value);
}

export default function ProfilePage() {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [departments, setDepartments] = useState<Master[]>([]);
  const [batches, setBatches] = useState<Master[]>([]);
  const [allSkills, setAllSkills] = useState<Master[]>([]);
  const [form, setForm] = useState<Record<string, string>>({});
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      const [p, deps, bats, skills] = await Promise.all([
        get<Profile>("/student/profile"),
        get<Master[]>("/masters/departments"),
        get<Master[]>("/masters/batches"),
        get<Master[]>("/masters/skills"),
      ]);
      setProfile(p);
      setDepartments(deps);
      setBatches(bats);
      setAllSkills(skills);
      setSelectedSkills(p.skills.map((s) => s.id));
      setForm({
        roll_number: p.roll_number ?? "",
        phone: p.phone ?? "",
        department_id: p.department?.id ?? "",
        batch_id: p.batch?.id ?? "",
        section: p.section ?? "",
        gender: p.gender ?? "",
        current_semester: p.current_semester?.toString() ?? "",
        cgpa: p.cgpa?.toString() ?? "",
        active_backlogs: p.active_backlogs?.toString() ?? "",
        tenth_percent: p.tenth_percent?.toString() ?? "",
        twelfth_percent: p.twelfth_percent?.toString() ?? "",
        diploma_percent: p.diploma_percent?.toString() ?? "",
        gap_years: p.gap_years?.toString() ?? "",
        github_url: p.github_url ?? "",
        linkedin_url: p.linkedin_url ?? "",
        portfolio_url: p.portfolio_url ?? "",
      });
    }
    load().catch(() => {});
  }, []);

  function set(key: string, value: string) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function toggleSkill(id: string) {
    setSelectedSkills((old) =>
      old.includes(id) ? old.filter((s) => s !== id) : [...old, id],
    );
  }

  async function save() {
    setBusy(true);
    try {
      const body: Record<string, unknown> = {};
      if (form.roll_number) body.roll_number = form.roll_number;
      if (form.phone) body.phone = form.phone;
      if (form.department_id) body.department_id = form.department_id;
      if (form.batch_id) body.batch_id = form.batch_id;
      if (form.section) body.section = form.section;
      if (form.gender) body.gender = form.gender;
      body.current_semester = num(form.current_semester);
      body.cgpa = num(form.cgpa);
      body.active_backlogs = num(form.active_backlogs);
      body.tenth_percent = num(form.tenth_percent);
      body.twelfth_percent = num(form.twelfth_percent);
      body.diploma_percent = num(form.diploma_percent);
      body.gap_years = num(form.gap_years);
      if (form.github_url) body.github_url = form.github_url;
      if (form.linkedin_url) body.linkedin_url = form.linkedin_url;
      if (form.portfolio_url) body.portfolio_url = form.portfolio_url;

      // drop undefined so empty fields stay untouched
      for (const key of Object.keys(body)) {
        if (body[key] === undefined) delete body[key];
      }

      await patch("/student/profile", body);
      await put("/student/skills", { skill_ids: selectedSkills });

      const fresh = await get<Profile>("/student/profile");
      setProfile(fresh);
      toast("Profile saved");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!profile) return <Loading />;

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Companies see this when you apply"
        action={
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save profile"}
          </button>
        }
      />

      <p className="-mt-2 mb-6 text-sm">
        <a href="/student/resumes" className="font-semibold text-accent">
          My resumes →
        </a>
      </p>

      {profile.missing_fields.length > 0 && (
        <div className="card mb-4" style={{ borderColor: "var(--warning)" }}>
          <p className="font-semibold text-warning">Still missing</p>
          <p className="mt-1 text-sm text-muted">
            {profile.missing_fields.join(", ").replaceAll("_", " ")} — drives
            check these for eligibility
          </p>
        </div>
      )}

      <div className="card mb-4">
        <h2 className="text-lg font-bold">Basic details</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <Label>Full name</Label>
            <input className="input" value={profile.full_name} disabled />
          </div>
          <div>
            <Label>Email</Label>
            <input className="input" value={profile.email} disabled />
          </div>
          <div>
            <Label>Roll number</Label>
            <input className="input" value={form.roll_number} onChange={(e) => set("roll_number", e.target.value)} placeholder="e.g. 21CSE045" />
          </div>
          <div>
            <Label>Phone</Label>
            <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="9876543210" />
          </div>
          <div>
            <Label>Department</Label>
            <select className="input" value={form.department_id} onChange={(e) => set("department_id", e.target.value)}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Batch</Label>
            <select className="input" value={form.batch_id} onChange={(e) => set("batch_id", e.target.value)}>
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Section</Label>
            <input className="input" value={form.section} onChange={(e) => set("section", e.target.value)} placeholder="A" />
          </div>
          <div>
            <Label>Gender</Label>
            <select className="input" value={form.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <Label>Current semester</Label>
            <input className="input" type="number" min={1} max={8} value={form.current_semester} onChange={(e) => set("current_semester", e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card mb-4">
        <h2 className="text-lg font-bold">Academics</h2>
        <p className="mt-1 text-sm text-muted">Eligibility checks use these numbers</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <Label>CGPA</Label>
            <input className="input" type="number" step="0.01" min={0} max={10} value={form.cgpa} onChange={(e) => set("cgpa", e.target.value)} placeholder="8.40" />
          </div>
          <div>
            <Label>Active backlogs</Label>
            <input className="input" type="number" min={0} value={form.active_backlogs} onChange={(e) => set("active_backlogs", e.target.value)} placeholder="0" />
          </div>
          <div>
            <Label>Gap years</Label>
            <input className="input" type="number" min={0} value={form.gap_years} onChange={(e) => set("gap_years", e.target.value)} placeholder="0" />
          </div>
          <div>
            <Label>10th percent</Label>
            <input className="input" type="number" step="0.01" min={0} max={100} value={form.tenth_percent} onChange={(e) => set("tenth_percent", e.target.value)} placeholder="90" />
          </div>
          <div>
            <Label>12th percent</Label>
            <input className="input" type="number" step="0.01" min={0} max={100} value={form.twelfth_percent} onChange={(e) => set("twelfth_percent", e.target.value)} placeholder="85" />
          </div>
          <div>
            <Label>Diploma percent (lateral entry)</Label>
            <input className="input" type="number" step="0.01" min={0} max={100} value={form.diploma_percent} onChange={(e) => set("diploma_percent", e.target.value)} placeholder="Optional" />
          </div>
        </div>
      </div>

      <div className="card mb-4">
        <h2 className="text-lg font-bold">Skills</h2>
        <p className="mt-1 text-sm text-muted">Pick the skills you have — drives show your match</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {allSkills.map((s) => {
            const selected = selectedSkills.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => toggleSkill(s.id)}
                className={selected ? "btn btn-primary" : "btn btn-ghost"}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-bold">Links</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <Label>GitHub</Label>
            <input className="input" value={form.github_url} onChange={(e) => set("github_url", e.target.value)} placeholder="https://github.com/you" />
          </div>
          <div>
            <Label>LinkedIn</Label>
            <input className="input" value={form.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} placeholder="https://linkedin.com/in/you" />
          </div>
          <div>
            <Label>Portfolio</Label>
            <input className="input" value={form.portfolio_url} onChange={(e) => set("portfolio_url", e.target.value)} placeholder="https://you.dev" />
          </div>
        </div>
      </div>
    </div>
  );
}
