// clay style drives: puffy cards on a soft lavender canvas
"use client";

import { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#7A6FA3",
  violet: "#7C5CFC",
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
    <div style={{ color: C.ink }}>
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
                <p style={{ fontSize: 14, color: "#B3541E", fontWeight: 600 }}>
                  These won&apos;t wait. Apply today, polish tomorrow.
                </p>
              </div>
              <div className="grid gap-5 md:grid-cols-2" style={{ marginTop: 18 }}>
                {groups.closingSoon.map((d) => driveCard(d, true))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="clay-pop clay-pop-3">
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Open for you</h2>
              <div className="grid gap-5 md:grid-cols-2" style={{ marginTop: 18 }}>
                {groups.open.map((d) => driveCard(d))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Closed ({groups.closed.length})</span>
              </summary>
              <div className="grid gap-5 opacity-70 md:grid-cols-2" style={{ marginTop: 18 }}>
                {groups.closed.map((d) => driveCard(d))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
