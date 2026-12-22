"use client";

// masters, design from figma admin hi-fi 94:491 / 94:663
import { useCallback, useEffect, useState } from "react";
import { get, post, patch, apiError } from "@/lib/api";
import { Loading } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  Chip,
  ErrorCard,
  PageTitle,
  SectionTitle,
  StatCard,
  cardStyle,
  claySmallShadow,
  deepViolet,
  fredoka,
  ink,
  inputStyle,
  labelStyle,
  lavender,
  muted,
  primaryBtn,
  softBtn,
} from "@/components/admin-clay";
import { AlertTriangle } from "lucide-react";

interface Master {
  id: string;
  name: string;
  code?: string;
  graduation_year?: number;
  is_active: boolean;
}

type Kind = "departments" | "batches" | "skills";

export default function MastersPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState<Master[] | null>(null);
  const [batches, setBatches] = useState<Master[]>([]);
  const [skills, setSkills] = useState<Master[]>([]);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Kind>("departments");
  const [deptCode, setDeptCode] = useState("");
  const [deptName, setDeptName] = useState("");
  const [batchName, setBatchName] = useState("");
  const [batchYear, setBatchYear] = useState("");
  const [skillName, setSkillName] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    setError("");
    get<Master[]>("/masters/departments?all=1")
      .then(setDepartments)
      .catch((err) => setError(apiError(err)));
    get<Master[]>("/masters/batches?all=1").then(setBatches).catch(() => {});
    get<Master[]>("/masters/skills?all=1").then(setSkills).catch(() => {});
  }, []);

  useEffect(load, [load]);

  async function add(kind: Kind) {
    try {
      if (kind === "departments") {
        await post("/dept/masters/departments", { code: deptCode, name: deptName });
        setDeptCode("");
        setDeptName("");
      }
      if (kind === "batches") {
        await post("/dept/masters/batches", {
          name: batchName,
          graduation_year: Number(batchYear),
        });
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

  // deactivating asks first, and can always be undone (figma note)
  async function setActive(kind: Kind, item: Master, active: boolean) {
    if (!active) {
      const ok = window.confirm(
        `Deactivate ${item.name}? Nothing is deleted — past drives, applications and offers keep their history, and you can reactivate any time.`,
      );
      if (!ok) return;
    }
    try {
      await patch(`/dept/masters/${kind}/${item.id}`, { is_active: active });
      toast(active ? "Reactivated" : "Deactivated");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (error) return <ErrorCard message={error} onRetry={load} />;
  if (!departments) return <Loading />;

  // search + active first, so the list is easy to scan
  const visible = (rows: Master[]) =>
    rows
      .filter((r) => (r.name + " " + (r.code ?? "")).toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name));

  const activeCount = (rows: Master[]) => rows.filter((r) => r.is_active).length;
  const inactiveCount = (rows: Master[]) => rows.length - activeCount(rows);

  function row(kind: Kind, item: Master, tile: string, sub: string) {
    return (
      <div
        key={item.id}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          background: item.is_active ? lavender : "#F6F3FF",
          borderRadius: 24,
          padding: "12px 16px",
          minHeight: 64,
          opacity: item.is_active ? 1 : 0.75,
        }}
      >
        <span
          aria-hidden
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: 46,
            height: 38,
            padding: "0 10px",
            borderRadius: 14,
            background: "#FFFFFF",
            boxShadow: claySmallShadow,
            color: deepViolet,
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 14,
            flexShrink: 0,
          }}
        >
          {tile}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontWeight: 700, fontSize: 15, color: ink }}>
            {item.name}
          </span>
          <span style={{ display: "block", fontSize: 13, color: muted, marginTop: 2 }}>
            {sub}
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={item.is_active}
          aria-label={`${item.name} active`}
          title={item.is_active ? "Active — tap to deactivate" : "Inactive — tap to reactivate"}
          onClick={() => setActive(kind, item, !item.is_active)}
          style={{
            width: 56, height: 32, borderRadius: 999, border: "none", flexShrink: 0,
            background: item.is_active ? "#6A45E8" : "#D8D0F5", cursor: "pointer",
            display: "flex", alignItems: "center", padding: 4,
            justifyContent: item.is_active ? "flex-end" : "flex-start",
            transition: "all .18s ease",
          }}
        >
          <span style={{ width: 24, height: 24, borderRadius: "50%", background: "#fff", boxShadow: claySmallShadow }} />
        </button>
      </div>
    );
  }

  const columns: { kind: Kind; title: string; sub: string; body: React.ReactNode }[] = [
    {
      kind: "departments",
      title: "Departments",
      sub: "Branches students belong to",
      body: (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {visible(departments).map((d) =>
              row("departments", d, d.code ?? "—", d.is_active ? "Active" : "Inactive · history kept"),
            )}
            {departments.length === 0 && (
              <p style={{ fontSize: 14, color: muted }}>No departments yet.</p>
            )}
          </div>
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={labelStyle} htmlFor="dept-code">Code</label>
              <input
                id="dept-code"
                style={inputStyle}
                placeholder="e.g. CSE"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle} htmlFor="dept-name">Name</label>
              <input
                id="dept-name"
                style={inputStyle}
                placeholder="Department name"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
              />
            </div>
            <button type="button" style={{ ...primaryBtn, width: "100%" }} onClick={() => add("departments")}>
              Add department
            </button>
          </div>
        </>
      ),
    },
    {
      kind: "batches",
      title: "Batches",
      sub: "Graduation year drives eligibility",
      body: (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {visible(batches).map((b) =>
              row(
                "batches",
                b,
                b.name,
                b.is_active ? `Graduates ${b.graduation_year ?? "—"}` : "Inactive · offers kept",
              ),
            )}
            {batches.length === 0 && (
              <p style={{ fontSize: 14, color: muted }}>No batches yet.</p>
            )}
          </div>
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={labelStyle} htmlFor="batch-name">Batch name</label>
              <input
                id="batch-name"
                style={inputStyle}
                placeholder="e.g. 2029"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle} htmlFor="batch-year">Graduation year</label>
              <input
                id="batch-year"
                style={inputStyle}
                type="number"
                placeholder="2029"
                value={batchYear}
                onChange={(e) => setBatchYear(e.target.value)}
              />
            </div>
            <button type="button" style={{ ...primaryBtn, width: "100%" }} onClick={() => add("batches")}>
              Add batch
            </button>
          </div>
        </>
      ),
    },
    {
      kind: "skills",
      title: "Skills",
      sub: "Used in drive skill matching — add as many as you want, no limit",
      body: (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {visible(skills).map((s) =>
              row("skills", s, s.name.slice(0, 2).toUpperCase(), s.is_active ? "Active" : "Inactive · history kept"),
            )}
            {skills.length === 0 && (
              <p style={{ fontSize: 14, color: muted }}>No skills yet.</p>
            )}
          </div>
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={labelStyle} htmlFor="skill-name">Skill name</label>
              <input
                id="skill-name"
                style={inputStyle}
                placeholder="e.g. Kotlin"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && skillName.trim() && add("skills")}
              />
            </div>
            <button type="button" style={{ ...primaryBtn, width: "100%" }} onClick={() => add("skills")}>
              Add skill
            </button>
          </div>
        </>
      ),
    },
  ];

  return (
    <div>
      <PageTitle
        title="Masters"
        subtitle="Departments, batches and skills used across PlacePath — one list, everywhere."
      />

      <input
        style={{ ...inputStyle, marginBottom: 16 }}
        placeholder="Search departments, batches, skills..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search masters"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          value={activeCount(departments)}
          label="Departments active"
          sub={`${inactiveCount(departments)} inactive`}
        />
        <StatCard
          value={activeCount(batches)}
          label="Batches active"
          sub={batches.filter((b) => b.is_active).map((b) => b.name).join(" + ") || "None yet"}
          tint="#EAF5FF"
        />
        <StatCard
          value={activeCount(skills)}
          label="Skills active"
          sub={`${inactiveCount(skills)} inactive`}
          tint="#E4FAF0"
        />
      </div>

      {/* mobile tabs from the figma frame */}
      <div
        className="flex lg:hidden"
        role="tablist"
        aria-label="Master type"
        style={{
          gap: 8,
          marginTop: 20,
          background: "#FFFFFF",
          borderRadius: 999,
          padding: 6,
          boxShadow: claySmallShadow,
        }}
      >
        {columns.map((col) => (
          <button
            key={col.kind}
            type="button"
            role="tab"
            aria-selected={tab === col.kind}
            onClick={() => setTab(col.kind)}
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 999,
              border: "none",
              background: tab === col.kind ? "#6A45E8" : "transparent",
              color: tab === col.kind ? "#FFFFFF" : ink,
              fontFamily: tab === col.kind ? fredoka : undefined,
              fontWeight: 600,
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            {col.title}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {columns.map((col) => (
          <div
            key={col.kind}
            className={tab === col.kind ? "block" : "hidden lg:block"}
            style={cardStyle}
          >
            <SectionTitle
              right={
                <Chip>
                  {activeCount(
                    col.kind === "departments" ? departments : col.kind === "batches" ? batches : skills,
                  )}{" "}
                  active
                </Chip>
              }
            >
              {col.title}
            </SectionTitle>
            <p style={{ fontSize: 13.5, color: muted, marginTop: -8, marginBottom: 16 }}>
              {col.sub}
            </p>
            {col.body}
          </div>
        ))}
      </div>

      <div
        style={{
          ...cardStyle,
          background: "#FFF6DE",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 16,
          marginTop: 20,
        }}
      >
        <span
          aria-hidden
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "#FFFFFF",
            boxShadow: claySmallShadow,
            color: "#9A3F0E",
          }}
        >
          <AlertTriangle size={23} />
        </span>
        <div style={{ flex: 1, minWidth: 240 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: ink }}>
            Deactivating is safe — and reversible
          </p>
          <p style={{ fontSize: 14, color: muted, marginTop: 4 }}>
            You will be asked to confirm first. Nothing is deleted: past drives,
            applications and offers keep their history, and Reactivate stays available.
          </p>
        </div>
        <Chip tint="#FFFFFF" color={ink}>
          {inactiveCount(departments) + inactiveCount(batches) + inactiveCount(skills)} inactive
        </Chip>
      </div>
    </div>
  );
}
