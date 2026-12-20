// banker style drives: night header band, then a calm financial-statement list
"use client";

import Link from "next/link";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DriveSummary, packageText } from "@/lib/types";
import { DrivesViewProps } from "./types";

// mercury palette: night ink-violet, pale day world, one indigo action
const NIGHT = "#171721";
const NIGHT_TEXT = "#EDEDF3";
const NIGHT_SECONDARY = "#A3A1B8";
const INK = "#1C1B2E";
const SECONDARY = "#6A6880";
const HAIRLINE = "#E3E2EC";
const INDIGO = "#5266EB";
const INDIGO_TEXT = "#4256D8";
const WASH = "rgba(82,102,235,0.09)";
const SOFT_RED = "#C4453C";
const MONO = "var(--font-mono)";

// small quiet tile: lavender wash, ink initials, nothing loud
function QuietTile({ name, size = 44 }: { name: string; size?: number }) {
  const parts = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  const letters =
    parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: WASH,
        color: INK,
        fontWeight: 500,
        fontSize: size * 0.34,
        letterSpacing: "0.02em",
      }}
    >
      {letters}
    </span>
  );
}

// skill match as quiet indigo dots
function QuietDots({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{ width: 6, height: 6, background: i < matched ? INDIGO : "#D9D7E8" }}
        />
      ))}
      <span className="ml-1" style={{ fontSize: 12, color: SECONDARY, fontWeight: 420 }}>
        {matched} of {total} skills
      </span>
    </span>
  );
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

export function DrivesBanker(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  // one statement row: description left, figures right, hairline below
  function driveRow(d: DriveSummary, first: boolean) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);
    const status = closed
      ? { text: "Closed", color: SECONDARY }
      : d.eligible
        ? { text: "Eligible", color: INDIGO_TEXT }
        : { text: "Not yet — see why", color: SECONDARY };

    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="bk-row bk-focus block"
        style={{ borderTop: first ? undefined : `1px solid ${HAIRLINE}` }}
      >
        <div className="flex items-start gap-4" style={{ padding: "20px 24px" }}>
          <QuietTile name={d.company.name} />
          <div className="min-w-0 flex-1">
            <p style={{ fontSize: 15, fontWeight: 480, color: INK }}>{d.role_title}</p>
            <p className="mt-1" style={{ fontSize: 13, fontWeight: 420, color: SECONDARY }}>
              {d.company.name} · {d.title}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <QuietDots matched={d.match.matched} total={d.match.total} />
              <span style={{ fontSize: 12, fontWeight: 420, color: SECONDARY }}>
                {d.work_mode}
                {d.location ? ` · ${d.location}` : ""}
              </span>
            </div>
          </div>
          <div className="shrink-0 text-right">
            {d.package_min_lpa !== null && (
              <p style={{ fontSize: 15, fontWeight: 480, color: INK, fontVariantNumeric: "tabular-nums" }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </p>
            )}
            <p className="mt-1" style={{ fontSize: 12, fontWeight: 500, color: status.color }}>
              {status.text}
            </p>
            <p className="mt-1" style={{ fontSize: 12, fontWeight: 420, color: SECONDARY }}>
              {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </p>
            {!closed && (
              <p
                className="mt-1"
                style={{
                  fontFamily: MONO,
                  fontSize: 12,
                  fontWeight: 420,
                  color: urgent ? SOFT_RED : SECONDARY,
                }}
              >
                {urgent ? `${d.time_left} — don't wait` : d.time_left}
              </p>
            )}
          </div>
        </div>
      </Link>
    );
  }

  // a statement section: quiet header, rows in one white panel
  function section(title: string, note: string | null, drives: DriveSummary[], delay: string) {
    if (drives.length === 0) return null;
    return (
      <section className={`bk-fade ${delay}`}>
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 style={{ fontSize: 17, fontWeight: 480, color: INK }}>{title}</h2>
          {note && (
            <p style={{ fontSize: 13, fontWeight: 420, color: SECONDARY }}>{note}</p>
          )}
        </div>
        <div
          className="mt-3"
          style={{ background: "#FFFFFF", border: `1px solid ${HAIRLINE}`, borderRadius: 16, overflow: "hidden" }}
        >
          {drives.map((d, i) => driveRow(d, i === 0))}
        </div>
      </section>
    );
  }

  return (
    <div>
      <style>{`
        .bk-fade { animation: bkFade 0.6s ease both; }
        .bk-d1 { animation-delay: 0.08s; }
        .bk-d2 { animation-delay: 0.16s; }
        .bk-d3 { animation-delay: 0.24s; }
        @keyframes bkFade { from { opacity: 0; } to { opacity: 1; } }
        .bk-row { transition: background 0.25s ease; }
        .bk-row:hover { background: #FAFAFD; }
        .bk-pill { transition: background 0.25s ease; }
        .bk-pill:hover { background: ${INDIGO_TEXT}; }
        .bk-wash { transition: background 0.25s ease; }
        .bk-wash:hover { background: rgba(82,102,235,0.16); }
        .bk-focus:focus-visible { outline: 2px solid ${INDIGO}; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) {
          .bk-fade { animation: none; }
          .bk-row, .bk-pill, .bk-wash { transition: none; }
        }
      `}</style>

      {/* night header band: the count that answers "am I okay?" */}
      <section
        className="bk-fade"
        style={{ background: NIGHT, borderRadius: 20, padding: "32px" }}
      >
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="min-w-[260px] flex-1">
            <p
              style={{
                fontSize: 11,
                fontWeight: 500,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: NIGHT_SECONDARY,
              }}
            >
              Placements
            </p>
            <h1
              className="mt-3"
              style={{ fontSize: 34, lineHeight: 1.15, fontWeight: 480, letterSpacing: "-0.01em", color: NIGHT_TEXT }}
            >
              Company drives
            </h1>
            <p
              className="mt-3"
              style={{ fontSize: 14, lineHeight: 1.65, fontWeight: 420, color: NIGHT_SECONDARY, maxWidth: 520 }}
            >
              {eligibleCount > 0
                ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
                : "Companies hiring from your college. Complete your profile to unlock matches."}
            </p>
          </div>
          {eligibleCount > 0 && (
            <div className="text-right">
              <p
                style={{
                  fontSize: 56,
                  lineHeight: 1,
                  fontWeight: 480,
                  color: NIGHT_TEXT,
                  fontVariantNumeric: "tabular-nums",
                  textShadow: "0 0 22px rgba(124,140,255,0.35)",
                }}
              >
                {eligibleCount}
              </p>
              <p
                className="mt-2"
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: NIGHT_SECONDARY,
                }}
              >
                Match your profile
              </p>
            </div>
          )}
        </div>
      </section>

      {/* controls: search + quiet filter pills */}
      <div className="bk-fade bk-d1 mb-6 mt-6 flex flex-wrap items-center gap-3">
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
                onClick={() => setFilter(key)}
                className={`${active ? "bk-pill" : "bk-wash"} bk-focus`}
                style={{
                  background: active ? INDIGO : WASH,
                  color: active ? "#FFFFFF" : INK,
                  border: "none",
                  borderRadius: 999,
                  padding: "8px 16px",
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCount === 0 ? (
        <section
          className="bk-fade bk-d2"
          style={{ background: "#FFFFFF", border: `1px solid ${HAIRLINE}`, borderRadius: 16, padding: "32px 28px" }}
        >
          <h2 style={{ fontSize: 17, fontWeight: 480, color: INK }}>No drives here yet</h2>
          <p className="mt-2" style={{ fontSize: 13, lineHeight: 1.65, fontWeight: 420, color: SECONDARY, maxWidth: 520 }}>
            Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
          </p>
          <div className="mt-5">
            <Link
              href="/student/profile"
              className="bk-pill bk-focus inline-flex items-center"
              style={{
                background: INDIGO,
                color: "#FFFFFF",
                borderRadius: 999,
                padding: "10px 20px",
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              Complete your profile
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          {section("Closing soon", "These won't wait. Apply today, polish tomorrow.", groups.closingSoon, "bk-d2")}
          {section("Open for you", null, groups.open, "bk-d3")}

          {groups.closed.length > 0 && (
            <details className="bk-fade bk-d3">
              <summary className="cursor-pointer" style={{ listStyle: "none" }}>
                <span style={{ fontSize: 17, fontWeight: 480, color: INK }}>
                  Closed ({groups.closed.length})
                </span>
              </summary>
              <div
                className="mt-3 opacity-70"
                style={{ background: "#FFFFFF", border: `1px solid ${HAIRLINE}`, borderRadius: 16, overflow: "hidden" }}
              >
                {groups.closed.map((d, i) => driveRow(d, i === 0))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
