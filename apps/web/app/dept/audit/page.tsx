"use client";

// audit logs, design from figma admin hi-fi 94:2197 / 94:2339
import { useCallback, useEffect, useMemo, useState } from "react";
import { get, apiError } from "@/lib/api";
import { Loading } from "@/components/ui";
import {
  Chip,
  ErrorCard,
  PageTitle,
  StatCard,
  cardStyle,
  claySmallShadow,
  deepViolet,
  fredoka,
  ink,
  inputStyle,
  lavender,
  muted,
  primaryBtn,
  softBtn,
} from "@/components/admin-clay";
import { Download, Info, Search } from "lucide-react";

interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target_type: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

const filters = ["All", "Drives", "Imports", "Offers", "Admin"] as const;

// plain words, not raw codes (figma subtitle)
function plainAction(action: string) {
  const words = action.replaceAll("_", " ").replaceAll(".", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function plainDetails(details: Record<string, unknown> | null) {
  if (!details) return "—";
  const parts = Object.entries(details)
    .filter(([, v]) => v !== null && v !== undefined && typeof v !== "object")
    .map(([k, v]) => `${k.replaceAll("_", " ")}: ${String(v)}`);
  return parts.length ? parts.join(" · ") : "—";
}

function groupOf(entry: AuditEntry) {
  const text = `${entry.action} ${entry.target_type}`.toLowerCase();
  if (text.includes("import")) return "Imports";
  if (text.includes("offer")) return "Offers";
  if (text.includes("invite") || text.includes("admin") || text.includes("master") || text.includes("skill") || text.includes("department") || text.includes("batch")) return "Admin";
  return "Drives";
}

function whenText(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    setError("");
    get<AuditEntry[]>("/dept/audit-logs")
      .then(setLogs)
      .catch((err) => setError(apiError(err)));
  }, []);

  useEffect(load, [load]);

  const visible = useMemo(() => {
    if (!logs) return [];
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filter !== "All" && groupOf(entry) !== filter) return false;
      if (!q) return true;
      const hay = `${entry.actor} ${plainAction(entry.action)} ${plainDetails(entry.details)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [logs, search, filter]);

  if (error) return <ErrorCard message={error} onRetry={load} />;
  if (!logs) return <Loading />;

  const sensitive = logs.filter((e) =>
    /offer|eligib|invite|export/i.test(`${e.action} ${e.target_type}`),
  ).length;
  const shown = showAll ? visible : visible.slice(0, 12);

  function exportCsv() {
    const rows = [
      ["When (IST)", "Who", "Action", "What happened"],
      ...visible.map((e) => [
        whenText(e.created_at),
        e.actor,
        plainAction(e.action),
        plainDetails(e.details),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "placepath-audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageTitle
        title="Audit logs"
        subtitle="Who did what, for sensitive actions — in plain words, not raw data."
        action={
          <button type="button" onClick={exportCsv} style={softBtn}>
            <Download size={17} /> Export CSV
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          value={logs.length}
          label="Events recorded"
          sub="Across drives, imports & offers"
        />
        <StatCard
          value={sensitive}
          label="Sensitive actions"
          sub="Offers, eligibility & invites"
          tint="#FFF6DE"
        />
        <StatCard
          value="Read-only"
          label="Nobody can edit history"
          sub="Kept for the full season"
          tint="#E4FAF0"
        />
      </div>

      <div style={{ ...cardStyle, marginTop: 20 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ position: "relative", flex: "1 1 280px" }}>
            <span
              aria-hidden
              style={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                color: muted,
                display: "inline-flex",
              }}
            >
              <Search size={18} />
            </span>
            <input
              aria-label="Search the log"
              style={{ ...inputStyle, paddingLeft: 46, borderRadius: 999 }}
              placeholder="Company, action or person's role…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                style={{
                  minHeight: 44,
                  padding: "0 18px",
                  borderRadius: 999,
                  border: "none",
                  background: filter === f ? "#6A45E8" : lavender,
                  color: filter === f ? "#FFFFFF" : ink,
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p style={{ fontSize: 14.5, color: muted, padding: "12px 0" }}>
            {logs.length === 0
              ? "No audit entries yet. Sensitive actions will appear here as they happen."
              : "Nothing matches this search. Try a different word or filter."}
          </p>
        ) : (
          <>
            {/* desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ color: muted, fontSize: 12, letterSpacing: "0.05em" }}>
                    <th style={{ padding: "10px 14px", fontWeight: 700 }}>WHEN</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700 }}>WHO (ROLE)</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700 }}>ACTION</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700 }}>WHAT HAPPENED</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((entry) => (
                    <tr key={entry.id} style={{ borderTop: "1.5px solid #EFEAFF" }}>
                      <td style={{ padding: "16px 14px", fontSize: 14, whiteSpace: "nowrap" }}>
                        {whenText(entry.created_at)}
                      </td>
                      <td style={{ padding: "16px 14px", fontSize: 14.5, fontWeight: 600 }}>
                        {entry.actor}
                      </td>
                      <td style={{ padding: "16px 14px" }}>
                        <Chip>{plainAction(entry.action)}</Chip>
                      </td>
                      <td style={{ padding: "16px 14px", fontSize: 14, color: muted }}>
                        {plainDetails(entry.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* mobile cards */}
            <div className="flex flex-col gap-3 lg:hidden">
              {shown.map((entry) => (
                <div
                  key={entry.id}
                  style={{ background: lavender, borderRadius: 24, padding: "16px 18px" }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <p style={{ fontWeight: 700, fontSize: 15, color: ink }}>
                      {plainAction(entry.action)}
                    </p>
                    <span style={{ fontSize: 12.5, color: muted, whiteSpace: "nowrap" }}>
                      {whenText(entry.created_at)}
                    </span>
                  </div>
                  <p style={{ fontSize: 13.5, color: muted, marginTop: 6 }}>
                    {plainDetails(entry.details)}
                  </p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: deepViolet, marginTop: 8 }}>
                    {entry.actor}
                  </p>
                </div>
              ))}
            </div>

            {visible.length > shown.length && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                style={{ ...softBtn, width: "100%", marginTop: 16 }}
              >
                Older entries ({visible.length - shown.length}) ⌄
              </button>
            )}
          </>
        )}
      </div>

      <div
        style={{
          ...cardStyle,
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
            background: lavender,
            boxShadow: claySmallShadow,
            color: deepViolet,
          }}
        >
          <Info size={23} />
        </span>
        <div style={{ flex: 1, minWidth: 240 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19, color: ink }}>
            If the log can't load, you will see an error — never a fake “no entries”
          </p>
          <p style={{ fontSize: 14, color: muted, marginTop: 4 }}>
            Entries name who acted and what changed, in plain words.
          </p>
        </div>
        <button type="button" onClick={exportCsv} style={primaryBtn}>
          Export entries
        </button>
      </div>
    </div>
  );
}
