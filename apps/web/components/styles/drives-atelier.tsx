// atelier style drives: a gallery list on ivory, bronze hairlines
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const SERIF = "var(--font-instrument), Georgia, serif";
const MONO = "var(--font-mono), monospace";
const INK = "#211D17";
const MUTED = "#8A8172";
const BRONZE = "#8A6D3B";
const RULE = "#E7E0D2";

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

// skill match as quiet bronze marks
function SkillMarks({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{
            width: 5,
            height: 5,
            background: i < matched ? BRONZE : "transparent",
            border: `1px solid ${i < matched ? BRONZE : RULE}`,
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: MUTED }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

// eligibility as a small caps word, bronze only when it is good news
function EligibilityWord({ drive }: { drive: DriveSummary }) {
  if (isClosed(drive)) {
    return (
      <span className="text-[11px] uppercase" style={{ color: MUTED, letterSpacing: "0.18em" }}>
        Closed
      </span>
    );
  }
  return drive.eligible ? (
    <span className="text-[11px] uppercase" style={{ color: BRONZE, letterSpacing: "0.18em" }}>
      Eligible
    </span>
  ) : (
    <span className="text-[11px] uppercase" style={{ color: MUTED, letterSpacing: "0.18em" }}>
      Not yet
    </span>
  );
}

export function DrivesAtelier(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveEntry(d: DriveSummary, closingSoon = false) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;

    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="block border-t py-7"
        style={{
          borderColor: RULE,
          borderLeft: closingSoon ? `2px solid ${BRONZE}` : undefined,
          paddingLeft: closingSoon ? 20 : undefined,
        }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="at-row-title" style={{ fontFamily: SERIF, fontSize: 24 }}>
            {d.role_title}
          </p>
          <EligibilityWord drive={d} />
        </div>
        <p className="mt-1 text-sm" style={{ color: MUTED }}>
          {d.company.name} · {d.title}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          {d.package_min_lpa !== null && (
            <span style={{ fontFamily: SERIF, fontSize: 20 }}>
              {packageText(d.package_min_lpa, d.package_max_lpa)}
            </span>
          )}
          <span className="text-sm" style={{ color: MUTED }}>
            {d.work_mode}
            {d.location ? ` · ${d.location}` : ""}
          </span>
          <SkillMarks matched={d.match.matched} total={d.match.total} />
        </div>

        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs" style={{ fontFamily: MONO, color: MUTED }}>
            {isClosed(d) ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
          </p>
          {!isClosed(d) && (
            <p className="text-xs" style={{ fontFamily: MONO, color: urgent ? BRONZE : MUTED }}>
              {urgent ? `${d.time_left} — don't wait` : d.time_left}
            </p>
          )}
        </div>
      </Link>
    );
  }

  return (
    <div style={{ color: INK }}>
      <style>{`
        .at-rise { animation: atRise .7s ease both; }
        .at-rise-1 { animation-delay: .12s; }
        .at-rise-2 { animation-delay: .24s; }
        .at-rise-3 { animation-delay: .36s; }
        @keyframes atRise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .at-row-title { transition: color .3s ease; }
        a:hover .at-row-title { color: ${BRONZE}; }
        .at-tab { transition: color .3s ease, border-color .3s ease; }
        @media (prefers-reduced-motion: reduce) {
          .at-rise { animation: none; }
          .at-row-title, .at-tab { transition: none; }
        }
      `}</style>

      {/* header: serif title, one quiet numeral */}
      <div className="at-rise pt-6 sm:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
          <div className="min-w-[280px] flex-1">
            <p className="flex items-center gap-3 text-[11px] uppercase" style={{ color: BRONZE, letterSpacing: "0.18em" }}>
              <span aria-hidden className="inline-block h-px w-6" style={{ background: BRONZE }} />
              Campus placements
            </p>
            <h1 className="mt-5" style={{ fontFamily: SERIF, fontSize: "clamp(38px, 5vw, 52px)", fontWeight: 400, lineHeight: 1.08 }}>
              Company drives
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed" style={{ color: MUTED }}>
              {eligibleCount > 0
                ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
                : "Companies hiring from your college. Complete your profile to unlock matches."}
            </p>
          </div>
          {eligibleCount > 0 && (
            <div className="pb-1 text-right">
              <p style={{ fontFamily: SERIF, fontSize: 56, lineHeight: 1, fontWeight: 400 }}>{eligibleCount}</p>
              <p className="mt-2 text-[11px] uppercase" style={{ color: MUTED, letterSpacing: "0.18em" }}>
                Match your profile
              </p>
            </div>
          )}
        </div>
      </div>

      {/* controls: search and quiet text tabs */}
      <div className="at-rise at-rise-1 mt-12 flex flex-wrap items-center gap-x-10 gap-y-4 border-t pt-8" style={{ borderColor: RULE }}>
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
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className="at-tab px-3 py-3 text-[11px] uppercase"
              style={{
                letterSpacing: "0.18em",
                color: filter === key ? INK : MUTED,
                borderBottom: `1px solid ${filter === key ? BRONZE : "transparent"}`,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="at-rise at-rise-2 mt-16 border-t pt-10" style={{ borderColor: RULE }}>
          <p className="italic" style={{ fontFamily: SERIF, fontSize: 26 }}>
            No drives here yet
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed" style={{ color: MUTED }}>
            Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
          </p>
          <div className="mt-7">
            <Link
              href="/student/profile"
              className="inline-block px-6 py-3 text-sm"
              style={{ background: INK, color: "#FAF8F5", borderRadius: 2, letterSpacing: "0.04em" }}
            >
              Complete your profile
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-20">
          {groups.closingSoon.length > 0 && (
            <section className="at-rise at-rise-2 mt-16">
              <div className="flex flex-wrap items-baseline gap-4">
                <p className="flex items-center gap-3 text-[11px] uppercase" style={{ color: BRONZE, letterSpacing: "0.18em" }}>
                  <span aria-hidden className="inline-block h-px w-6" style={{ background: BRONZE }} />
                  Closing soon
                </p>
                <p className="italic" style={{ fontFamily: SERIF, fontSize: 17, color: BRONZE }}>
                  These won't wait. Apply today, polish tomorrow.
                </p>
              </div>
              <div className="mt-4">{groups.closingSoon.map((d) => driveEntry(d, true))}</div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="at-rise at-rise-3 mt-16">
              <p className="flex items-center gap-3 text-[11px] uppercase" style={{ color: BRONZE, letterSpacing: "0.18em" }}>
                <span aria-hidden className="inline-block h-px w-6" style={{ background: BRONZE }} />
                Open for you
              </p>
              <div className="mt-4">{groups.open.map((d) => driveEntry(d))}</div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details className="mt-16">
              <summary className="cursor-pointer text-[11px] uppercase" style={{ color: MUTED, letterSpacing: "0.18em" }}>
                Closed ({groups.closed.length})
              </summary>
              <div className="mt-4 opacity-60">{groups.closed.map((d) => driveEntry(d))}</div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
