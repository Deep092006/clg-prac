"use client";

import { useEffect, useState } from "react";
import { get, post } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/astryx-ui";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";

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
      <PageHeader title="Notifications" subtitle="Deadlines, rounds and offers — the updates that actually move your season" />

      {items.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          hint="Application updates will show up here"
          actionLabel="View applications"
          actionHref="/student/applications"
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id} padding={4}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Text weight="semibold">{n.title}</Text>
                    {!n.is_read && <Badge variant="info" label="Unread" />}
                  </div>
                  {n.body && (
                    <Text type="supporting" color="secondary" display="block">
                      {n.body}
                    </Text>
                  )}
                  <Text type="supporting" color="secondary" display="block">
                    {new Date(n.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </Text>
                </div>
                {!n.is_read && (
                  <div className="shrink-0">
                    <Button label="Mark read" variant="ghost" size="sm" onClick={() => markRead(n.id)} />
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
