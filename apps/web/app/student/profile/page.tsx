"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { get, patch, put, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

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
        subtitle="This is what companies see when you apply. Complete it once, and every drive checks itself against you."
        action={
          <Button
            label={busy ? "Saving…" : "Save profile"}
            variant="primary"
            isLoading={busy}
            onClick={save}
          />
        }
      />

      <div className="-mt-2 mb-6">
        <Link href="/student/resumes" as={NextLink} weight="semibold">
          My resumes →
        </Link>
      </div>

      {profile.missing_fields.length > 0 && (
        <div className="mb-4">
          <Card padding={4} variant="yellow">
            <Text weight="semibold" display="block">
              Still missing
            </Text>
            <Text type="supporting" color="secondary" display="block">
              {profile.missing_fields.join(", ").replaceAll("_", " ")} — drives
              check these for eligibility
            </Text>
          </Card>
        </div>
      )}

      <div className="mb-4">
        <Card padding={4}>
          <Heading level={2}>Basic details</Heading>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <TextInput label="Full name" value={profile.full_name} isDisabled />
            <TextInput label="Email" value={profile.email} isDisabled />
            <TextInput
              label="Roll number"
              value={form.roll_number}
              onChange={(v) => set("roll_number", v)}
              placeholder="e.g. 21CSE045"
            />
            <TextInput
              label="Phone"
              type="tel"
              value={form.phone}
              onChange={(v) => set("phone", v)}
              placeholder="9876543210"
            />
            <Selector
              label="Department"
              placeholder="Select department"
              value={form.department_id || undefined}
              onChange={(v) => set("department_id", v ?? "")}
              options={departments.map((d) => ({
                value: d.id,
                label: `${d.code} — ${d.name}`,
              }))}
            />
            <Selector
              label="Batch"
              placeholder="Select batch"
              value={form.batch_id || undefined}
              onChange={(v) => set("batch_id", v ?? "")}
              options={batches.map((b) => ({ value: b.id, label: b.name }))}
            />
            <TextInput
              label="Section"
              value={form.section}
              onChange={(v) => set("section", v)}
              placeholder="A"
            />
            <Selector
              label="Gender"
              placeholder="Select"
              value={form.gender || undefined}
              onChange={(v) => set("gender", v ?? "")}
              options={[
                { value: "MALE", label: "Male" },
                { value: "FEMALE", label: "Female" },
                { value: "OTHER", label: "Other" },
              ]}
            />
            <TextInput
              label="Current semester"
              inputMode="numeric"
              value={form.current_semester}
              onChange={(v) => set("current_semester", v)}
            />
          </div>
        </Card>
      </div>

      <div className="mb-4">
        <Card padding={4}>
          <Heading level={2}>Academics</Heading>
          <Text type="supporting" color="secondary" display="block">
            Eligibility checks use these numbers
          </Text>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <TextInput
              label="CGPA"
              inputMode="decimal"
              value={form.cgpa}
              onChange={(v) => set("cgpa", v)}
              placeholder="8.40"
            />
            <TextInput
              label="Active backlogs"
              inputMode="numeric"
              value={form.active_backlogs}
              onChange={(v) => set("active_backlogs", v)}
              placeholder="0"
            />
            <TextInput
              label="Gap years"
              inputMode="numeric"
              value={form.gap_years}
              onChange={(v) => set("gap_years", v)}
              placeholder="0"
            />
            <TextInput
              label="10th percent"
              inputMode="decimal"
              value={form.tenth_percent}
              onChange={(v) => set("tenth_percent", v)}
              placeholder="90"
            />
            <TextInput
              label="12th percent"
              inputMode="decimal"
              value={form.twelfth_percent}
              onChange={(v) => set("twelfth_percent", v)}
              placeholder="85"
            />
            <TextInput
              label="Diploma percent (lateral entry)"
              inputMode="decimal"
              value={form.diploma_percent}
              onChange={(v) => set("diploma_percent", v)}
              placeholder="Optional"
            />
          </div>
        </Card>
      </div>

      <div className="mb-4">
        <Card padding={4}>
          <Heading level={2}>Skills</Heading>
          <Text type="supporting" color="secondary" display="block">
            Pick the skills you have — drives show your match
          </Text>
          <div className="mt-4 flex flex-wrap gap-2">
            {allSkills.map((s) => {
              const selected = selectedSkills.includes(s.id);
              return (
                <Button
                  key={s.id}
                  label={s.name}
                  variant={selected ? "primary" : "ghost"}
                  onClick={() => toggleSkill(s.id)}
                />
              );
            })}
          </div>
        </Card>
      </div>

      <Card padding={4}>
        <Heading level={2}>Links</Heading>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <TextInput
            label="GitHub"
            type="url"
            value={form.github_url}
            onChange={(v) => set("github_url", v)}
            placeholder="https://github.com/you"
          />
          <TextInput
            label="LinkedIn"
            type="url"
            value={form.linkedin_url}
            onChange={(v) => set("linkedin_url", v)}
            placeholder="https://linkedin.com/in/you"
          />
          <TextInput
            label="Portfolio"
            type="url"
            value={form.portfolio_url}
            onChange={(v) => set("portfolio_url", v)}
            placeholder="https://you.dev"
          />
        </div>
      </Card>
    </div>
  );
}
