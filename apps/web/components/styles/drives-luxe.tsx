// luxe style drives: warm charcoal rows, gold mono data, quiet urgency
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { EmptyState } from "@/components/astryx-ui";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const GOLD = "var(--color-accent)";
const CREAM = "var(--color-text-primary)";
const SECONDARY = "var(--color-text-secondary)";
const BORDER = "var(--color-border)";
const CARD = "var(--color-background-card)";
const WARM_RED = "#E07856";

const GROTESK = "var(--font-grotesk)";
const MONO = "var(--font-mono)";

// warm tile tones only — no cold blue-black anywhere
const tileTones = ["#3A2E22", "#4A2E26", "#2E3324", "#3E2A33", "#4A3A1E", "#33241F"];

function LuxeTile({ name, size = 52 }: { name: string; size?: number }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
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
        borderRadius: size * 0.26,
        background: tileTones[hash % tileTones.length],
        border: `1px solid ${BORDER}`,
        color: GOLD,
        fontFamily: GROTESK,
        fontWeight: 600,
        fontSize: size * 0.34,
        letterSpacing: "0.04em",
      }}
    >
      {letters}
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

function timeLeftColor(drive: DriveSummary) {
  const hours = hoursLeft(drive.time_left);
  if (hours !== null && hours < 48) return WARM_RED;
  if (hours !== null && hours <= 24 * 7) return GOLD;
  return SECONDARY;
}

function SkillMark({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{
            width: 7,
            height: 7,
            background: i < matched ? GOLD : "transparent",
            border: `1px solid ${i < matched ? GOLD : "var(--color-border-emphasized)"}`,
          }}
        />
      ))}
      <span className="ml-1.5 text-xs" style={{ color: SECONDARY, fontFamily: MONO }}>
        {matched}/{total} skills
      </span>
    </span>
  );
}

function SectionLabel({ children, warm = false }: { children: string; warm?: boolean }) {
  return (
    <p
      className="text-[11px] font-semibold uppercase"
      style={{ color: warm ? WARM_RED : GOLD, letterSpacing: "0.22em" }}
    >
      {children}
    </p>
  );
}

export function DrivesLuxe(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveRow(d: DriveSummary) {
    const closed = isClosed(d);
    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
        <div
          className="luxe-row flex items-center gap-5 p-5"
          style={{
            background: CARD,
            border: `1px solid ${BORDER}`,
            borderRadius: 16,
            opacity: closed ? 0.55 : 1,
          }}
        >
          <LuxeTile name={d.company.name} />
          <div className="min-w-0 flex-1">
            <p style={{ fontFamily: GROTESK, fontSize: 18, fontWeight: 600, color: CREAM }}>
              {d.role_title}
            </p>
            <p className="mt-0.5 text-sm" style={{ color: SECONDARY }}>
              {d.company.name} · {d.title}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5">
              {d.package_min_lpa !== null && (
                <span className="text-sm" style={{ color: GOLD, fontFamily: MONO }}>
                  {packageText(d.package_min_lpa, d.package_max_lpa)}
                </span>
              )}
              <span className="text-sm" style={{ color: SECONDARY }}>
                {d.work_mode}
                {d.location ? ` · ${d.location}` : ""}
              </span>
              <SkillMark matched={d.match.matched} total={d.match.total} />
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p
              className="text-[11px] font-semibold uppercase"
              style={{
                color: closed ? SECONDARY : d.eligible ? GOLD : SECONDARY,
                letterSpacing: "0.18em",
              }}
            >
              {closed ? "Closed" : d.eligible ? "Eligible" : "Not eligible"}
            </p>
            {!closed && (
              <p className="mt-1.5 text-base" style={{ color: timeLeftColor(d), fontFamily: MONO }}>
                {d.time_left}
              </p>
            )}
            <p className="mt-0.5 text-xs" style={{ color: SECONDARY, fontFamily: MONO }}>
              {closed ? `closed ${d.deadline_ist}` : `by ${d.deadline_ist}`}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div>
      <style>{`
        .luxe-row { transition: border-color .25s ease, background-color .25s ease; }
        .luxe-row:hover { border-color: var(--color-border-emphasized); background-color: #26211D; }
        .luxe-tab { transition: color .25s ease, border-color .25s ease; }
      `}</style>

      <div className="pp-rise">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1
            className="leading-tight"
            style={{
              fontFamily: GROTESK,
              fontSize: 34,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: CREAM,
            }}
          >
            Company drives
          </h1>
          {eligibleCount > 0 && (
            <p className="text-sm" style={{ color: SECONDARY, fontFamily: MONO }}>
              <span style={{ color: GOLD, fontSize: 20 }}>{eligibleCount}</span> match your profile
            </p>
          )}
        </div>
        <p className="mt-2 max-w-xl text-sm leading-relaxed" style={{ color: SECONDARY }}>
          {eligibleCount > 0
            ? "Start with the ones closing soonest. The rest will keep."
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </div>

      <div className="pp-rise pp-rise-1 mb-8 mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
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
        <div className="flex gap-6" role="tablist" aria-label="Filter drives">
          {(
            [
              ["all", "All"],
              ["eligible", "Eligible for me"],
              ["closing", "Open"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className="luxe-tab pb-1.5 text-sm font-medium"
              style={{
                color: filter === key ? CREAM : SECONDARY,
                borderBottom:
                  filter === key ? `1px solid ${GOLD}` : "1px solid transparent",
                background: "none",
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleCount === 0 ? (
        <EmptyState
          title="No drives here yet"
          hint="Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you."
          actionLabel="Complete your profile"
          actionHref="/student/profile"
        />
      ) : (
        <div className="space-y-12">
          {groups.closingSoon.length > 0 && (
            <section className="pp-rise pp-rise-2">
              <div className="flex flex-wrap items-baseline gap-4">
                <SectionLabel warm>Closing soon</SectionLabel>
                <p className="text-sm" style={{ color: SECONDARY }}>
                  These won't wait. Apply today, polish tomorrow.
                </p>
              </div>
              <div className="mt-5 space-y-3">{groups.closingSoon.map(driveRow)}</div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="pp-rise pp-rise-3">
              <SectionLabel>Open for you</SectionLabel>
              <div className="mt-5 space-y-3">{groups.open.map(driveRow)}</div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer list-none">
                <SectionLabel>{`Closed (${groups.closed.length})`}</SectionLabel>
              </summary>
              <div className="mt-5 space-y-3">{groups.closed.map(driveRow)}</div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
