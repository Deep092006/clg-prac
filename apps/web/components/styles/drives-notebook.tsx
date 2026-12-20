// notebook style drives: entries in a senior's notebook, margin notes and all
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

// warm paper palette
const INK = "#23201B";
const INK2 = "#6E675A";
const FOREST = "#1E5631";
const AMBER = "#B97A1E";
const RULE = "#E7DEC9";
const RULE_DARK = "#D8CBA8";
const HIGHLIGHT = "#FFE9A8";

const serif = { fontFamily: "var(--font-newsreader), Georgia, serif" } as const;
const sans = { fontFamily: "var(--font-public), system-ui, sans-serif" } as const;
const hand = { fontFamily: "var(--font-hand), cursive" } as const;
const mono = { fontFamily: "var(--font-mono), monospace" } as const;

// hand-drawn wavy underline under a word
function Wavy({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden
        viewBox="0 0 100 9"
        preserveAspectRatio="none"
        className="absolute left-0 w-full"
        style={{ bottom: -4, height: 7 }}
      >
        <path
          d="M1 5.5 Q 9 1.5, 17 5.5 T 33 5.5 T 49 5.5 T 65 5.5 T 81 5.5 T 99 5"
          fill="none"
          stroke={FOREST}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

// caveat margin annotation
function HandNote({
  children,
  color = FOREST,
  size = 20,
  rotate = -2,
}: {
  children: React.ReactNode;
  color?: string;
  size?: number;
  rotate?: number;
}) {
  return (
    <span
      aria-hidden
      className="inline-block"
      style={{ ...hand, color, fontSize: size, transform: `rotate(${rotate}deg)`, lineHeight: 1.1 }}
    >
      {children}
    </span>
  );
}

// skill match as hand circles: filled green, empty warm gray
function SkillCircles({ matched, total }: { matched: number; total: number }) {
  if (total === 0) {
    return (
      <span style={{ ...sans, color: INK2, fontSize: 13 }}>no skills listed for this drive</span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden style={{ fontSize: 12, letterSpacing: 3 }}>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{ color: i < matched ? FOREST : "#C9C2AE" }}>
            {i < matched ? "●" : "○"}
          </span>
        ))}
      </span>
      <span style={{ ...sans, color: INK2, fontSize: 13 }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

// green circled check, drawn like a pen tick in a circle
function CircledCheck() {
  return (
    <span
      aria-hidden
      className="inline-flex items-center justify-center"
      style={{
        width: 24,
        height: 24,
        border: `2px solid ${FOREST}`,
        borderRadius: "50% 46% 52% 48%",
        ...hand,
        color: FOREST,
        fontSize: 18,
        lineHeight: 1,
        transform: "rotate(-4deg)",
      }}
    >
      ✓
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

// "27 Dec 2026, 10:18 am IST" -> "27 Dec"
function shortDate(istText: string) {
  const match = istText.match(/^\d{1,2}\s+[A-Za-z]{3}/);
  return match ? match[0] : istText;
}

export function DrivesNotebook(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveEntry(d: DriveSummary) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const soon = hours !== null && hours <= 72;
    const closed = isClosed(d);

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="block py-5" style={{ borderBottom: `1.5px dashed ${RULE}` }}>
        <div className="flex gap-4 sm:gap-6">
          {/* margin column: deadline, like a date written in the margin */}
          <div className="w-[74px] shrink-0 pt-1 text-right">
            <p style={{ ...mono, fontSize: 12.5, fontWeight: 600, color: closed ? INK2 : INK }}>
              {closed ? "closed" : shortDate(d.deadline_ist)}
            </p>
            {!closed && (
              <p style={{ ...mono, fontSize: 11.5, color: urgent ? "#C0392B" : INK2 }}>{d.time_left}</p>
            )}
            {soon && !closed && (
              <p className="mt-1">
                <HandNote color={AMBER} size={18} rotate={-3}>
                  hurry!
                </HandNote>
              </p>
            )}
          </div>

          {/* the entry itself */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p style={{ ...serif, fontSize: 20, fontWeight: 600, color: INK, lineHeight: 1.25 }}>
                {d.company.name}
                <span style={{ color: INK2, fontWeight: 400 }}> — {d.role_title}</span>
              </p>
              {d.eligible ? (
                <span className="flex shrink-0 items-center gap-1.5">
                  <CircledCheck />
                  <span style={{ ...sans, fontSize: 13.5, fontWeight: 600, color: FOREST }}>eligible</span>
                </span>
              ) : (
                <span className="shrink-0">
                  <HandNote color={INK2} size={18}>
                    not yet — see why →
                  </HandNote>
                </span>
              )}
            </div>

            <p className="mt-0.5" style={{ ...sans, fontSize: 14, color: INK2 }}>
              {d.title}
              {d.location ? ` · ${d.location}` : ""} · {d.work_mode.toLowerCase()}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5">
              {d.package_min_lpa !== null && (
                <span
                  style={{
                    ...sans,
                    fontSize: 15.5,
                    fontWeight: 700,
                    color: FOREST,
                    background: `linear-gradient(to top, ${HIGHLIGHT} 42%, transparent 42%)`,
                    padding: "0 3px",
                    borderRadius: 2,
                  }}
                >
                  {packageText(d.package_min_lpa, d.package_max_lpa)}
                </span>
              )}
              <SkillCircles matched={d.match.matched} total={d.match.total} />
              <span style={{ ...mono, fontSize: 12.5, color: INK2 }}>
                {closed ? `closed ${d.deadline_ist}` : `apply by ${d.deadline_ist}`}
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  const tabs = [
    ["all", "All"],
    ["eligible", "Eligible for me"],
    ["closing", "Open"],
  ] as const;

  return (
    <div style={{ ...sans, color: INK }}>
      {/* header */}
      <div className="pp-rise">
        <h1 style={{ ...serif, fontSize: 32, fontWeight: 600, lineHeight: 1.15 }}>
          Company <Wavy>drives</Wavy>
        </h1>
        <div className="mt-2 flex flex-wrap items-baseline gap-3">
          <p style={{ fontSize: 15.5, color: INK2, lineHeight: 1.6 }}>
            {eligibleCount > 0
              ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now.`
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
          {eligibleCount > 0 && (
            <HandNote size={19}>start with the closing ones ↓</HandNote>
          )}
        </div>
      </div>

      {/* search + underlined tabs */}
      <div className="pp-rise pp-rise-1 mt-6 flex flex-wrap items-end gap-x-6 gap-y-3">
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
        <div className="flex gap-5" role="tablist" aria-label="Filter drives">
          {tabs.map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(key)}
                className="pb-1"
                style={{
                  ...sans,
                  fontSize: 15,
                  fontWeight: active ? 700 : 500,
                  color: active ? FOREST : INK2,
                  background: "transparent",
                  border: "none",
                  borderBottom: active ? `2.5px solid ${FOREST}` : "2.5px solid transparent",
                  cursor: "pointer",
                  transform: active ? "rotate(-0.5deg)" : undefined,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div
          className="pp-rise pp-rise-2 mt-8 px-5 py-6 text-center"
          style={{ border: `1.5px dashed ${RULE_DARK}`, borderRadius: 12 }}
        >
          <p>
            <HandNote size={22}>nothing on this page yet</HandNote>
          </p>
          <p className="mx-auto mt-2 max-w-md" style={{ fontSize: 15, color: INK2, lineHeight: 1.65 }}>
            Try a different filter. New drives appear the moment your placement cell publishes them —
            and your profile decides which ones match you.
          </p>
          <div className="mt-4">
            <Button label="Complete your profile" variant="primary" href="/student/profile" as={Link} />
          </div>
        </div>
      ) : (
        <div className="mt-4">
          {groups.closingSoon.length > 0 && (
            <section className="pp-rise pp-rise-2 mt-6">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 style={{ ...serif, fontSize: 22, fontWeight: 600 }}>Closing soon</h2>
                <HandNote color={AMBER} size={19}>
                  these won't wait — apply today
                </HandNote>
              </div>
              <div>{groups.closingSoon.map(driveEntry)}</div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="pp-rise pp-rise-3 mt-8">
              <h2 style={{ ...serif, fontSize: 22, fontWeight: 600 }}>Open for you</h2>
              <div>{groups.open.map(driveEntry)}</div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details className="mt-8">
              <summary className="cursor-pointer" style={{ ...serif, fontSize: 20, fontWeight: 600, color: INK2 }}>
                Closed ({groups.closed.length})
              </summary>
              <div className="opacity-70">{groups.closed.map(driveEntry)}</div>
            </details>
          )}

          <p className="mt-8 text-center">
            <HandNote size={20} rotate={-1.5}>
              one good application beats ten rushed ones
            </HandNote>
          </p>
        </div>
      )}
    </div>
  );
}
