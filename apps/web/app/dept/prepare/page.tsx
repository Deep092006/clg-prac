// department prepare: manage the college resource library and company packs
"use client";

import { useEffect, useState } from "react";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category: string;
  type: string;
  difficulty: string;
  skillId: string | null;
  companyId: string | null;
  isFree: boolean;
  isActive: boolean;
}

interface Data {
  resources: Resource[];
  skills: { id: string; name: string }[];
  companies: { id: string; name: string }[];
}

const CATEGORIES = ["DSA", "APTITUDE", "CORE_CS", "SQL", "WEB", "SYSTEM_DESIGN", "HR", "COMPANY"];
const TYPES = ["WEBSITE", "VIDEO", "PRACTICE", "ARTICLE", "PDF"];
const DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

const emptyForm = {
  title: "",
  url: "",
  description: "",
  category: "DSA",
  type: "WEBSITE",
  difficulty: "BEGINNER",
  skillId: "",
  companyId: "",
  isFree: true,
  isActive: true,
};

export default function DeptPreparePage() {
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("ALL");

  function load() {
    get<Data>("/dept/prepare/resources").then(setData).catch(() => setData(null));
  }

  useEffect(load, []);

  async function save() {
    setBusy(true);

    const body = {
      ...form,
      skillId: form.skillId || null,
      companyId: form.companyId || null,
    };

    try {
      if (editingId) {
        await api.patch(`/dept/prepare/resources/${editingId}`, body);
        toast("Resource updated");
      } else {
        await api.post("/dept/prepare/resources", body);
        toast("Resource added");
      }

      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  function edit(r: Resource) {
    setEditingId(r.id);
    setForm({
      title: r.title,
      url: r.url,
      description: r.description ?? "",
      category: r.category,
      type: r.type,
      difficulty: r.difficulty,
      skillId: r.skillId ?? "",
      companyId: r.companyId ?? "",
      isFree: r.isFree,
      isActive: r.isActive,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deactivate(r: Resource) {
    try {
      await api.delete(`/dept/prepare/resources/${r.id}`);
      toast("Resource deactivated");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (!data) return <Loading />;

  const skillName = new Map(data.skills.map((s) => [s.id, s.name]));
  const companyName = new Map(data.companies.map((c) => [c.id, c.name]));
  const rows = data.resources.filter((r) => filter === "ALL" || r.category === filter);

  const inputCls = "w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm";

  return (
    <div>
      <PageHeader
        title="Prepare Resources"
        subtitle="Your college library. Tag a resource with a company to put it in that company's prep pack on its drive pages."
      />

      <div className="card mb-6">
        <p className="mb-3 font-bold">{editingId ? "Edit resource" : "Add a resource"}</p>

        <div className="grid gap-3 md:grid-cols-2">
          <input className={inputCls} placeholder="Title" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className={inputCls} placeholder="https://..." value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <input className={inputCls} placeholder="One line: why this helps" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />

          <div className="flex gap-2">
            <select className={inputCls} value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select className={inputCls} value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <select className={inputCls} value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
              {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>

          <select className={inputCls} value={form.skillId}
            onChange={(e) => setForm({ ...form, skillId: e.target.value })}>
            <option value="">No skill tag (general prep)</option>
            {data.skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>

          <select className={inputCls} value={form.companyId}
            onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
            <option value="">No company pack</option>
            {data.companies.map((c) => <option key={c.id} value={c.id}>{c.name} pack</option>)}
          </select>
        </div>

        <div className="mt-3 flex items-center gap-4">
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={form.isFree}
              onChange={(e) => setForm({ ...form, isFree: e.target.checked })} />
            Free
          </label>
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active
          </label>

          <button onClick={save} disabled={busy} className="btn btn-primary ml-auto">
            {busy ? "Saving..." : editingId ? "Save changes" : "Add resource"}
          </button>

          {editingId && (
            <button onClick={() => { setEditingId(null); setForm(emptyForm); }} className="btn btn-ghost">
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {["ALL", ...CATEGORIES].map((c) => (
          <button key={c} onClick={() => setFilter(c)}
            className={`rounded-full px-3 py-1.5 text-sm ${filter === c ? "bg-neutral-900 text-white" : "border border-neutral-300 bg-white"}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200">
              <th className="p-3">Title</th>
              <th className="p-3">Category</th>
              <th className="p-3">Skill</th>
              <th className="p-3">Company pack</th>
              <th className="p-3">Active</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-neutral-100">
                <td className="p-3">
                  <a href={r.url} target="_blank" rel="noreferrer" className="font-semibold text-accent">
                    {r.title} ↗
                  </a>
                  <span className="ml-2 text-xs text-muted">{r.type} · {r.difficulty}{r.isFree ? " · Free" : " · Freemium"}</span>
                </td>
                <td className="p-3">{r.category}</td>
                <td className="p-3">{r.skillId ? skillName.get(r.skillId) : "—"}</td>
                <td className="p-3">{r.companyId ? companyName.get(r.companyId) : "—"}</td>
                <td className="p-3">{r.isActive ? "Yes" : "No"}</td>
                <td className="p-3 whitespace-nowrap">
                  <button onClick={() => edit(r)} className="btn btn-ghost">Edit</button>
                  {r.isActive && (
                    <button onClick={() => deactivate(r)} className="btn btn-danger">Deactivate</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
