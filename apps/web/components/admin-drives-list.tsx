"use client";

// shared drives list for dept + company (figma 05 Hi-fi — Admin,
// company drives desktop 94:3632 / mobile 94:3812)
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { CompanyTile } from "@/components/vibe";
import {
  Chip,
  PageTitle,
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

export interface AdminDriveRow {
  id: string;
  companyName: string;
  title: string;
  roleTitle: string;
  status: string;
  packageText?: string;
  deadlineText: string;
  deadlineSub?: string;
  daysLeft?: string;
  openings?: number | null;
  href: string;
}

// status pill colors from the figma frames
export function DriveStatusChip({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    PUBLISHED: ["#E4FAF0", "#14532D"],
    DRAFT: ["#FFF6DE", "#6B4E00"],
    CLOSED: ["#F1EDFF", muted],
    CANCELLED: ["#FFE9E1", "#9A3F0E"],
    APPLIED: ["#EAF5FF", "#1D4E79"],
    SHORTLISTED: ["#EAF5FF", "#1D4E79"],
    IN_ROUNDS: ["#EAE4FF", deepViolet],
    OFFERED: ["#E4FAF0", "#14532D"],
    ACCEPTED: ["#E4FAF0", "#14532D"],
    REJECTED: ["#FFE9E1", "#9A3F0E"],
    WITHDRAWN: ["#F1EDFF", muted],
    DECLINED: ["#FFE9E1", "#9A3F0E"],
    ISSUED: ["#FFF6DE", "#6B4E00"],
  };
  const [bg, color] = map[status] ?? ["#F1EDFF", muted];
  const label =
    status.charAt(0) + status.slice(1).toLowerCase().replaceAll("_", " ");
  return (
    <Chip tint={bg} color={color}>
      {label}
    </Chip>
  );
}

// what the admin should do next on this row (figma "next step" column)
function nextStep(d: AdminDriveRow) {
  if (d.status === "DRAFT") return "Publish when ready →";
  if (d.status === "PUBLISHED") return "Shortlist applicants →";
  if (d.status === "CLOSED") return "View results →";
  return "View drive →";
}

const FILTERS = ["ALL", "PUBLISHED", "DRAFT", "CLOSED", "CANCELLED"];

export function AdminDrivesList({
  title,
  subtitle,
  drives,
  newHref,
  newLabel,
}: {
  title: string;
  subtitle: string;
  drives: AdminDriveRow[];
  newHref: string;
  newLabel: string;
}) {
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  const visible = drives.filter(
    (d) =>
      (filter === "ALL" || d.status === filter) &&
      (d.companyName.toLowerCase().includes(query.toLowerCase()) ||
        d.roleTitle.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <div style={{ color: ink, paddingBottom: 24 }}>
      <PageTitle
        title={title}
        subtitle={subtitle}
        action={
          <span className="hidden lg:block">
            <Link href={newHref} style={primaryBtn}>
              {newLabel}
            </Link>
          </span>
        }
      />

      {/* filter pills + search */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex w-full min-w-0 gap-2 overflow-x-auto py-1 lg:w-auto" style={{ maskImage: "linear-gradient(to right, black calc(100% - 36px), transparent)", WebkitMaskImage: "linear-gradient(to right, black calc(100% - 36px), transparent)", paddingRight: 36 }}>
          {FILTERS.map((f) => {
            const count =
              f === "ALL" ? drives.length : drives.filter((d) => d.status === f).length;
            const label = f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase();
            const on = filter === f;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                aria-pressed={on}
                style={{
                  minHeight: 44,
                  padding: "0 18px",
                  borderRadius: 999,
                  border: "none",
                  background: on ? "#6A45E8" : "#FFFFFF",
                  boxShadow: claySmallShadow,
                  color: on ? "#FFFFFF" : ink,
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 14.5,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                }}
              >
                {label} · {count}
              </button>
            );
          })}
        </div>
        <div className="relative min-w-0 flex-1 lg:ml-auto lg:max-w-xs">
          <Search size={18} style={{ position: "absolute", left: 18, top: 17, color: muted }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company or role…"
            aria-label="Search company or role"
            style={{ ...inputStyle, borderRadius: 999, paddingLeft: 46 }}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <section style={{ ...cardStyle, textAlign: "center", padding: 40 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
            {drives.length === 0
              ? "No drives yet"
              : `No ${filter.toLowerCase()} drives`}
          </p>
          <p style={{ fontSize: 13.5, color: muted, marginTop: 8, lineHeight: 1.55 }}>
            {drives.length === 0
              ? "Create a drive to start a placement round."
              : "That can be good news — not a loading error. Clear the filter or create a drive."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {drives.length > 0 && (
              <button style={softBtn} onClick={() => { setFilter("ALL"); setQuery(""); }}>
                Clear filter
              </button>
            )}
            <Link href={newHref} style={primaryBtn}>
              {newLabel}
            </Link>
          </div>
        </section>
      ) : (
        <section style={cardStyle}>
          {/* desktop table */}
          <div className="hidden lg:block">
            <div
              className="grid items-center gap-4 px-4 pb-3"
              style={{
                gridTemplateColumns: "1.5fr 1.4fr 0.8fr 1.2fr 0.8fr 1.1fr",
                fontSize: 12,
                fontWeight: 600,
                color: muted,
              }}
            >
              <span>Company</span>
              <span>Role</span>
              <span>Package</span>
              <span>Deadline (IST)</span>
              <span>Openings</span>
              <span>Status / next step</span>
            </div>
            <div className="space-y-2">
              {visible.map((d, i) => (
                <Link
                  key={d.id}
                  href={d.href}
                  className="grid items-center gap-4 px-4"
                  style={{
                    gridTemplateColumns: "1.5fr 1.4fr 0.8fr 1.2fr 0.8fr 1.1fr",
                    minHeight: 78,
                    borderRadius: 22,
                    background: i % 2 === 0 ? lavender : "transparent",
                    color: ink,
                    textDecoration: "none",
                  }}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <CompanyTile name={d.companyName} size={48} />
                    <span className="min-w-0">
                      <span className="block truncate" style={{ fontSize: 15, fontWeight: 700 }}>
                        {d.companyName}
                      </span>
                      <span className="block truncate" style={{ fontSize: 12, color: muted }}>
                        {d.title}
                      </span>
                    </span>
                  </span>
                  <span style={{ fontSize: 13.5 }}>{d.roleTitle}</span>
                  <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: d.packageText?.startsWith("₹") ? 18 : 13.5, color: deepViolet }}>
                    {d.packageText ?? "—"}
                  </span>
                  <span>
                    <span className="block" style={{ fontSize: 13.5, fontWeight: 600 }}>
                      {d.deadlineText}
                    </span>
                    {d.deadlineSub && (
                      <span className="block" style={{ fontSize: 11.5, color: muted }}>
                        {d.deadlineSub}
                      </span>
                    )}
                  </span>
                  <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>
                    {d.openings ?? "—"}
                  </span>
                  <span>
                    <DriveStatusChip status={d.status} />
                    <span className="mt-1 block" style={{ fontSize: 12, fontWeight: 600, color: "#6A45E8" }}>
                      {nextStep(d)}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* mobile cards */}
          <div className="space-y-3 lg:hidden">
            {visible.map((d) => (
              <Link
                key={d.id}
                href={d.href}
                style={{
                  display: "block",
                  borderRadius: 26,
                  background: "#FBFAFF",
                  boxShadow: claySmallShadow,
                  padding: 18,
                  color: ink,
                  textDecoration: "none",
                }}
              >
                <span className="flex items-start gap-3">
                  <CompanyTile name={d.companyName} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate" style={{ fontSize: 16, fontWeight: 700 }}>
                      {d.companyName}
                    </span>
                    <span className="block truncate" style={{ fontSize: 12.5, color: muted }}>
                      {d.roleTitle}
                    </span>
                  </span>
                  {d.packageText?.startsWith("₹") && (
                    <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, color: deepViolet, whiteSpace: "nowrap" }}>
                      {d.packageText}
                    </span>
                  )}
                </span>
                <span className="mt-3 flex flex-wrap items-center gap-2">
                  <DriveStatusChip status={d.status} />
                  {d.daysLeft && (
                    <Chip tint="#FFF6DE" color="#6B4E00">{d.daysLeft}</Chip>
                  )}
                </span>
                <span className="mt-3 block" style={{ fontSize: 13, fontWeight: 600 }}>
                  {d.deadlineText}
                  {d.deadlineSub ? ` · ${d.deadlineSub}` : ""}
                </span>
                <span className="mt-1 block" style={{ fontSize: 12.5, fontWeight: 600, color: "#6A45E8" }}>
                  {nextStep(d)}
                </span>
              </Link>
            ))}
          </div>

          <p style={{ fontSize: 12.5, color: muted, marginTop: 18, lineHeight: 1.55 }}>
            Drafts are invisible to students until published. Cancelled drives stay
            visible for audit — they are never deleted silently.
          </p>
        </section>
      )}

      {/* mobile bottom primary */}
      <Link
        href={newHref}
        style={{ ...primaryBtn, width: "100%", minHeight: 56, marginTop: 20 }}
        className="lg:hidden"
      >
        {newLabel}
      </Link>
    </div>
  );
}

// "Sat 26 Dec" + "11:59 PM · 5 days left" from a deadline
export function deadlineParts(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
  const time = date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
  const days = Math.ceil((date.getTime() - Date.now()) / 86400000);
  const left =
    days > 1 ? `${days} days left` : days === 1 ? "1 day left" : days === 0 ? "Closes today" : "Deadline passed";
  return { day, time, left };
}
