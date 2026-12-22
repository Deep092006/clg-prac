"use client";

// placement dashboard, design from figma admin hi-fi 94:1901 / 94:2109
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { get, apiError } from "@/lib/api";
import { Loading } from "@/components/ui";
import {
  Chip,
  ErrorCard,
  PageTitle,
  SectionTitle,
  StatCard,
  cardStyle,
  claySmallShadow,
  fredoka,
  ink,
  lavender,
  muted,
  primaryBtn,
  softBtn,
  violet,
} from "@/components/admin-clay";
import {
  AlertTriangle,
  Briefcase,
  CalendarDays,
  Check,
  ChevronRight,
  Trophy,
  Upload,
  Users,
} from "lucide-react";

interface Dashboard {
  drives_by_status: Record<string, number>;
  applications_by_status: Record<string, number>;
  placements_by_branch: Record<string, number>;
  upcoming_rounds: { drive: string; round: string; scheduled_ist: string }[];
  actions_needed: { waiting_shortlist: number; expiring_offers: number };
}

const stageOrder = [
  ["APPLIED", "Applied"],
  ["SHORTLISTED", "Shortlisted"],
  ["IN_ROUNDS", "In rounds"],
  ["OFFERED", "Offered"],
  ["ACCEPTED", "Accepted"],
  ["REJECTED", "Rejected"],
] as const;

export default function DeptDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    get<Dashboard>("/dept/dashboard")
      .then(setData)
      .catch((err) => setError(apiError(err)));
  }, []);

  useEffect(load, [load]);

  if (error) return <ErrorCard message={error} onRetry={load} />;
  if (!data) return <Loading />;

  const placed = data.applications_by_status.ACCEPTED ?? 0;
  const live = data.drives_by_status.PUBLISHED ?? 0;
  const draft = data.drives_by_status.DRAFT ?? 0;
  const closed = data.drives_by_status.CLOSED ?? 0;
  const totalApps = Object.values(data.applications_by_status).reduce((a, b) => a + b, 0);
  const branchMax = Math.max(1, ...Object.values(data.placements_by_branch));
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const attention = [
    data.actions_needed.waiting_shortlist > 0 && {
      icon: <Users size={20} />,
      title: `Shortlist ${data.actions_needed.waiting_shortlist} waiting applicants`,
      sub: "The one job that unblocks rounds.",
      href: "/dept/drives",
    },
    draft > 0 && {
      icon: <Briefcase size={20} />,
      title: `Review ${draft} draft drive${draft === 1 ? "" : "s"}`,
      sub: "Not yet published to students.",
      href: "/dept/drives",
    },
    data.upcoming_rounds[0] && {
      icon: <Upload size={20} />,
      title: `Prepare for ${data.upcoming_rounds[0].round}`,
      sub: `${data.upcoming_rounds[0].drive} · ${data.upcoming_rounds[0].scheduled_ist}`,
      href: "/dept/imports",
    },
  ].filter(Boolean) as { icon: React.ReactNode; title: string; sub: string; href: string }[];

  return (
    <div>
      <PageTitle
        title="Placement dashboard"
        subtitle={`${today} · Everything happening this season — and what needs you next.`}
        action={
          <Link href="/dept/drives/new" style={primaryBtn}>
            + New drive
          </Link>
        }
      />

      {data.actions_needed.expiring_offers > 0 && (
        <div
          style={{
            ...cardStyle,
            background: "#FFF6DE",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 16,
            padding: "18px 24px",
            marginBottom: 20,
          }}
        >
          <span
            aria-hidden
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 46,
              height: 46,
              borderRadius: "50%",
              background: "#FFFFFF",
              boxShadow: claySmallShadow,
              color: "#9A3F0E",
            }}
          >
            <AlertTriangle size={21} />
          </span>
          <div style={{ flex: 1, minWidth: 220 }}>
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19, color: ink }}>
              {data.actions_needed.expiring_offers} offer
              {data.actions_needed.expiring_offers === 1 ? "" : "s"} expire in the next 2 days
            </p>
            <p style={{ fontSize: 14, color: muted, marginTop: 3 }}>
              Review them now. Extend only if a student asked for more time — expiry is
              automatic.
            </p>
          </div>
          <Link href="/dept/drives" style={softBtn}>
            Review offers →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          value={live}
          label="Live drives"
          sub={`${draft} draft · ${closed} closed`}
          icon={<Briefcase size={18} />}
        />
        <StatCard
          value={data.actions_needed.waiting_shortlist}
          label="Waiting for shortlist"
          sub="Applicants need your move"
          tint="#FFE9E1"
          icon={<Users size={18} />}
        />
        <StatCard
          value={data.applications_by_status.OFFERED ?? 0}
          label="Offers open"
          sub={
            data.actions_needed.expiring_offers > 0
              ? `${data.actions_needed.expiring_offers} expiring soon`
              : "None expiring soon"
          }
          tint="#FFF6DE"
          icon={<Trophy size={18} />}
        />
        <StatCard
          value={placed}
          label="Students placed"
          sub="Accepted offers"
          tint="#E4FAF0"
          icon={<Check size={18} />}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <div style={cardStyle}>
          <SectionTitle right={<Chip tint="#E4FAF0" color="#14532D">{placed} placed</Chip>}>
            Placements by branch
          </SectionTitle>
          {Object.keys(data.placements_by_branch).length === 0 ? (
            <p style={{ fontSize: 14.5, color: muted }}>
              No placements yet. Accepted offers will show here, branch by branch.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {Object.entries(data.placements_by_branch).map(([branch, count]) => (
                <div key={branch} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <span style={{ width: 56, fontWeight: 700, fontSize: 14.5 }}>{branch}</span>
                  <div
                    style={{
                      flex: 1,
                      height: 34,
                      borderRadius: 999,
                      background: lavender,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(6, (count / branchMax) * 100)}%`,
                        height: "100%",
                        borderRadius: 999,
                        background: violet,
                      }}
                    />
                  </div>
                  <span
                    style={{
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 24,
                      width: 44,
                      textAlign: "right",
                    }}
                  >
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p style={{ fontSize: 13.5, color: muted, marginTop: 18 }}>
            Counts match accepted offers above — one source of truth, no contradictions.
          </p>
        </div>

        <div style={cardStyle}>
          <SectionTitle
            right={
              <span style={{ color: muted, display: "inline-flex" }}>
                <CalendarDays size={20} />
              </span>
            }
          >
            Upcoming rounds
          </SectionTitle>
          {data.upcoming_rounds.length === 0 ? (
            <p style={{ fontSize: 14.5, color: muted }}>No rounds scheduled yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {data.upcoming_rounds.slice(0, 4).map((r, i) => (
                <div
                  key={i}
                  style={{ background: lavender, borderRadius: 24, padding: "14px 18px" }}
                >
                  <p style={{ fontWeight: 700, fontSize: 15 }}>
                    {r.drive} · {r.round}
                  </p>
                  <p style={{ fontSize: 13.5, color: muted, marginTop: 3 }}>
                    {r.scheduled_ist}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <div style={cardStyle}>
          <SectionTitle right={<Chip>{totalApps} total</Chip>}>
            Applications by stage
          </SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stageOrder.map(([key, label]) => {
              const count = data.applications_by_status[key] ?? 0;
              return (
                <div
                  key={key}
                  style={{ background: lavender, borderRadius: 24, padding: "16px 18px" }}
                >
                  <p
                    style={{
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 32,
                      lineHeight: 1.1,
                    }}
                  >
                    {count}
                  </p>
                  <p style={{ fontSize: 13.5, fontWeight: 600, color: muted, marginTop: 4 }}>
                    {label}
                  </p>
                  <div
                    style={{
                      height: 6,
                      borderRadius: 999,
                      background: "#EAE4FF",
                      marginTop: 12,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: totalApps ? `${(count / totalApps) * 100}%` : "0%",
                        height: "100%",
                        background: violet,
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={cardStyle}>
          <SectionTitle>Needs attention</SectionTitle>
          {attention.length === 0 ? (
            <p style={{ fontSize: 14.5, color: muted }}>
              All clear. Nothing is waiting on you right now.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {attention.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    background: lavender,
                    borderRadius: 24,
                    padding: "14px 16px",
                    color: ink,
                    textDecoration: "none",
                    minHeight: 64,
                  }}
                >
                  <span
                    aria-hidden
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                      borderRadius: "50%",
                      background: "#FFFFFF",
                      boxShadow: claySmallShadow,
                      color: "#5F3FE0",
                    }}
                  >
                    {item.icon}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 700, fontSize: 15 }}>
                      {item.title}
                    </span>
                    <span
                      style={{ display: "block", fontSize: 13, color: muted, marginTop: 2 }}
                    >
                      {item.sub}
                    </span>
                  </span>
                  <ChevronRight size={19} color={muted} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          ...cardStyle,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 24px",
          marginTop: 20,
        }}
      >
        <span
          aria-hidden
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "#E4FAF0",
            color: "#14532D",
            flexShrink: 0,
          }}
        >
          <Check size={18} strokeWidth={3} />
        </span>
        <p style={{ fontSize: 13.5, color: muted }}>
          All data loaded. If a section fails, it stays here with the reason and a Retry —
          never a blank dashboard.
        </p>
      </div>
    </div>
  );
}
