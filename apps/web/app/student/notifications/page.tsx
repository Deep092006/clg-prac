"use client";

import { useEffect, useState } from "react";
import { get, post } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/ui";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[] | null>(null);

  function load() {
    get<{ items: NotificationItem[] }>("/notifications")
      .then((d) => setItems(d.items))
      .catch(() => setItems([]));
  }

  useEffect(load, []);

  async function markRead(id: string) {
    await post(`/notifications/${id}/read`);
    load();
  }

  if (!items) return <Loading />;

  return (
    <div>
      <PageHeader title="Notifications" subtitle="Updates on your applications" />

      {items.length === 0 ? (
        <EmptyState title="Nothing here yet" hint="Application updates will show up here" />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className="card flex items-start justify-between gap-3"
              style={!n.is_read ? { borderColor: "var(--accent)" } : undefined}
            >
              <div>
                <p className="font-semibold">{n.title}</p>
                {n.body && <p className="text-sm text-muted">{n.body}</p>}
                <p className="mt-1 text-xs text-muted">
                  {new Date(n.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
              {!n.is_read && (
                <button className="btn btn-ghost shrink-0" onClick={() => markRead(n.id)}>
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
