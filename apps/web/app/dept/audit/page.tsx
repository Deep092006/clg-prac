"use client";

import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/ui";

interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target_type: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditEntry[] | null>(null);

  useEffect(() => {
    get<AuditEntry[]>("/dept/audit-logs").then(setLogs).catch(() => setLogs([]));
  }, []);

  if (!logs) return <Loading />;

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle="Who did what, for sensitive actions" />

      {logs.length === 0 ? (
        <EmptyState title="No audit entries yet" />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="px-5 py-3 font-medium">When</th>
                <th className="px-5 py-3 font-medium">Who</th>
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="table-row">
                  <td className="px-5 py-3 whitespace-nowrap">
                    {new Date(l.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </td>
                  <td className="px-5 py-3">{l.actor}</td>
                  <td className="px-5 py-3">
                    <span className="badge bg-accentsoft text-accent">{l.action}</span>
                  </td>
                  <td className="px-5 py-3 text-muted">
                    {l.details ? JSON.stringify(l.details) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
