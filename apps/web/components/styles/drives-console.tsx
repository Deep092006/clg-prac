// console style drives: dense rows, hairline list, mono data columns
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const MONO = "[font-family:var(--font-mono)]";
const LABEL =
  "text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-secondary)]";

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

function dotColor(d: DriveSummary) {
  if (isClosed(d)) return "var(--color-border-emphasized)";
  const hours = hoursLeft(d.time_left);
  if (hours !== null && hours < 48) return "var(--color-error)";
  if (hours !== null && hours <= 24 * 7) return "var(--color-warning)";
  return d.eligible ? "var(--color-success)" : "var(--color-border-emphasized)";
}

function timeLeftClass(d: DriveSummary) {
  if (isClosed(d)) return "text-[var(--color-text-secondary)]";
  const hours = hoursLeft(d.time_left);
  if (hours !== null && hours < 48) return "text-[var(--color-text-error)]";
  if (hours !== null && hours <= 24 * 7) return "text-[var(--color-text-warning)]";
  return "text-[var(--color-text-secondary)]";
}

function DriveRow({ d }: { d: DriveSummary }) {
  const closed = isClosed(d);
  return (
    <Link
      href={`/student/drives/${d.id}`}
      className="flex items-center gap-3 px-4 py-3 transition-colors duration-[120ms] hover:bg-[var(--color-background-muted)]"
    >
      <span
        aria-hidden
        className="inline-block h-2 w-2 shrink-0 rounded-full"
        style={{ background: dotColor(d) }}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px]">
          <span className="font-semibold">{d.company.name}</span>
          <span className="text-[var(--color-text-secondary)]"> — {d.role_title}</span>
        </span>
        <span className="block truncate text-[12px] text-[var(--color-text-secondary)]">
          {d.title} · {d.work_mode}
          {d.location ? ` · ${d.location}` : ""}
        </span>
      </span>
      {d.package_min_lpa !== null && (
        <span className={`${MONO} hidden w-24 shrink-0 text-right text-[12px] font-medium md:block`}>
          {packageText(d.package_min_lpa, d.package_max_lpa)}
        </span>
      )}
      {d.match.total > 0 && (
        <span className={`${MONO} hidden w-12 shrink-0 text-right text-[12px] text-[var(--color-text-secondary)] lg:block`}>
          {d.match.matched}/{d.match.total}
        </span>
      )}
      <span className={`${MONO} hidden w-44 shrink-0 text-right text-[12px] text-[var(--color-text-secondary)] sm:block`}>
        {d.deadline_ist}
      </span>
      <span className={`${MONO} w-20 shrink-0 text-right text-[12px] font-medium ${timeLeftClass(d)}`}>
        {closed ? "—" : d.time_left.replace(" left", "")}
      </span>
      <span
        className={`w-24 shrink-0 text-right text-[11px] font-semibold uppercase tracking-[0.08em] ${
          closed
            ? "text-[var(--color-text-secondary)]"
            : d.eligible
              ? "text-[var(--color-text-success)]"
              : "text-[var(--color-text-secondary)]"
        }`}
      >
        {closed ? "Closed" : d.eligible ? "Eligible" : "Not eligible"}
      </span>
    </Link>
  );
}

function Group({
  label,
  drives,
  danger,
}: {
  label: string;
  drives: DriveSummary[];
  danger?: boolean;
}) {
  if (drives.length === 0) return null;
  return (
    <section className="mt-6">
      <div className="flex items-baseline gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${danger ? "text-[var(--color-text-error)]" : "text-[var(--color-text-secondary)]"}`}
        >
          {label}
        </span>
        <span className={`${MONO} text-[11px] text-[var(--color-text-secondary)]`}>
          · {drives.length}
        </span>
      </div>
      <div className="mt-2 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)]">
        <div className="divide-y divide-[var(--color-border)]">
          {drives.map((d) => (
            <DriveRow key={d.id} d={d} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function DrivesConsole(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  const filters = [
    ["all", "All"],
    ["eligible", "Eligible"],
    ["closing", "Open"],
  ] as const;

  return (
    <div className="pp-rise [font-family:var(--font-public)] text-[15px] text-[var(--color-text-primary)]">
      {/* header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.01em]">
            Company drives
          </h1>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            {eligibleCount > 0
              ? "Sorted by deadline. Start with the ones closing soonest."
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
        </div>
        <span className={`${MONO} pt-1 text-[12px] text-[var(--color-text-secondary)]`}>
          {eligibleCount} ELIGIBLE · {visibleCount} SHOWN
        </span>
      </header>

      {/* controls */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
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
        <div
          role="tablist"
          aria-label="Filter drives"
          className="inline-flex overflow-hidden rounded-md border border-[var(--color-border)]"
        >
          {filters.map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-[13px] transition-colors duration-[120ms] ${
                  active
                    ? "bg-[var(--color-accent)] font-semibold text-[var(--color-on-accent)]"
                    : "bg-[var(--color-background-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background-muted)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* column header */}
      {visibleCount > 0 && (
        <div className="mt-6 hidden items-center gap-3 px-4 sm:flex" aria-hidden>
          <span className="w-2 shrink-0" />
          <span className={`${LABEL} flex-1`}>Company — role</span>
          <span className={`${LABEL} hidden w-24 shrink-0 text-right md:block`}>Package</span>
          <span className={`${LABEL} hidden w-12 shrink-0 text-right lg:block`}>Skills</span>
          <span className={`${LABEL} hidden w-44 shrink-0 text-right sm:block`}>Deadline</span>
          <span className={`${LABEL} w-20 shrink-0 text-right`}>Left</span>
          <span className={`${LABEL} w-24 shrink-0 text-right`}>Status</span>
        </div>
      )}

      {visibleCount === 0 ? (
        <div className="mt-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)] px-4 py-6">
          <p className="text-[13px] font-semibold">No drives match.</p>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            Try a different filter. New drives appear the moment your placement
            cell publishes them — and your profile decides which ones match you.
          </p>
          <Link
            href="/student/profile"
            className="mt-3 inline-block text-[13px] font-medium text-[var(--color-text-accent)] hover:underline"
          >
            Complete your profile →
          </Link>
        </div>
      ) : (
        <>
          <Group label="Closing soon" drives={groups.closingSoon} danger />
          <Group label="Open" drives={groups.open} />
          {groups.closed.length > 0 && (
            <details className="mt-6">
              <summary className="cursor-pointer">
                <span className={LABEL}>Closed</span>
                <span className={`${MONO} ml-2 text-[11px] text-[var(--color-text-secondary)]`}>
                  · {groups.closed.length}
                </span>
              </summary>
              <div className="mt-2 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background-surface)] opacity-70">
                <div className="divide-y divide-[var(--color-border)]">
                  {groups.closed.map((d) => (
                    <DriveRow key={d.id} d={d} />
                  ))}
                </div>
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}
