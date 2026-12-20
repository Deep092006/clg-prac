// y2k style drives: chrome header, candy edges, glossy mint pills
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { EmptyState } from "@/components/astryx-ui";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const INK = "#141B3D";
const MUTED = "#5E6B9E";
const BORDER = "#D8E1FF";
const MAGENTA = "#E879F9";
const CANDY = "linear-gradient(90deg, #2DD4BF, #38BDF8, #818CF8, #E879F9)";
const CHROME =
  "linear-gradient(180deg, #EAF0FF 0%, #A9BCEF 28%, #4E63A8 50%, #DCE6FF 52%, #6E84C4 74%, #C9D7FA 100%)";
const archivo = "var(--font-archivo), sans-serif";
const mono = "var(--font-mono), monospace";

const chromeText: React.CSSProperties = {
  backgroundImage: CHROME,
  backgroundSize: "100% 220%",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  filter: "drop-shadow(0 2px 0 rgba(90,110,200,0.35))",
  fontFamily: archivo,
  fontWeight: 900,
  fontStyle: "italic",
  letterSpacing: "-0.02em",
};

const card: React.CSSProperties = {
  background: "#FFFFFF",
  border: `1.5px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: "0 14px 34px rgba(79,110,220,0.10)",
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

// little 4-point sparkle, used sparingly
function Sparkle({ color, size = 16, style }: { color: string; size?: number; style?: React.CSSProperties }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="y2k-twinkle"
      style={{ position: "absolute", ...style }}
    >
      <path d="M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z" fill={color} />
    </svg>
  );
}

// glossy mint pill when eligible, soft lilac when not yet
function EligiblePill({ eligible, closed }: { eligible: boolean; closed: boolean }) {
  if (closed) {
    return (
      <span style={{ padding: "5px 13px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: MUTED, background: "#E6ECFF", border: "1.5px solid #C7D2FE", whiteSpace: "nowrap" }}>
        Closed
      </span>
    );
  }
  if (eligible) {
    return (
      <span
        style={{
          padding: "5px 13px",
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 700,
          color: "#065F46",
          backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0) 55%), linear-gradient(90deg, #A7F3D0, #6EE7B7)",
          border: "1px solid #6EE7B7",
          boxShadow: "0 6px 14px rgba(45,212,191,0.3), inset 0 1px 0 rgba(255,255,255,0.8)",
          whiteSpace: "nowrap",
        }}
      >
        ✓ Eligible
      </span>
    );
  }
  return (
    <span style={{ padding: "5px 13px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#7C3AED", background: "#F7E0FF", border: "1.5px solid #E9D5FF", whiteSpace: "nowrap" }}>
      Not yet — see why
    </span>
  );
}

// deadline chip: mono, candy border; urgent goes magenta
function CountdownChip({ drive }: { drive: DriveSummary }) {
  const hours = hoursLeft(drive.time_left);
  const urgent = hours !== null && hours < 48;
  const soon = hours !== null && hours <= 24 * 7;
  return (
    <span
      style={{
        fontFamily: mono,
        fontSize: 12,
        fontWeight: 600,
        padding: "5px 12px",
        borderRadius: 999,
        whiteSpace: "nowrap",
        color: urgent ? "#FFFFFF" : soon ? "#9333EA" : MUTED,
        background: urgent ? MAGENTA : "#F4F7FF",
        border: urgent ? "1px solid #E879F9" : "1.5px solid #C7D2FE",
        boxShadow: urgent ? "0 6px 16px rgba(232,121,249,0.4)" : "none",
      }}
    >
      {urgent ? `${drive.time_left} — don't wait` : drive.time_left}
    </span>
  );
}

export function DrivesY2k(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveCard(d: DriveSummary, closing = false) {
    const closed = isClosed(d);
    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
        <div className="pp-lift relative overflow-hidden p-5" style={card}>
          {/* candy top edge marks the closing-soon cards */}
          {closing && (
            <div aria-hidden style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: CANDY }} />
          )}
          <div className="flex items-start gap-4">
            <CompanyTile name={d.company.name} size={52} />
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold" style={{ color: INK }}>{d.role_title}</h3>
              <p className="text-sm" style={{ color: MUTED }}>
                {d.company.name} · {d.title}
              </p>
            </div>
            <EligiblePill eligible={d.eligible} closed={closed} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {d.package_min_lpa !== null && (
              <span style={{ ...chromeText, fontSize: 22, lineHeight: 1 }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span className="text-sm" style={{ color: MUTED }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <SkillDots matched={d.match.matched} total={d.match.total} />
          </div>

          <div
            className="mt-4 flex items-center justify-between gap-2 pt-3"
            style={{ borderTop: `1.5px solid ${BORDER}` }}
          >
            <span className="text-sm" style={{ color: MUTED }}>
              {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </span>
            {!closed && <CountdownChip drive={d} />}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div className="relative">
      <style>{`
        @keyframes y2kTwinkle { 0%, 100% { transform: scale(0.7) rotate(0deg); opacity: 0.55; } 50% { transform: scale(1.15) rotate(20deg); opacity: 1; } }
        @keyframes y2kShine { 0% { background-position: 0% 0%; } 50% { background-position: 0% 100%; } 100% { background-position: 0% 0%; } }
        .y2k-twinkle { animation: y2kTwinkle 2.4s ease-in-out infinite; }
        .y2k-shine { animation: y2kShine 7s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .y2k-twinkle, .y2k-shine { animation: none !important; }
        }
      `}</style>

      {/* soft candy blobs behind everything */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
        <div style={{ position: "absolute", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(232,121,249,0.16), transparent 65%)", top: -140, left: -100 }} />
        <div style={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle, rgba(56,189,248,0.18), transparent 65%)", top: 200, right: -120 }} />
      </div>

      <div className="relative" style={{ zIndex: 1 }}>
        <div className="pp-rise relative">
          <Sparkle color={MAGENTA} size={17} style={{ top: 6, right: 24 }} />
          <Sparkle color="#38BDF8" size={11} style={{ top: 38, right: 84, animationDelay: "0.9s" }} />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="y2k-shine" style={{ ...chromeText, fontSize: "clamp(40px, 6vw, 64px)", lineHeight: 1 }}>
              DRIVES
            </h1>
            {eligibleCount > 0 && (
              <span style={{ ...chromeText, fontSize: 40, lineHeight: 1 }}>{eligibleCount}</span>
            )}
          </div>
          <p className="mt-2 text-sm" style={{ color: MUTED }}>
            {eligibleCount > 0
              ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
        </div>

        {/* controls: search + glossy filter pills */}
        <div className="pp-rise pp-rise-1 mb-6 mt-5 flex flex-wrap items-center gap-3">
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
                  style={{
                    padding: "9px 18px",
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    color: active ? "#FFFFFF" : "#9333EA",
                    backgroundImage: active
                      ? `linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 48%, rgba(255,255,255,0) 52%), ${CANDY}`
                      : "none",
                    backgroundColor: active ? "transparent" : "#FFFFFF",
                    border: active ? "1px solid rgba(255,255,255,0.65)" : "1.5px solid #C7D2FE",
                    boxShadow: active ? "0 8px 20px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.7)" : "0 4px 12px rgba(79,110,220,0.08)",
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
          <EmptyState
            title="No drives here yet"
            hint="Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you."
            actionLabel="Complete your profile"
            actionHref="/student/profile"
          />
        ) : (
          <div className="space-y-8">
            {groups.closingSoon.length > 0 && (
              <section className="pp-rise pp-rise-2 relative overflow-hidden rounded-3xl p-4 sm:p-5" style={{ background: "#F7E0FF", border: "1.5px solid #F0ABFC" }}>
                <div aria-hidden style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: CANDY }} />
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="text-lg font-bold" style={{ color: INK }}>Closing soon</h2>
                  <p className="text-sm" style={{ color: "#9333EA" }}>
                    These won't wait. Apply today, polish tomorrow.
                  </p>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {groups.closingSoon.map((d) => driveCard(d, true))}
                </div>
              </section>
            )}

            {groups.open.length > 0 && (
              <section className="pp-rise pp-rise-3">
                <h2 className="text-lg font-bold" style={{ color: INK }}>Open for you</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {groups.open.map((d) => driveCard(d))}
                </div>
              </section>
            )}

            {groups.closed.length > 0 && (
              <details>
                <summary className="cursor-pointer">
                  <h2 className="inline text-lg font-bold" style={{ color: INK }}>Closed ({groups.closed.length})</h2>
                </summary>
                <div className="mt-4 grid gap-4 opacity-70 md:grid-cols-2">
                  {groups.closed.map((d) => driveCard(d))}
                </div>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
