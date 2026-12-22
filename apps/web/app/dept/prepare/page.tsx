// department prepare: manage the college resource library and company packs
"use client";

import { useEffect, useState } from "react";
import { api, get, apiError } from "@/lib/api";
import { Loading } from "@/components/ui";
import { useToast } from "@/components/toast";
import { ChevronDown, Pencil, Plus, Search } from "lucide-react";
import {
  Chip,
  PageTitle,
  cardStyle,
  claySmallShadow,
  fredoka,
  ink,
  inputStyle,
  labelStyle,
  lavender,
  muted,
  primaryBtn,
  softBtn,
} from "@/components/admin-clay";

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
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showInactive, setShowInactive] = useState(false);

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
    setShowForm(true);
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

  const active = data.resources.filter((r) => r.isActive);
  const inactive = data.resources.filter((r) => !r.isActive);
  const packCompanies = data.companies.filter((c) =>
    data.resources.some((r) => r.companyId === c.id),
  );
  const freeCount = data.resources.filter((r) => r.isFree).length;
  const usedCategories = CATEGORIES.filter((c) =>
    data.resources.some((r) => r.category === c),
  );
  const biggest = usedCategories
    .map((c) => ({
      c,
      n: data.resources.filter((r) => r.category === c).length,
    }))
    .sort((a, b) => b.n - a.n)[0];

  const query = search.trim().toLowerCase();
  function matches(r: Resource) {
    if (filter !== "ALL" && r.category !== filter) return false;
    if (!query) return true;
    const hay = [
      r.title,
      r.category,
      r.skillId ? skillName.get(r.skillId) : "",
      r.companyId ? companyName.get(r.companyId) : "",
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(query);
  }
  const rows = active.filter(matches);
  const inactiveRows = inactive.filter(matches);

  const pretty = (s: string) =>
    s
      .toLowerCase()
      .replaceAll("_", " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .replace("Core Cs", "Core CS")
      .replace("Sql", "SQL")
      .replace("Dsa", "DSA")
      .replace("Hr", "HR");

  // company initial tile, clay colours rotate by name
  const tileColors = ["#141B34", "#0F5E5C", "#5B2A3C", "#B34A00", "#2448D8", "#7A2E2A"];
  function tileFor(r: Resource) {
    const name = r.companyId ? companyName.get(r.companyId) : null;
    if (!name) return { letter: "—", bg: "#8B7BC7" };
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
    return { letter: name[0].toUpperCase(), bg: tileColors[hash % tileColors.length] };
  }

  function resourceRow(r: Resource) {
    const tile = tileFor(r);
    return (
      <div
        key={r.id}
        className="flex items-center gap-3 rounded-[24px] px-4 py-3.5 lg:gap-4 lg:px-5"
        style={{ background: lavender, opacity: r.isActive ? 1 : 0.65 }}
      >
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[16px] text-white lg:h-12 lg:w-12"
          style={{
            background: tile.bg,
            fontFamily: fredoka,
            fontWeight: 600,
            boxShadow: claySmallShadow,
          }}
        >
          {tile.letter}
        </span>
        <div className="min-w-0 flex-1">
          <a
            href={r.url}
            target="_blank"
            rel="noreferrer"
            className="block text-[15px] font-bold leading-snug lg:text-[15.5px]"
            style={{ color: ink }}
          >
            {r.title} ↗
          </a>
          <p className="mt-0.5 text-[12.5px]" style={{ color: muted }}>
            {pretty(r.type)} · {pretty(r.difficulty)} ·{" "}
            {r.isFree ? "Free" : "Freemium"}
            {!r.isActive ? " · Inactive" : ""}
          </p>
          <p className="mt-0.5 hidden text-[12.5px] lg:block" style={{ color: "#5F3FE0" }}>
            Skill: {r.skillId ? skillName.get(r.skillId) : "General"} ·{" "}
            {r.companyId ? `${companyName.get(r.companyId)} pack` : "General prep"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 lg:hidden">
            <Chip tint="#EAF5FF" color="#1D4E79">
              {pretty(r.category)}
            </Chip>
            <Chip>
              {r.companyId ? `${companyName.get(r.companyId)} pack` : "General prep"}
            </Chip>
          </div>
        </div>
        <span className="hidden lg:block">
          <Chip tint="#EAF5FF" color="#1D4E79">
            {pretty(r.category)}
          </Chip>
        </span>
        <button
          type="button"
          onClick={() => edit(r)}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[14px]"
          style={{ ...softBtn, minHeight: 44, background: "#fff" }}
        >
          <Pencil size={15} />
          <span className="hidden sm:inline">Edit</span>
        </button>
      </div>
    );
  }

  const stats = [
    {
      value: data.resources.length,
      label: "Resources total",
      sub: `${active.length} active · ${inactive.length} inactive`,
      tint: "#EAF5FF",
    },
    {
      value: packCompanies.length,
      label: "Company packs",
      sub: packCompanies.map((c) => c.name).join(" · ") || "No packs yet",
      tint: lavender,
    },
    {
      value: freeCount,
      label: "Free resources",
      sub: `${data.resources.length - freeCount} freemium, clearly labelled`,
      tint: "#E4FAF0",
    },
    {
      value: usedCategories.length,
      label: "Categories",
      sub: biggest ? `${pretty(biggest.c)} is the biggest shelf` : "—",
      tint: "#FFF6DE",
    },
  ];

  const formCard = (
    <div style={{ ...cardStyle, borderRadius: 28 }} className="lg:!rounded-[32px]">
      <h2
        className="text-[19px] lg:text-[20px]"
        style={{ fontFamily: fredoka, fontWeight: 600 }}
      >
        {editingId ? "Edit resource" : "Add a resource"}
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed" style={{ color: muted }}>
        Students see it under Prepare, and in the company pack if tagged.
      </p>

      <div className="mt-4 space-y-3.5">
        <div>
          <label style={labelStyle}>Title</label>
          <input
            style={inputStyle}
            placeholder="e.g. Trees in one evening"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div>
          <label style={labelStyle}>Link (https://…)</label>
          <input
            style={inputStyle}
            placeholder="Paste a working link — we check it"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
        </div>
        <div>
          <label style={labelStyle}>Why this helps (one line)</label>
          <input
            style={inputStyle}
            placeholder="What will a student gain?"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label style={labelStyle}>Category</label>
            <select
              style={inputStyle}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {pretty(c)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Type</label>
            <select
              style={inputStyle}
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {pretty(t)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Level</label>
            <select
              style={inputStyle}
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {pretty(d)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Skill tag</label>
            <select
              style={inputStyle}
              value={form.skillId}
              onChange={(e) => setForm({ ...form, skillId: e.target.value })}
            >
              <option value="">No skill tag</option>
              {data.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label style={labelStyle}>Company pack</label>
          <select
            style={inputStyle}
            value={form.companyId}
            onChange={(e) => setForm({ ...form, companyId: e.target.value })}
          >
            <option value="">No company pack</option>
            {data.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} pack
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-6 pt-1">
          {(
            [
              { key: "isFree", label: "Free" },
              { key: "isActive", label: "Active" },
            ] as const
          ).map(({ key, label }) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <span className="text-[14px] font-semibold">{label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={form[key]}
                aria-label={label}
                onClick={() => setForm({ ...form, [key]: !form[key] })}
                className="relative h-8 w-14 shrink-0 rounded-full transition-colors"
                style={{
                  background: form[key] ? "#6A45E8" : "#D8CFF5",
                  boxShadow: claySmallShadow,
                }}
              >
                <span
                  className="absolute top-1 h-6 w-6 rounded-full bg-white transition-all"
                  style={{ left: form[key] ? 26 : 4, boxShadow: claySmallShadow }}
                />
              </button>
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="w-full disabled:opacity-60"
          style={{ ...primaryBtn, width: "100%" }}
        >
          {busy ? "Saving…" : editingId ? "Save changes" : "Add resource"}
        </button>

        {editingId && (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setShowForm(false);
              }}
              className="flex-1"
              style={{ ...softBtn, background: "#fff" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const r = data.resources.find((x) => x.id === editingId);
                if (r) deactivate(r);
                setEditingId(null);
                setForm(emptyForm);
                setShowForm(false);
              }}
              className="flex-1"
              style={{ ...softBtn, background: "#FDECEA", color: "#B42318" }}
            >
              Deactivate
            </button>
          </div>
        )}

        <p className="text-[12.5px] leading-relaxed" style={{ color: muted }}>
          Deactivating hides it from students and can be undone by editing.
          Broken links are flagged, never silently dropped.
        </p>
      </div>
    </div>
  );

  return (
    <div style={{ color: ink }}>
      <PageTitle
        title="Prepare resources"
        subtitle={`Your college library. Tag a resource with a company to put it in that company's prep pack on its drive pages. ${data.resources.length} resources · ${active.length} active · ${packCompanies.length} packs.`}
      />

      {/* stat cards, desktop like the frame */}
      <div className="mb-5 hidden gap-4 lg:grid lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-[28px] p-5"
            style={{ background: s.tint, boxShadow: claySmallShadow }}
          >
            <p
              className="text-[36px] leading-none"
              style={{ fontFamily: fredoka, fontWeight: 600 }}
            >
              {s.value}
            </p>
            <p className="mt-2 text-[15px] font-bold">{s.label}</p>
            <p className="mt-0.5 truncate text-[12.5px]" style={{ color: muted }}>
              {s.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-5">
        {/* library */}
        <div style={{ ...cardStyle, borderRadius: 28 }} className="min-w-0 lg:!rounded-[32px]">
          <label style={labelStyle}>Search resources</label>
          <div className="relative">
            <Search
              size={19}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
              style={{ color: muted }}
            />
            <input
              style={{ ...inputStyle, paddingLeft: 44, borderRadius: 999 }}
              placeholder="Search title, skill or company…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap">
            {["ALL", ...CATEGORIES].map((c) => {
              const count =
                c === "ALL"
                  ? data.resources.length
                  : data.resources.filter((r) => r.category === c).length;
              const selected = filter === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFilter(c)}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[13.5px] font-bold"
                  style={{
                    background: selected ? "#6A45E8" : lavender,
                    color: selected ? "#fff" : "#5F3FE0",
                    boxShadow: claySmallShadow,
                    fontFamily: fredoka,
                  }}
                >
                  {c === "ALL" ? "All" : pretty(c)} · {count}
                </button>
              );
            })}
          </div>

          <div className="mt-4 space-y-2.5">
            {rows.map(resourceRow)}
            {rows.length === 0 && (
              <p className="py-8 text-center text-[14px]" style={{ color: muted }}>
                No resources match. Try another search or category.
              </p>
            )}
          </div>

          {inactiveRows.length > 0 && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowInactive(!showInactive)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[20px] px-4 text-left"
                style={{ background: "#F8F5FF" }}
              >
                <span className="text-[13.5px] font-semibold" style={{ color: muted }}>
                  Inactive ({inactiveRows.length}) — hidden from students
                </span>
                <span
                  className="flex items-center gap-1 text-[13.5px] font-bold"
                  style={{ color: "#5F3FE0" }}
                >
                  {showInactive ? "Hide" : "Show"}
                  <ChevronDown
                    size={17}
                    style={{ transform: showInactive ? "rotate(180deg)" : undefined }}
                  />
                </span>
              </button>
              {showInactive && (
                <div className="mt-2.5 space-y-2.5">{inactiveRows.map(resourceRow)}</div>
              )}
            </div>
          )}
        </div>

        {/* add / edit form: always on desktop, toggle on mobile */}
        <div className="hidden min-w-0 lg:block">{formCard}</div>
        <div className="min-w-0 lg:hidden">
          {showForm ? (
            formCard
          ) : (
            <>
              {packCompanies.length > 0 && (
                <div
                  className="rounded-[24px] p-4"
                  style={{ background: "#FFF6DE" }}
                >
                  <p className="text-[14.5px] font-bold" style={{ color: "#6B4E00" }}>
                    Company packs reach drive pages
                  </p>
                  <p className="mt-0.5 text-[13px]" style={{ color: "#6B4E00" }}>
                    {packCompanies.map((c) => c.name).join(" · ")}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-4 w-full"
                style={{ ...primaryBtn, width: "100%", minHeight: 56 }}
              >
                <Plus size={19} strokeWidth={3} />
                Add resource
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
