"use client";

import { useEffect, useState } from "react";
import { get, post, patch, apiError } from "@/lib/api";
import { Label, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

interface Master {
  id: string;
  name: string;
  code?: string;
  graduation_year?: number;
  is_active: boolean;
}

export default function MastersPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState<Master[] | null>(null);
  const [batches, setBatches] = useState<Master[]>([]);
  const [skills, setSkills] = useState<Master[]>([]);
  const [deptCode, setDeptCode] = useState("");
  const [deptName, setDeptName] = useState("");
  const [batchName, setBatchName] = useState("");
  const [batchYear, setBatchYear] = useState("");
  const [skillName, setSkillName] = useState("");

  function load() {
    get<Master[]>("/masters/departments").then(setDepartments).catch(() => {});
    get<Master[]>("/masters/batches").then(setBatches).catch(() => {});
    get<Master[]>("/masters/skills").then(setSkills).catch(() => {});
  }

  useEffect(load, []);

  async function add(kind: "departments" | "batches" | "skills") {
    try {
      if (kind === "departments") {
        await post("/dept/masters/departments", { code: deptCode, name: deptName });
        setDeptCode("");
        setDeptName("");
      }
      if (kind === "batches") {
        await post("/dept/masters/batches", { name: batchName, graduation_year: Number(batchYear) });
        setBatchName("");
        setBatchYear("");
      }
      if (kind === "skills") {
        await post("/dept/masters/skills", { name: skillName });
        setSkillName("");
      }
      toast("Added");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  async function deactivate(kind: string, id: string) {
    try {
      await patch(`/dept/masters/${kind}/${id}`, { is_active: false });
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (!departments) return <Loading />;

  return (
    <div>
      <PageHeader title="Masters" subtitle="Departments, batches and skills used across PlacePath" />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card">
          <h2 className="text-lg font-bold">Departments</h2>
          <div className="mt-3 space-y-2">
            {departments.map((d) => (
              <div key={d.id} className="flex items-center justify-between text-sm">
                <span><b>{d.code}</b> · {d.name}</span>
                {d.is_active && (
                  <button className="text-xs text-danger hover:underline" onClick={() => deactivate("departments", d.id)}>
                    Deactivate
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border pt-4">
            <input className="input" placeholder="Code, e.g. CSE" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} />
            <input className="input" placeholder="Name" value={deptName} onChange={(e) => setDeptName(e.target.value)} />
            <button className="btn btn-primary w-full" onClick={() => add("departments")}>Add department</button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold">Batches</h2>
          <div className="mt-3 space-y-2">
            {batches.map((b) => (
              <div key={b.id} className="flex items-center justify-between text-sm">
                <span>{b.name} · {b.graduation_year}</span>
                {b.is_active && (
                  <button className="text-xs text-danger hover:underline" onClick={() => deactivate("batches", b.id)}>
                    Deactivate
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border pt-4">
            <input className="input" placeholder="Name, e.g. 2027" value={batchName} onChange={(e) => setBatchName(e.target.value)} />
            <input className="input" type="number" placeholder="Graduation year" value={batchYear} onChange={(e) => setBatchYear(e.target.value)} />
            <button className="btn btn-primary w-full" onClick={() => add("batches")}>Add batch</button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold">Skills</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s.id} className="badge bg-surface2 text-muted">
                {s.name}
                {s.is_active && (
                  <button className="ml-1 text-danger" onClick={() => deactivate("skills", s.id)}>×</button>
                )}
              </span>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border pt-4">
            <input className="input" placeholder="Skill name" value={skillName} onChange={(e) => setSkillName(e.target.value)} />
            <button className="btn btn-primary w-full" onClick={() => add("skills")}>Add skill</button>
          </div>
        </div>
      </div>
    </div>
  );
}
