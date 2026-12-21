// notifications: season updates as soft clay rows
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError} from "@/lib/api";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  mint: "#9BE8C8",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const mono = "var(--font-mono), monospace";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 32, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

// smaller clay recipe for chips and small pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// little puffy chip
function PuffyChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "7px 14px",
        fontSize: 13,
        fontWeight: 700,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  function load() {
    setLoadError(null);
    get<{ items: NotificationItem[] }>("/notifications")
      .then((d) => setItems(d.items))
      .catch((err) => setLoadError(apiError(err)));
  }

  useEffect(load, []);

  // a failed mark-read says so and the item stays unread
  async function markRead(id: string) {
    if (busyIds.has(id)) return;

    setBusyIds((prev) => new Set(prev).add(id));

    try {
      await post(`/notifications/${id}/read`);
      load();
    } catch {
      toast("Couldn't mark as read — try again", "error");
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your notifications"
        message="This is on us, not you — your updates are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!items) return <Loading />;

  const unread = items.filter((n) => !n.is_read).length;

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .clay-btn { transition: transform .18s ${SPRING}, box-shadow .18s ease; }
        .clay-btn:hover { transform: translateY(-2px) scale(1.02); }
        .clay-btn:active {
          transform: scale(.96);
          box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2) !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn { transition: none !important; }
        }
      `}</style>

      <div className="clay-pop">
        <div className="flex flex-wrap items-center gap-3">
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>Notifications</h1>
          {unread > 0 && (
            <PuffyChip bg={C.peach} color="#7A2E14">
              {unread} new
            </PuffyChip>
          )}
        </div>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6, maxWidth: 560, lineHeight: 1.55 }}>
          Deadlines, rounds and offers — the updates that actually move your season
        </p>
      </div>

      {items.length === 0 ? (
        <div className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "40px 36px", textAlign: "center", marginTop: 24 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Nothing here yet</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
            Application updates will show up here
          </p>
          <div style={{ marginTop: 20 }}>
            <Link
              href="/student/applications"
              className="clay-btn"
              style={{
                ...clay(C.violet, 999, true),
                display: "inline-flex",
                alignItems: "center",
                minHeight: 48,
                padding: "12px 26px",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 16,
                color: "#FFFFFF",
                textDecoration: "none",
              }}
            >
              View applications
            </Link>
          </div>
        </div>
      ) : (
        <div className="clay-pop clay-pop-1 space-y-4" style={{ marginTop: 24 }}>
          {items.map((n) => (
            <div key={n.id} style={{ ...clay(n.is_read ? C.lavenderPale : C.white, 30), padding: "20px 24px" }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* unread gets a soft pastel dot */}
                    <span
                      aria-hidden
                      className="shrink-0"
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                        background: n.is_read
                          ? C.lavender
                          : "radial-gradient(circle at 32% 26%, #FFD9CC, #FFB59E 60%, #E8764F)",
                        boxShadow: n.is_read
                          ? "inset 2px 2px 4px rgba(255,255,255,0.7)"
                          : "inset 2px 2px 4px rgba(255,255,255,0.45), 3px 4px 7px rgba(232,118,79,0.35)",
                      }}
                    />
                    <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16.5 }}>{n.title}</p>
                    {!n.is_read && (
                      <PuffyChip bg={C.peach} color="#7A2E14">
                        Unread
                      </PuffyChip>
                    )}
                  </div>
                  {n.body && (
                    <p style={{ fontSize: 14, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>{n.body}</p>
                  )}
                  <p style={{ fontFamily: mono, fontSize: 12, color: C.muted, marginTop: 7 }}>
                    {new Date(n.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
                {!n.is_read && (
                  <button
                    type="button"
                    className="clay-btn min-h-11 shrink-0"
                    disabled={busyIds.has(n.id)}
                    onClick={() => markRead(n.id)}
                    style={{
                      ...claySmall(C.lavenderPale),
                      minHeight: 44,
                      padding: "8px 18px",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 14,
                      color: C.ink,
                      border: "none",
                      cursor: busyIds.has(n.id) ? "wait" : "pointer",
                      opacity: busyIds.has(n.id) ? 0.65 : 1,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {busyIds.has(n.id) ? "Marking…" : "Mark read"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
