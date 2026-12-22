// clay style drives: puffy cards on a soft lavender canvas
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { get } from "@/lib/api";
import { ApplicationSummary, DriveSummary, packageText } from "@/lib/types";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  peachTint: "#FFE9E1",
  mint: "#9BE8C8",
  butter: "#FFE29A",
  skyTint: "#EAF5FF",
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

// smaller clay recipe for chips and filter pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// "3 days left" -> rough hours
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

function isClosed(drive: DriveSummary) {
  return drive.status === "CLOSED" || drive.time_left === "Deadline passed";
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

// ---- mobile (below lg), values from Figma frame 70:5306 ----

// days-left chip colours follow the urgency rule
function daysChip(d: DriveSummary) {
  const hours = hoursLeft(d.time_left);
  const urgent = hours !== null && hours < 48;
  const soon = hours !== null && hours <= 24 * 7;
  return (
    <span
      style={{
        ...claySmall(urgent ? C.peach : soon ? C.butter : C.skyTint),
        display: "inline-flex",
        alignItems: "center",
        minHeight: 40,
        padding: "8px 16px",
        fontFamily: mono,
        fontSize: 12.5,
        fontWeight: 700,
        color: urgent ? "#7A2E14" : soon ? "#6B4E00" : "#1D4E79",
        whiteSpace: "nowrap",
      }}
    >
      {d.time_left}
    </span>
  );
}

// one drive card, whole card tappable; check-profile stays its own tap
function MobileDriveCard({ d, closingSoon = false }: { d: DriveSummary; closingSoon?: boolean }) {
  const failed = d.reasons.find((r) => !r.passed);
  const skillsLine = [
    "Skills & location",
    d.match.total > 0 ? `${d.match.matched} of ${d.match.total} skills` : null,
    d.location
      ? `${d.work_mode.charAt(0) + d.work_mode.slice(1).toLowerCase()}, ${d.location}`
      : d.work_mode.charAt(0) + d.work_mode.slice(1).toLowerCase(),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="relative"
      style={{ ...clay(closingSoon ? C.peachTint : C.white, 32), padding: 16 }}
    >
      <Link
        href={`/student/drives/${d.id}`}
        aria-label={`${d.role_title} at ${d.company.name}`}
        className="absolute inset-0"
        style={{ borderRadius: 32 }}
      />
      {closingSoon && (
        <p
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: "0.08em",
            color: "#9A3F0E",
            marginBottom: 10,
          }}
        >
          CLOSING SOON
        </p>
      )}

      <div className="flex items-start" style={{ gap: 12 }}>
        <CompanyTile name={d.company.name} size={52} />
        <div className="min-w-0 flex-1">
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, lineHeight: 1.3 }}>
            {d.role_title}
          </p>
          <p style={{ fontSize: 14, color: C.muted, marginTop: 2 }}>{d.company.name}</p>
        </div>
        <span aria-hidden style={{ fontSize: 20, color: "#9A3F0E", lineHeight: 1, paddingTop: 2 }}>
          ›
        </span>
      </div>

      <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 14 }}>
        {d.package_min_lpa !== null && (
          <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, color: C.violetDeep }}>
            {packageText(d.package_min_lpa, d.package_max_lpa)}
          </span>
        )}
        <span
          style={{
            ...claySmall(d.eligible ? C.mint : C.lavenderPale),
            display: "inline-flex",
            alignItems: "center",
            minHeight: 40,
            padding: "8px 18px",
            fontSize: 13,
            fontWeight: 700,
            color: d.eligible ? "#14532D" : C.muted,
            whiteSpace: "nowrap",
          }}
        >
          {d.eligible ? "✓ Eligible" : "Not eligible"}
        </span>
        {daysChip(d)}
      </div>

      <div
        className="flex items-center"
        style={{
          ...claySmall(C.lavenderPale),
          borderRadius: 24,
          minHeight: 48,
          padding: "8px 16px",
          gap: 8,
          marginTop: 14,
        }}
      >
        <span className="min-w-0 flex-1" style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.35 }}>
          {skillsLine}
        </span>
        <span aria-hidden style={{ color: C.muted, fontSize: 15 }}>
          ⌄
        </span>
      </div>

      {!d.eligible && failed && (
        <div className="relative flex flex-wrap items-center" style={{ gap: 10, marginTop: 14, zIndex: 1 }}>
          <p className="min-w-0 flex-1" style={{ fontSize: 14, fontWeight: 600, color: "#9A3F0E", lineHeight: 1.4 }}>
            {failed.message}
          </p>
          <Link
            href="/student/profile"
            className="clay-btn"
            style={{
              ...claySmall(C.white),
              display: "inline-flex",
              alignItems: "center",
              minHeight: 48,
              padding: "10px 20px",
              fontSize: 14,
              fontWeight: 700,
              color: C.violetDeep,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Check profile →
          </Link>
        </div>
      )}
    </div>
  );
}

// demoted summary row, like already applied / closed in the design
function MobileSummaryRow({
  title,
  sub,
  chevron,
  onClick,
  href,
}: {
  title: string;
  sub: string;
  chevron: string;
  onClick?: () => void;
  href?: string;
}) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 15.5 }}>
          {title}
        </span>
        <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>{sub}</span>
      </span>
      <span aria-hidden style={{ fontSize: 18, color: C.muted }}>
        {chevron}
      </span>
    </>
  );
  const style: CSSProperties = {
    ...clay(C.white, 28),
    display: "flex",
    alignItems: "center",
    gap: 12,
    width: "100%",
    minHeight: 64,
    padding: "12px 16px",
    textAlign: "left",
    color: C.ink,
    textDecoration: "none",
    border: "none",
    cursor: "pointer",
  };
  if (href) {
    return (
      <Link href={href} style={style}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} style={style}>
      {inner}
    </button>
  );
}

function DrivesClayMobile(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;
  const [applied, setApplied] = useState<ApplicationSummary[]>([]);
  const [showClosed, setShowClosed] = useState(false);
  const [mode, setMode] = useState<string>("all");
  const [sheetOpen, setSheetOpen] = useState(false);

  // already-applied row reads real applications, withdrawn does not count
  useEffect(() => {
    get<ApplicationSummary[]>("/student/applications")
      .then((apps) => setApplied(apps.filter((a) => a.status !== "WITHDRAWN")))
      .catch(() => {});
  }, []);

  const all = [...groups.closingSoon, ...groups.open];
  const modes = [...new Set(all.map((d) => d.work_mode))];
  const byMode = mode === "all" ? all : all.filter((d) => d.work_mode === mode);
  // mobile list is one column, soonest deadline first
  const sorted = [...byMode].sort(
    (a, b) => (hoursLeft(a.time_left) ?? 1e9) - (hoursLeft(b.time_left) ?? 1e9),
  );
  const closingIds = new Set(groups.closingSoon.map((d) => d.id));
  const firstEligible = sorted.find((d) => d.eligible);

  return (
    <div className="lg:hidden" style={{ color: C.ink }}>
      <div className="clay-pop">
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: 1.25 }}>
          Company drives
        </h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.45 }}>
          {eligibleCount > 0
            ? `${eligibleCount} match your profile.${firstEligible ? ` Start with ${firstEligible.company.name}.` : ""}`
            : "Companies hiring from your college."}
        </p>
      </div>

      {/* search + button, 52px pills like the design */}
      <form
        className="clay-pop clay-pop-1 flex"
        style={{ gap: 8, marginTop: 16 }}
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement)?.blur();
        }}
      >
        <label
          className="flex min-w-0 flex-1 items-center"
          style={{ ...clay(C.white, 999), minHeight: 52, padding: "0 18px", gap: 10 }}
        >
          <span aria-hidden style={{ color: C.muted, fontSize: 16 }}>
            ⌕
          </span>
          <input
            type="search"
            aria-label="Search drives"
            placeholder="Search company or role"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1"
            style={{
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 15,
              color: C.ink,
              height: 52,
            }}
          />
        </label>
        <button
          type="submit"
          className="clay-btn"
          style={{
            ...clay(C.violet, 999, true),
            minHeight: 52,
            padding: "0 26px",
            border: "none",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 16,
            color: "#FFFFFF",
            cursor: "pointer",
          }}
        >
          Search
        </button>
      </form>

      {/* filter pills, 48px targets, scroll sideways if a screen is narrow */}
      <div
        className="clay-pop clay-pop-1 flex"
        style={{ gap: 8, marginTop: 12, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}
      >
        {(
          [
            ["all", "All", 56],
            ["eligible", "Eligible for me", 136],
            ["closing", "Open", 68],
          ] as const
        ).map(([key, label, width]) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              className="clay-btn"
              onClick={() => setFilter(key)}
              style={{
                ...(active ? clay(C.violet, 999, true) : claySmall(C.white)),
                minHeight: 48,
                width,
                flexShrink: 0,
                padding: "10px 4px",
                border: "none",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 14,
                color: active ? "#FFFFFF" : C.ink,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {label}
            </button>
          );
        })}
        <button
          type="button"
          className="clay-btn"
          onClick={() => setSheetOpen(true)}
          style={{
            ...claySmall(mode === "all" ? C.white : C.lavender),
            minHeight: 48,
            minWidth: 96,
            flexShrink: 0,
            padding: "10px 12px",
            border: "none",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 14,
            color: C.ink,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          ⚙ Filter{mode !== "all" ? `: ${mode}` : ""}
        </button>
      </div>

      <p style={{ fontSize: 13.5, color: C.muted, marginTop: 12 }}>
        Sorted by deadline · {sorted.length} open drive{sorted.length === 1 ? "" : "s"}
      </p>

      {visibleCount === 0 || sorted.length === 0 ? (
        <div style={{ ...clay(C.white, 32), padding: "32px 24px", textAlign: "center", marginTop: 16 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>No drives here yet</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
            Try a different filter. New drives appear the moment your placement cell publishes them.
          </p>
          <Link
            href="/student/profile"
            className="clay-btn"
            style={{
              ...clay(C.violet, 999, true),
              display: "inline-flex",
              alignItems: "center",
              minHeight: 48,
              padding: "12px 26px",
              marginTop: 18,
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 16,
              color: "#FFFFFF",
              textDecoration: "none",
            }}
          >
            Complete your profile
          </Link>
        </div>
      ) : (
        <div className="clay-pop clay-pop-2" style={{ display: "grid", gap: 16, marginTop: 14 }}>
          {sorted.map((d) => (
            <MobileDriveCard key={d.id} d={d} closingSoon={closingIds.has(d.id)} />
          ))}
        </div>
      )}

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {applied.length > 0 && (
          <MobileSummaryRow
            title={`Already applied (${applied.length})`}
            sub={`See applications — ${applied.map((a) => a.drive.company).slice(0, 3).join(", ")}`}
            chevron="›"
            href="/student/applications"
          />
        )}
        {groups.closed.length > 0 && (
          <>
            <MobileSummaryRow
              title={`Closed (${groups.closed.length})`}
              sub="Show closed drives"
              chevron={showClosed ? "⌃" : "⌄"}
              onClick={() => setShowClosed(!showClosed)}
            />
            {showClosed && (
              <div className="opacity-70" style={{ display: "grid", gap: 16 }}>
                {groups.closed.map((d) => (
                  <MobileDriveCard key={d.id} d={d} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* filter sheet: work mode only, everything else stays one tap away */}
      {sheetOpen && (
        <div className="fixed inset-0" style={{ zIndex: 60 }}>
          <div
            aria-hidden
            onClick={() => setSheetOpen(false)}
            style={{ position: "absolute", inset: 0, background: "rgba(43,33,69,0.35)" }}
          />
          <div
            role="dialog"
            aria-label="Filter drives"
            style={{
              ...clay(C.white, 32),
              position: "absolute",
              left: 12,
              right: 12,
              bottom: 12,
              padding: "22px 20px",
            }}
          >
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>Work mode</p>
            <div className="flex flex-wrap" style={{ gap: 8, marginTop: 14 }}>
              {["all", ...modes].map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    className="clay-btn"
                    onClick={() => {
                      setMode(m);
                      setSheetOpen(false);
                    }}
                    style={{
                      ...(active ? clay(C.violet, 999, true) : claySmall(C.lavenderPale)),
                      minHeight: 48,
                      padding: "10px 22px",
                      border: "none",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 14.5,
                      color: active ? "#FFFFFF" : C.ink,
                      cursor: "pointer",
                    }}
                  >
                    {m === "all" ? "All modes" : m}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              style={{
                width: "100%",
                minHeight: 48,
                marginTop: 18,
                border: "none",
                background: "transparent",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 15,
                color: C.muted,
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DrivesClay(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveCard(d: DriveSummary, closingSoon = false) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="clay-row block" style={{ textDecoration: "none", color: C.ink }}>
        <div
          style={{
            ...clay(closingSoon ? C.peachTint : C.white, 32),
            padding: "24px 26px",
            ...(closingSoon
              ? { boxShadow: "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 28px rgba(255,150,110,0.35)" }
              : {}),
          }}
        >
          <div className="flex items-start gap-4">
            <CompanyTile name={d.company.name} size={52} />
            <div className="min-w-0 flex-1">
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19, lineHeight: 1.25 }}>{d.role_title}</p>
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                {d.company.name} · {d.title}
              </p>
            </div>
            {d.eligible ? (
              <PuffyChip bg={C.mint} color="#14532D">
                ✓ Eligible
              </PuffyChip>
            ) : (
              <PuffyChip bg={C.lavenderPale} color={C.muted}>
                Not eligible
              </PuffyChip>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2" style={{ marginTop: 16 }}>
            {d.package_min_lpa !== null && (
              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19, color: C.violetDeep }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span style={{ fontSize: 13.5, color: C.muted }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <SkillDots matched={d.match.matched} total={d.match.total} />
          </div>

          <div
            className="flex items-center justify-between gap-2"
            style={{ marginTop: 16, paddingTop: 14, borderTop: `2px solid ${C.lavender}` }}
          >
            <span style={{ fontSize: 13, color: C.muted }}>
              {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </span>
            {!closed && (
              <span
                style={{
                  ...claySmall(urgent ? C.peach : hours !== null && hours <= 24 * 7 ? C.butter : C.skyTint),
                  fontFamily: mono,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: urgent ? "#7A2E14" : hours !== null && hours <= 24 * 7 ? "#6B4E00" : "#1D4E79",
                  padding: "8px 14px",
                  whiteSpace: "nowrap",
                }}
              >
                {urgent ? `${d.time_left} — don't wait` : d.time_left}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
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
        .clay-row { transition: transform .2s ${SPRING}; }
        .clay-row:hover { transform: translateY(-3px); }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn, .clay-row { transition: none !important; }
        }
      `}</style>

      <DrivesClayMobile {...p} />

      {/* desktop layout stays exactly as before */}
      <div className="hidden lg:block" style={{ color: C.ink }}>
      <div className="clay-pop">
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>Company drives</h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6, maxWidth: 560, lineHeight: 1.55 }}>
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </div>

      {/* controls in a puffy tray */}
      <div
        className="clay-pop clay-pop-1 flex flex-wrap items-center gap-4"
        style={{ ...clay(C.white, 32), padding: "18px 22px", marginTop: 20, marginBottom: 28 }}
      >
        <div className="w-full max-w-xs">
          <TextInput
            label="Search drives"
            isLabelHidden
            type="search"
            placeholder="Search company or role…"
            value={search}
            onChange={(value) => setSearch(value)}
          />
        </div>
        <div className="flex gap-2">
          {(
            [
              ["all", "All"],
              ["eligible", "Eligible for me"],
              ["closing", "Open"],
            ] as const
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                className="clay-btn"
                onClick={() => setFilter(key)}
                style={{
                  ...(active ? clay(C.violet, 999, true) : claySmall(C.lavenderPale)),
                  minHeight: 44,
                  padding: "10px 20px",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 14.5,
                  color: active ? "#FFFFFF" : C.ink,
                  border: "none",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="clay-pop clay-pop-2" style={{ ...clay(C.white, 36), padding: "40px 36px", textAlign: "center" }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>No drives here yet</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
            Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
          </p>
          <div style={{ marginTop: 20 }}>
            <Link
              href="/student/profile"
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
              Complete your profile
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.closingSoon.length > 0 && (
            <section className="clay-pop clay-pop-2" style={{ ...clay(C.peachTint, 36), padding: "26px 28px" }}>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Closing soon</h2>
                <p style={{ fontSize: 14, color: "#9A3F0E", fontWeight: 600 }}>
                  These won&apos;t wait. Apply today, polish tomorrow.
                </p>
              </div>
              <div className="grid gap-5 lg:grid-cols-2" style={{ marginTop: 18 }}>
                {groups.closingSoon.map((d) => driveCard(d, true))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="clay-pop clay-pop-3">
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Open for you</h2>
              <div className="grid gap-5 lg:grid-cols-2" style={{ marginTop: 18 }}>
                {groups.open.map((d) => driveCard(d))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Closed ({groups.closed.length})</span>
              </summary>
              <div className="grid gap-5 opacity-70 lg:grid-cols-2" style={{ marginTop: 18 }}>
                {groups.closed.map((d) => driveCard(d))}
              </div>
            </details>
          )}
        </div>
      )}
      </div>
    </>
  );
}
