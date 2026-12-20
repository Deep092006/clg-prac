// bento style drives: mosaic tiles sized by urgency, antigravity calm
"use client";

import Link from "next/link";
import { CSSProperties } from "react";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const INK = "#121317";
const GREY = "#6E6E73";
const HAIRLINE = "#E6EAF0";
const COBALT = "#2563EB";

const grotesk: CSSProperties = { fontFamily: "var(--font-grotesk)" };
const mono: CSSProperties = { fontFamily: "var(--font-mono)" };

const tileStyle: CSSProperties = {
  background: "#FFFFFF",
  border: `1px solid ${HAIRLINE}`,
  borderRadius: 24,
  boxShadow: "0 1px 2px rgba(18,19,23,0.04), 0 10px 28px rgba(18,19,23,0.04)",
};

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

// small time-left chip, radius 8, colour by urgency
function TimeChip({ drive }: { drive: DriveSummary }) {
  if (isClosed(drive)) return null;
  const hours = hoursLeft(drive.time_left);
  const urgent = hours !== null && hours < 48;
  const soon = hours !== null && hours <= 24 * 7;
  return (
    <span
      className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold"
      style={{
        background: urgent ? "#FDECEC" : soon ? "#FFF4DE" : "#F1F2F6",
        color: urgent ? "#B3261E" : soon ? "#8A5A00" : GREY,
      }}
    >
      {urgent ? `${drive.time_left} — don't wait` : drive.time_left}
    </span>
  );
}

function EligibleMark({ eligible }: { eligible: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold">
      <span
        aria-hidden
        className="inline-block rounded-full"
        style={{ width: 7, height: 7, background: eligible ? "#1F9D55" : "#C7CDD8" }}
      />
      <span style={{ color: eligible ? "#177245" : GREY }}>
        {eligible ? "Eligible" : "Not eligible yet"}
      </span>
    </span>
  );
}

export function DrivesBento(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  // wide tile for closing-soon drives: cobalt tint, bigger package numeral
  function closingTile(d: DriveSummary, delay: number) {
    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="pp-rise block p-6 transition-transform duration-200 hover:-translate-y-0.5 sm:col-span-2"
        style={{
          ...tileStyle,
          background: "#EEF3FE",
          border: "1px solid #D6E2FB",
          animationDelay: `${delay}s`,
        }}
      >
        <div className="flex items-start gap-4">
          <CompanyTile name={d.company.name} size={56} />
          <div className="min-w-0 flex-1">
            <p
              className="text-[11px] font-semibold uppercase"
              style={{ ...grotesk, color: COBALT, letterSpacing: "0.1em" }}
            >
              Closing soon
            </p>
            <p className="mt-1 truncate text-xl font-medium" style={{ ...grotesk, color: INK }}>
              {d.role_title}
            </p>
            <p className="truncate text-sm" style={{ color: GREY }}>
              {d.company.name} · {d.title}
            </p>
          </div>
          <TimeChip drive={d} />
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            {d.package_min_lpa !== null && (
              <p className="text-[28px] leading-none" style={{ ...grotesk, fontWeight: 500, color: INK }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </p>
            )}
            <p className="mt-2 text-sm" style={{ color: GREY }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <SkillDots matched={d.match.matched} total={d.match.total} />
            <EligibleMark eligible={d.eligible} />
          </div>
        </div>
        <p className="mt-4 text-xs" style={{ ...mono, color: GREY }}>
          Apply by {d.deadline_ist}
        </p>
      </Link>
    );
  }

  // featured open drive: tall tile with the skills it asks for
  function featuredTile(d: DriveSummary, delay: number) {
    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="pp-rise block p-6 transition-transform duration-200 hover:-translate-y-0.5 sm:col-span-2 lg:row-span-2"
        style={{ ...tileStyle, animationDelay: `${delay}s` }}
      >
        <div className="flex items-start gap-4">
          <CompanyTile name={d.company.name} size={56} />
          <div className="min-w-0 flex-1">
            <p
              className="text-[11px] font-semibold uppercase"
              style={{ ...grotesk, color: GREY, letterSpacing: "0.1em" }}
            >
              Featured
            </p>
            <p className="mt-1 text-xl font-medium" style={{ ...grotesk, color: INK }}>
              {d.role_title}
            </p>
            <p className="text-sm" style={{ color: GREY }}>
              {d.company.name} · {d.title}
            </p>
          </div>
          <TimeChip drive={d} />
        </div>
        {d.package_min_lpa !== null && (
          <p className="mt-5 text-[32px] leading-none" style={{ ...grotesk, fontWeight: 500, color: INK }}>
            {packageText(d.package_min_lpa, d.package_max_lpa)}
          </p>
        )}
        <p className="mt-2 text-sm" style={{ color: GREY }}>
          {d.work_mode}
          {d.location ? ` · ${d.location}` : ""}
          {d.openings ? ` · ${d.openings} openings` : ""}
        </p>
        {d.skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {d.skills.slice(0, 5).map((s) => (
              <span
                key={s.id}
                className="rounded-lg px-2.5 py-1 text-xs font-medium"
                style={{ background: "#F1F2F6", color: INK }}
              >
                {s.name}
              </span>
            ))}
          </div>
        )}
        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4"
          style={{ borderTop: `1px solid ${HAIRLINE}` }}
        >
          <SkillDots matched={d.match.matched} total={d.match.total} />
          <EligibleMark eligible={d.eligible} />
        </div>
        <p className="mt-3 text-xs" style={{ ...mono, color: GREY }}>
          Apply by {d.deadline_ist}
        </p>
      </Link>
    );
  }

  // standard open drive tile
  function driveTile(d: DriveSummary, delay: number) {
    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="pp-rise block p-5 transition-transform duration-200 hover:-translate-y-0.5"
        style={{ ...tileStyle, animationDelay: `${delay}s` }}
      >
        <div className="flex items-start gap-3">
          <CompanyTile name={d.company.name} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium" style={{ ...grotesk, color: INK }}>
              {d.role_title}
            </p>
            <p className="truncate text-xs" style={{ color: GREY }}>
              {d.company.name}
            </p>
          </div>
        </div>
        {d.package_min_lpa !== null && (
          <p className="mt-4 text-[22px] leading-none" style={{ ...grotesk, fontWeight: 500, color: INK }}>
            {packageText(d.package_min_lpa, d.package_max_lpa)}
          </p>
        )}
        <p className="mt-2 truncate text-xs" style={{ color: GREY }}>
          {d.work_mode}
          {d.location ? ` · ${d.location}` : ""}
        </p>
        <div className="mt-3">
          <SkillDots matched={d.match.matched} total={d.match.total} />
        </div>
        <div
          className="mt-4 flex items-center justify-between gap-2 pt-3"
          style={{ borderTop: `1px solid ${HAIRLINE}` }}
        >
          <span className="text-[11px]" style={{ ...mono, color: GREY }}>
            {isClosed(d) ? "Closed" : d.deadline_ist}
          </span>
          <TimeChip drive={d} />
        </div>
        <div className="mt-3">
          <EligibleMark eligible={d.eligible} />
        </div>
      </Link>
    );
  }

  const [featured, ...restOpen] = groups.open;

  return (
    <div>
      {/* header tile: title left, eligible numeral right */}
      <section
        className="pp-rise flex flex-wrap items-end justify-between gap-4 p-6 sm:p-7"
        style={tileStyle}
      >
        <div>
          <h1
            className="text-3xl leading-tight sm:text-[34px]"
            style={{ ...grotesk, fontWeight: 500, letterSpacing: "-0.02em", color: INK }}
          >
            Company drives
          </h1>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed" style={{ color: GREY }}>
            {eligibleCount > 0
              ? "Start with the ones closing soonest — the rest can wait their turn."
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[44px] leading-none" style={{ ...grotesk, fontWeight: 500, color: COBALT }}>
            {eligibleCount}
          </p>
          <p
            className="mt-1 text-[11px] font-semibold uppercase"
            style={{ ...grotesk, color: GREY, letterSpacing: "0.1em" }}
          >
            Match your profile
          </p>
        </div>
      </section>

      {/* slim control bar tile */}
      <section
        className="pp-rise mt-5 flex flex-wrap items-center gap-4 p-4"
        style={{ ...tileStyle, animationDelay: "0.06s" }}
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
        <div
          className="inline-flex rounded-xl p-1"
          style={{ background: "#ECECF0" }}
          role="group"
          aria-label="Filter drives"
        >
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
              onClick={() => setFilter(key)}
              className="rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors"
              style={
                filter === key
                  ? { background: INK, color: "#FFFFFF" }
                  : { background: "transparent", color: GREY }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {visibleCount === 0 ? (
        <section className="pp-rise mt-5 p-8 text-center" style={{ ...tileStyle, animationDelay: "0.12s" }}>
          <p className="text-xl font-medium" style={{ ...grotesk, color: INK }}>
            No drives here yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed" style={{ color: GREY }}>
            Try a different filter. New drives appear the moment your placement cell
            publishes them — and your profile decides which ones match you.
          </p>
          <Link
            href="/student/profile"
            className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-85"
            style={{ background: INK }}
          >
            Complete your profile →
          </Link>
        </section>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.closingSoon.length > 0 && (
            <section>
              <div className="mb-4 flex flex-wrap items-baseline gap-3 px-1">
                <h2 className="text-xl font-medium" style={{ ...grotesk, color: INK }}>
                  Closing soon
                </h2>
                <span className="text-sm" style={{ color: COBALT }}>
                  These won't wait. Apply today, polish tomorrow.
                </span>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {groups.closingSoon.map((d, i) => closingTile(d, 0.12 + i * 0.05))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section>
              <h2 className="mb-4 px-1 text-xl font-medium" style={{ ...grotesk, color: INK }}>
                Open for you
              </h2>
              <div
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
                style={{ gridAutoRows: "minmax(190px, auto)" }}
              >
                {featured && featuredTile(featured, 0.2)}
                {restOpen.map((d, i) => driveTile(d, 0.25 + i * 0.05))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer px-1">
                <span className="text-xl font-medium" style={{ ...grotesk, color: INK }}>
                  Closed ({groups.closed.length})
                </span>
              </summary>
              <div className="mt-4 grid grid-cols-1 gap-5 opacity-70 sm:grid-cols-2 lg:grid-cols-4">
                {groups.closed.map((d, i) => driveTile(d, 0.1 + i * 0.03))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
