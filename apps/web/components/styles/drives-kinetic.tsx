// kinetic style drives: poster rows, giant words, loud countdown stamps
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const ANTON = "var(--font-anton), sans-serif";
const ARCHIVO = "var(--font-archivo), sans-serif";
const MONO = "var(--font-mono), monospace";
const INK = "#111110";
const ACCENT = "#FF4D00";
const MUTED = "#6B6B66";
const LINE = "#E4E3DA";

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

export function DrivesKinetic(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  // one poster row per drive
  function driveRow(d: DriveSummary, index: number) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="kin-row block" style={{ borderTop: `2px solid ${INK}`, padding: "22px 0" }}>
        <div className="flex flex-wrap items-start gap-5">
          <span className="kin-outline" style={{ fontFamily: ANTON, fontSize: 46, lineHeight: 1, minWidth: 66 }}>
            {String(index + 1).padStart(2, "0")}
          </span>
          <CompanyTile name={d.company.name} size={54} />
          <div className="min-w-[240px] flex-1">
            <p style={{ fontFamily: ANTON, fontSize: 28, textTransform: "uppercase", color: INK, lineHeight: 1.02 }}>
              {d.company.name}
            </p>
            <p style={{ fontFamily: ARCHIVO, fontSize: 14.5, color: "#3D3D39", marginTop: 4 }}>
              {d.role_title} · {d.title}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
              <SkillDots matched={d.match.matched} total={d.match.total} />
              <span style={{ fontFamily: ARCHIVO, fontSize: 13.5, color: MUTED }}>
                {d.work_mode}
                {d.location ? ` · ${d.location}` : ""}
              </span>
              <span style={{ fontFamily: MONO, fontSize: 12.5, color: MUTED }}>
                {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
              </span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            {d.package_min_lpa !== null && (
              <p style={{ fontFamily: ANTON, fontSize: 32, lineHeight: 1, color: INK }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </p>
            )}
            <p
              style={{
                fontFamily: ANTON, fontSize: 15, letterSpacing: "0.06em", textTransform: "uppercase",
                color: d.eligible ? ACCENT : "#C9C8BE", marginTop: 6,
              }}
            >
              {closed ? "Closed" : d.eligible ? "Eligible ✓" : "Not yet"}
            </p>
            {!closed && (
              <span
                style={{
                  display: "inline-block", transform: "rotate(-2deg)", marginTop: 8,
                  fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
                  padding: "5px 10px",
                  border: `2px solid ${urgent ? ACCENT : INK}`,
                  color: urgent ? "#FFFFFF" : INK,
                  background: urgent ? ACCENT : "transparent",
                  whiteSpace: "nowrap",
                }}
              >
                {urgent ? `${d.time_left} — go` : d.time_left}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div>
      <style>{`
        .kin-outline { color: transparent; -webkit-text-stroke: 2px ${INK}; }
        .kin-marquee { display: flex; width: max-content; animation: kinScroll 22s linear infinite; }
        @keyframes kinScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .kin-row { position: relative; transition: transform 0.25s cubic-bezier(0.22,1,0.36,1); }
        .kin-row::after { content: ""; position: absolute; left: 0; bottom: -2px; height: 4px; width: 100%; background: ${ACCENT}; transform: scaleX(0); transform-origin: left; transition: transform 0.3s cubic-bezier(0.22,1,0.36,1); }
        .kin-row:hover { transform: translateX(8px); }
        .kin-row:hover::after { transform: scaleX(1); }
        .kin-tab { position: relative; background: none; border: none; cursor: pointer; padding: 6px 2px; }
        .kin-tab::after { content: ""; position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: ${ACCENT}; transform: scaleX(0); transform-origin: left; transition: transform 0.25s cubic-bezier(0.22,1,0.36,1); }
        .kin-tab[data-active="true"]::after { transform: scaleX(1); }
        @media (prefers-reduced-motion: reduce) {
          .kin-marquee { animation: none; }
          .kin-row, .kin-row::after, .kin-tab::after { transition: none; }
        }
      `}</style>

      {/* giant header */}
      <div className="pp-rise" style={{ borderTop: `4px solid ${INK}`, paddingTop: 24 }}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h1 style={{ fontFamily: ANTON, fontSize: "clamp(56px, 10vw, 116px)", lineHeight: 0.9, textTransform: "uppercase", color: INK }}>
            Drives<span style={{ color: ACCENT }}>.</span>
          </h1>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontFamily: ANTON, fontSize: "clamp(48px, 6vw, 76px)", lineHeight: 0.9, color: ACCENT }}>
              {eligibleCount}
            </p>
            <p style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: MUTED, marginTop: 4 }}>
              Match your profile
            </p>
          </div>
        </div>
        <p style={{ fontFamily: ARCHIVO, fontSize: 16, color: "#3D3D39", marginTop: 14, maxWidth: 640 }}>
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </div>

      {/* marquee ticker */}
      <div aria-hidden style={{ background: INK, overflow: "hidden", marginTop: 28, padding: "9px 0", transform: "rotate(-0.6deg) scale(1.01)" }}>
        <div className="kin-marquee">
          {[0, 1].map((half) => (
            <span key={half} style={{ fontFamily: ANTON, fontSize: 20, letterSpacing: "0.04em", color: "#FAFAF7", whiteSpace: "nowrap", paddingRight: 12 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i}>
                  DEADLINES DON'T WAIT <span style={{ color: ACCENT }}>•</span> APPLY TODAY <span style={{ color: ACCENT }}>•</span> POLISH TOMORROW <span style={{ color: ACCENT }}>•</span>{" "}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* controls */}
      <div className="pp-rise pp-rise-1 mt-8 flex flex-wrap items-center gap-6">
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
        <div className="flex gap-5">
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
              className="kin-tab"
              data-active={filter === key}
              onClick={() => setFilter(key)}
              style={{
                fontFamily: ARCHIVO, fontWeight: 800, fontSize: 14,
                letterSpacing: "0.06em", textTransform: "uppercase",
                color: filter === key ? INK : MUTED,
                minHeight: 44,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="pp-rise pp-rise-2" style={{ borderTop: `2px solid ${INK}`, marginTop: 32, paddingTop: 28 }}>
          <p style={{ fontFamily: ANTON, fontSize: 40, textTransform: "uppercase", color: INK, lineHeight: 1 }}>
            No drives here <span style={{ color: ACCENT }}>yet.</span>
          </p>
          <p style={{ fontFamily: ARCHIVO, fontSize: 15.5, color: MUTED, marginTop: 10, maxWidth: 560, lineHeight: 1.55 }}>
            Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
          </p>
          <div style={{ marginTop: 18 }}>
            <Link
              href="/student/profile"
              style={{
                display: "inline-block", background: ACCENT, color: "#FFFFFF",
                fontFamily: ARCHIVO, fontWeight: 800, fontSize: 14,
                letterSpacing: "0.06em", textTransform: "uppercase", padding: "13px 20px",
              }}
            >
              Complete your profile
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 8 }}>
          {groups.closingSoon.length > 0 && (
            <section className="pp-rise pp-rise-2" style={{ marginTop: 36 }}>
              <div className="flex flex-wrap items-baseline gap-4">
                <h2 style={{ fontFamily: ANTON, fontSize: 40, textTransform: "uppercase", color: ACCENT, lineHeight: 1 }}>
                  Closing soon
                </h2>
                <p style={{ fontFamily: ARCHIVO, fontSize: 14.5, color: MUTED }}>
                  These won't wait. Apply today, polish tomorrow.
                </p>
              </div>
              <div style={{ marginTop: 10 }}>
                {groups.closingSoon.map((d, i) => driveRow(d, i))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="pp-rise pp-rise-3" style={{ marginTop: 44 }}>
              <h2 style={{ fontFamily: ANTON, fontSize: 40, textTransform: "uppercase", color: INK, lineHeight: 1 }}>
                Open for you
              </h2>
              <div style={{ marginTop: 10 }}>
                {groups.open.map((d, i) => driveRow(d, i))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details style={{ marginTop: 44 }}>
              <summary className="cursor-pointer">
                <span style={{ fontFamily: ANTON, fontSize: 28, textTransform: "uppercase", color: MUTED }}>
                  Closed ({groups.closed.length})
                </span>
              </summary>
              <div className="opacity-60" style={{ marginTop: 10 }}>
                {groups.closed.map((d, i) => driveRow(d, i))}
              </div>
            </details>
          )}
        </div>
      )}

      <div style={{ borderTop: `2px solid ${INK}`, marginTop: 40, paddingTop: 16 }}>
        <p style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>
          {visibleCount} drive{visibleCount === 1 ? "" : "s"} shown · deadlines in IST
        </p>
      </div>
    </div>
  );
}
