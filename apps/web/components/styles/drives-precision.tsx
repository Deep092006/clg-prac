// precision style drives: dense instrument table, hairlines, lime ticks
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { EmptyState } from "@/components/astryx-ui";
import { CompanyTile } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const LIME = "#E4F222";
const INK = "#F7F8F8";
const SUB = "#8A8F98";
const RED = "#F26D6D";
const HAIR = "rgba(255,255,255,0.06)";
const SURFACE = "#0F1011";
const ELEV = "#161718";
const MONO = "var(--font-mono)";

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

// 6px status dot: lime eligible, grey idle, soft red urgent
function Dot({ color, glow = false }: { color: string; glow?: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{ width: 6, height: 6, background: color, boxShadow: glow ? `0 0 8px ${color}` : undefined }}
    />
  );
}

// skill match as tiny ticks instead of green dots
function SkillTicks({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block"
          style={{ width: 5, height: 5, borderRadius: 1.5, background: i < matched ? LIME : "rgba(255,255,255,0.14)" }}
        />
      ))}
      <span style={{ fontFamily: MONO, fontSize: 11, color: SUB, marginLeft: 3 }}>
        {matched}/{total}
      </span>
    </span>
  );
}

export function DrivesPrecision(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveRow(d: DriveSummary, index: number, closing: boolean) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);
    const countdown = urgent ? `${d.time_left} — don't wait` : d.time_left;

    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="pr-drow pr-focus"
        style={{
          borderTop: index === 0 ? undefined : `1px solid ${HAIR}`,
          boxShadow: closing ? `inset 2px 0 0 ${LIME}` : undefined,
        }}
      >
        <span className="pr-c-no" style={{ fontFamily: MONO, fontSize: 11, color: SUB, fontVariantNumeric: "tabular-nums" }}>
          {String(index + 1).padStart(2, "0")}
        </span>

        <span className="pr-c-company flex min-w-0 items-center gap-3">
          <CompanyTile name={d.company.name} size={28} />
          <span className="min-w-0">
            <span className="block truncate" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
              {d.company.name}
            </span>
            <span className="block truncate" style={{ fontSize: 11, color: SUB }}>
              {d.title}
            </span>
          </span>
        </span>

        <span className="pr-c-role min-w-0">
          <span className="block truncate" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
            {d.role_title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span style={{ fontSize: 11, color: SUB }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <SkillTicks matched={d.match.matched} total={d.match.total} />
          </span>
          <span className="pr-mobile-meta mt-1" style={{ fontFamily: MONO, fontSize: 11, color: SUB }}>
            {d.package_min_lpa !== null ? `${packageText(d.package_min_lpa, d.package_max_lpa)} · ` : ""}
            {closed ? `Closed · ${d.deadline_ist}` : countdown}
          </span>
        </span>

        <span
          className="pr-c-package pr-hide-m"
          style={{ fontFamily: MONO, fontSize: 13, color: INK, fontVariantNumeric: "tabular-nums", textAlign: "right" }}
        >
          {d.package_min_lpa !== null ? packageText(d.package_min_lpa, d.package_max_lpa) : <span style={{ color: SUB }}>—</span>}
        </span>

        <span className="pr-c-deadline pr-hide-m">
          {closed ? (
            <span style={{ fontFamily: MONO, fontSize: 11, color: SUB }}>Closed · {d.deadline_ist}</span>
          ) : (
            <>
              <span className="block" style={{ fontFamily: MONO, fontSize: 11, color: SUB }}>
                Apply by {d.deadline_ist}
              </span>
              <span
                className="mt-1 block"
                style={{ fontFamily: MONO, fontSize: 12, color: closing || urgent ? LIME : SUB, fontVariantNumeric: "tabular-nums" }}
              >
                {countdown}
              </span>
            </>
          )}
        </span>

        <span className="pr-c-status flex items-center gap-2" style={{ fontSize: 12, color: closed ? SUB : INK, whiteSpace: "nowrap" }}>
          {closed ? (
            <>
              <Dot color="rgba(255,255,255,0.25)" /> Closed
            </>
          ) : d.eligible ? (
            <>
              <Dot color={urgent ? RED : LIME} glow={urgent} /> Eligible
            </>
          ) : (
            <>
              <Dot color="rgba(255,255,255,0.25)" /> <span style={{ color: SUB }}>Not yet</span>
            </>
          )}
        </span>
      </Link>
    );
  }

  function section(title: string, meta: string | null, drives: DriveSummary[], closing: boolean, dotColor: string) {
    return (
      <section>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 510, color: INK }}>
            <Dot color={dotColor} glow={closing} />
            {title}
          </h2>
          {meta && <span style={{ fontSize: 12, color: SUB }}>{meta}</span>}
          <span className="ml-auto" style={{ fontFamily: MONO, fontSize: 11, color: SUB, fontVariantNumeric: "tabular-nums" }}>
            {drives.length}
          </span>
        </div>

        <div
          className="mt-3"
          style={{ background: SURFACE, border: `1px solid ${HAIR}`, borderRadius: 10, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)", overflow: "hidden" }}
        >
          <div
            className="pr-drow pr-head"
            aria-hidden
            style={{ borderBottom: "1px solid rgba(255,255,255,0.1)", padding: "8px 14px" }}
          >
            <span className="pr-c-no" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: SUB }}>NO.</span>
            <span className="pr-c-company" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: SUB }}>COMPANY</span>
            <span className="pr-c-role" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: SUB }}>ROLE</span>
            <span className="pr-c-package pr-hide-m" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: SUB, textAlign: "right" }}>
              PACKAGE
            </span>
            <span className="pr-c-deadline pr-hide-m" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: SUB }}>
              DEADLINE
            </span>
            <span className="pr-c-status" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.12em", color: SUB }}>STATUS</span>
          </div>
          {drives.map((d, i) => driveRow(d, i, closing))}
        </div>
      </section>
    );
  }

  return (
    <div>
      <style>{`
        .pr-drow { display: grid; grid-template-columns: 30px minmax(0,1.35fr) minmax(0,1.7fr) 92px 158px 92px; grid-template-areas: "no company role package deadline status"; gap: 12px; align-items: center; padding: 10px 14px; transition: background 200ms cubic-bezier(.16,1,.3,1); }
        .pr-c-no { grid-area: no; } .pr-c-company { grid-area: company; } .pr-c-role { grid-area: role; }
        .pr-c-package { grid-area: package; } .pr-c-deadline { grid-area: deadline; } .pr-c-status { grid-area: status; }
        a.pr-drow:hover { background: ${ELEV}; }
        .pr-mobile-meta { display: none; }
        .pr-seg { transition: background 200ms cubic-bezier(.16,1,.3,1), color 200ms; }
        .pr-seg:hover { color: ${INK}; }
        .pr-focus:focus-visible { outline: 1.5px solid ${LIME}; outline-offset: 2px; }
        @keyframes prIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
        .pr-in { animation: prIn 200ms cubic-bezier(.16,1,.3,1) both; }
        @media (max-width: 880px) {
          .pr-drow { grid-template-columns: 26px minmax(0,1fr) auto; grid-template-areas: "no company status" "no role role"; }
          .pr-head { display: none; }
          .pr-hide-m { display: none; }
          .pr-mobile-meta { display: block; }
        }
        @media (prefers-reduced-motion: reduce) {
          .pr-in { animation: none; }
          .pr-drow, .pr-seg { transition: none; }
        }
      `}</style>

      <div className="pr-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 style={{ fontSize: 28, fontWeight: 510, letterSpacing: "-0.02em", color: INK }}>Company drives</h1>
          <span
            aria-hidden
            style={{
              fontFamily: MONO,
              fontSize: 10,
              lineHeight: 1,
              padding: "3px 5px",
              borderRadius: 5,
              border: "1px solid rgba(255,255,255,0.1)",
              background: ELEV,
              color: SUB,
            }}
          >
            ⌘K
          </span>
        </div>
        <p className="mt-2 max-w-2xl" style={{ fontSize: 13, lineHeight: 1.6, color: SUB }}>
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </div>

      <div className="pr-in mb-6 mt-5 flex flex-wrap items-center gap-3" style={{ animationDelay: "40ms" }}>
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
          className="inline-flex"
          style={{ background: SURFACE, border: `1px solid ${HAIR}`, borderRadius: 8, padding: 2, gap: 2 }}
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
              className="pr-seg pr-focus"
              style={{
                fontSize: 12,
                fontWeight: 510,
                padding: "5px 10px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                background: filter === key ? ELEV : "transparent",
                color: filter === key ? INK : SUB,
                boxShadow: filter === key ? "inset 0 1px 0 rgba(255,255,255,0.06)" : undefined,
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
        <div className="space-y-8">
          {groups.closingSoon.length > 0 && (
            <div className="pr-in" style={{ animationDelay: "80ms" }}>
              {section("Closing soon", "These won't wait. Apply today, polish tomorrow.", groups.closingSoon, true, RED)}
            </div>
          )}

          {groups.open.length > 0 && (
            <div className="pr-in" style={{ animationDelay: "120ms" }}>
              {section("Open for you", null, groups.open, false, LIME)}
            </div>
          )}

          {groups.closed.length > 0 && (
            <details className="pr-in" style={{ animationDelay: "160ms" }}>
              <summary className="flex cursor-pointer items-center gap-2" style={{ fontSize: 13, fontWeight: 510, color: SUB }}>
                <Dot color="rgba(255,255,255,0.25)" />
                Closed ({groups.closed.length})
              </summary>
              <div className="mt-3 opacity-60">
                <div
                  style={{ background: SURFACE, border: `1px solid ${HAIR}`, borderRadius: 10, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)", overflow: "hidden" }}
                >
                  {groups.closed.map((d, i) => driveRow(d, i, false))}
                </div>
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
