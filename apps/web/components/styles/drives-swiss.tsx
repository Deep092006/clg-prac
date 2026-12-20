// swiss style drives: index table, black rules, red deadline marks
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { DrivesViewProps } from "./types";

const INK = "#0A0A0A";
const RED = "#E30613";
const GREY = "#595959";
const WASH = "#F2F2F2";
const HAIR = "#D9D9D9";
const archivo = "var(--font-archivo)";
const mono = "var(--font-mono)";

// table columns shared by the header and every row
const COLS = "44px 1.1fr 1.5fr 0.9fr 1.1fr 110px";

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

// small square marker, hollow when color is transparent
function Square({ color = RED, size = 8 }: { color?: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0"
      style={{
        width: size,
        height: size,
        background: color,
        border: color === "transparent" ? `1.5px solid ${INK}` : "none",
      }}
    />
  );
}

// skill match as small squares, red filled for matched
function SkillSquares({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block"
          style={{
            width: 8,
            height: 8,
            background: i < matched ? RED : "transparent",
            border: `1px solid ${i < matched ? RED : INK}`,
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: GREY, fontFamily: mono }}>
        {matched}/{total}
      </span>
    </span>
  );
}

export function DrivesSwiss(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  // one table row per drive, closing rows get the red left bar
  function driveRow(d: DriveSummary, index: number, closing: boolean) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);
    const redDeadline = closing || urgent;

    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="sw-row block"
        style={{
          borderBottom: `1px solid ${HAIR}`,
          borderLeft: redDeadline && !closed ? `4px solid ${RED}` : "4px solid transparent",
          padding: "14px 10px",
        }}
      >
        {/* desktop: six table columns */}
        <div className="hidden items-start gap-4 md:grid" style={{ gridTemplateColumns: COLS }}>
          <span className="text-sm font-bold" style={{ fontFamily: mono, color: RED }}>
            {String(index + 1).padStart(2, "0")}
          </span>
          <span style={{ fontFamily: archivo, fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em" }}>
            {d.company.name}
          </span>
          <span>
            <span className="block" style={{ fontFamily: archivo, fontWeight: 500, fontSize: 15 }}>
              {d.role_title}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-3">
              <SkillSquares matched={d.match.matched} total={d.match.total} />
              <span className="text-xs" style={{ color: GREY }}>
                {d.work_mode}
                {d.location ? ` · ${d.location}` : ""}
              </span>
            </span>
          </span>
          <span
            style={{
              fontFamily: archivo,
              fontWeight: 700,
              fontSize: 15,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {d.package_min_lpa !== null ? packageText(d.package_min_lpa, d.package_max_lpa) : "—"}
          </span>
          <span>
            <span
              className="block text-sm"
              style={{
                fontFamily: mono,
                color: redDeadline && !closed ? RED : INK,
                fontWeight: redDeadline && !closed ? 700 : 400,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {closed ? "Closed" : d.time_left}
              {urgent && !closed ? " — don't wait" : ""}
            </span>
            <span className="mt-1 block text-xs" style={{ color: GREY }}>
              {closed ? d.deadline_ist : `Apply by ${d.deadline_ist}`}
            </span>
          </span>
          <span className="flex items-center gap-2 text-sm font-bold">
            {closed ? (
              <>
                <Square color={GREY} /> <span style={{ color: GREY }}>Closed</span>
              </>
            ) : d.eligible ? (
              <>
                <Square /> Eligible
              </>
            ) : (
              <>
                <Square color="transparent" /> Not yet
              </>
            )}
          </span>
        </div>

        {/* mobile: stacked, same data */}
        <div className="md:hidden">
          <div className="flex items-baseline justify-between gap-3">
            <p style={{ fontFamily: archivo, fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em" }}>
              <span className="mr-2 text-sm font-bold" style={{ fontFamily: mono, color: RED }}>
                {String(index + 1).padStart(2, "0")}
              </span>
              {d.company.name}
            </p>
            <span className="flex items-center gap-2 text-sm font-bold">
              {closed ? (
                <span style={{ color: GREY }}>Closed</span>
              ) : d.eligible ? (
                <>
                  <Square /> Eligible
                </>
              ) : (
                "Not yet"
              )}
            </span>
          </div>
          <p className="mt-1 text-sm" style={{ color: GREY }}>
            {d.role_title} · {d.work_mode}
            {d.location ? ` · ${d.location}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <SkillSquares matched={d.match.matched} total={d.match.total} />
            {d.package_min_lpa !== null && (
              <span style={{ fontFamily: archivo, fontWeight: 700, fontSize: 14 }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span
              className="text-sm"
              style={{
                fontFamily: mono,
                color: redDeadline && !closed ? RED : INK,
                fontWeight: redDeadline && !closed ? 700 : 400,
              }}
            >
              {closed ? `Closed · ${d.deadline_ist}` : `${d.time_left} · apply by ${d.deadline_ist}`}
            </span>
          </div>
        </div>
      </Link>
    );
  }

  // table header with the thick black rule
  function tableHeader() {
    return (
      <div
        className="hidden gap-4 md:grid"
        style={{
          gridTemplateColumns: COLS,
          borderBottom: `3px solid ${INK}`,
          padding: "0 10px 8px",
        }}
      >
        {["No.", "Company", "Role", "Package", "Deadline", "Status"].map((h) => (
          <span
            key={h}
            className="text-xs font-bold uppercase"
            style={{ fontFamily: mono, letterSpacing: "0.12em", color: GREY }}
          >
            {h}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div style={{ fontFamily: archivo, color: INK }}>
      <style>{`
        .sw-fade { animation: swFade 150ms ease both; }
        @keyframes swFade { from { opacity: 0; } to { opacity: 1; } }
        .sw-row { transition: background 120ms ease; }
        .sw-row:hover { background: ${WASH}; }
        @media (prefers-reduced-motion: reduce) {
          .sw-fade { animation: none; }
          .sw-row { transition: none; }
        }
      `}</style>

      {/* header: thick rule, title left, match count right */}
      <div className="sw-fade" style={{ borderTop: `3px solid ${INK}`, paddingTop: 20 }}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: "clamp(30px, 4vw, 44px)",
                lineHeight: 1.02,
                letterSpacing: "-0.03em",
              }}
            >
              Company drives
            </h1>
            <p className="mt-3 max-w-xl text-base" style={{ color: GREY, lineHeight: 1.55 }}>
              {eligibleCount > 0
                ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
                : "Companies hiring from your college. Complete your profile to unlock matches."}
            </p>
          </div>
          {eligibleCount > 0 && (
            <div style={{ borderLeft: `1px solid ${INK}`, paddingLeft: 20 }}>
              <p
                style={{
                  fontFamily: archivo,
                  fontWeight: 900,
                  fontSize: 56,
                  lineHeight: 1,
                  letterSpacing: "-0.03em",
                  fontVariantNumeric: "tabular-nums",
                  color: RED,
                }}
              >
                {eligibleCount}
              </p>
              <p
                className="mt-1 text-xs font-bold uppercase"
                style={{ fontFamily: mono, letterSpacing: "0.14em", color: GREY }}
              >
                Match your profile
              </p>
            </div>
          )}
        </div>
      </div>

      {/* controls: square search box, text tabs with red marker */}
      <div className="sw-fade mb-8 mt-8 flex flex-wrap items-center gap-6" style={{ animationDelay: "30ms" }}>
        <div className="w-full max-w-xs">
          <label className="sr-only" htmlFor="swiss-drive-search">
            Search drives
          </label>
          <input
            id="swiss-drive-search"
            type="search"
            placeholder="Search company or role…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full"
            style={{
              border: `2px solid ${INK}`,
              padding: "10px 12px",
              fontFamily: archivo,
              fontSize: 15,
              color: INK,
              background: "#FFFFFF",
              outline: "none",
            }}
          />
        </div>
        <div className="flex gap-6">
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
              className="flex items-center gap-2"
              style={{
                fontFamily: archivo,
                fontWeight: filter === key ? 900 : 500,
                fontSize: 15,
                color: filter === key ? INK : GREY,
                borderBottom: filter === key ? `3px solid ${RED}` : "3px solid transparent",
                paddingBottom: 4,
                cursor: "pointer",
                background: "none",
              }}
            >
              {filter === key && <Square />}
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="sw-fade" style={{ borderTop: `3px solid ${INK}`, paddingTop: 20 }}>
          <p style={{ fontFamily: archivo, fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em" }}>
            No drives here yet
          </p>
          <p className="mt-2 max-w-xl text-base" style={{ color: GREY, lineHeight: 1.55 }}>
            Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
          </p>
          <div className="mt-5">
            <Link
              href="/student/profile"
              className="inline-flex items-center gap-2"
              style={{
                background: RED,
                color: "#FFFFFF",
                fontFamily: archivo,
                fontWeight: 700,
                fontSize: 15,
                padding: "12px 22px",
              }}
            >
              Complete your profile <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {groups.closingSoon.length > 0 && (
            <section className="sw-fade" style={{ animationDelay: "60ms" }}>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="flex items-center gap-2">
                  <Square />
                  <h2 style={{ fontFamily: archivo, fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em" }}>
                    Closing soon
                  </h2>
                </span>
                <p className="text-sm" style={{ color: RED }}>
                  These won't wait. Apply today, polish tomorrow.
                </p>
              </div>
              <div className="mt-4">
                {tableHeader()}
                {groups.closingSoon.map((d, i) => driveRow(d, i, true))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="sw-fade" style={{ animationDelay: "90ms" }}>
              <h2 style={{ fontFamily: archivo, fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em" }}>
                Open for you
              </h2>
              <div className="mt-4">
                {tableHeader()}
                {groups.open.map((d, i) => driveRow(d, i, false))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details className="sw-fade" style={{ animationDelay: "120ms" }}>
              <summary className="cursor-pointer">
                <h2
                  className="inline"
                  style={{ fontFamily: archivo, fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em" }}
                >
                  Closed ({groups.closed.length})
                </h2>
              </summary>
              <div className="mt-4 opacity-70">
                {tableHeader()}
                {groups.closed.map((d, i) => driveRow(d, i, false))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
