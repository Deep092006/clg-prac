// brutal style drives: poster cards, sticker countdowns, chunky chips
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile } from "@/components/vibe";
import { DrivesViewProps } from "./types";

// flat block colors, no softness anywhere
const INK = "#111111";
const ACCENT = "#FF4911";
const SUNNY = "#FFC900";
const SKY = "#4D9FFF";
const MINT = "#3DD68C";

const archivo = "var(--font-archivo), sans-serif";
const mono = "var(--font-mono), monospace";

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

// little star burst, pure decoration
function Burst({ color = ACCENT, size = 30 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden style={{ flexShrink: 0 }}>
      <path
        d="M20 0 L24 14 L38 8 L28 18 L40 20 L28 23 L37 33 L24 27 L20 40 L16 27 L3 33 L12 23 L0 20 L12 18 L2 8 L16 14 Z"
        fill={color}
        stroke={INK}
        strokeWidth="1.6"
      />
    </svg>
  );
}

// rotated sticker badge with ink border
function Sticker({
  label,
  bg,
  color = INK,
  rotate = -3,
}: {
  label: string;
  bg: string;
  color?: string;
  rotate?: number;
}) {
  return (
    <span
      style={{
        display: "inline-block",
        background: bg,
        color,
        border: `2px solid ${INK}`,
        borderRadius: 3,
        padding: "3px 9px",
        fontFamily: mono,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        transform: `rotate(${rotate}deg)`,
        boxShadow: `3px 3px 0 ${INK}`,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

// skill match as chunky square blocks
function SkillBlocks({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`${matched} of ${total} listed skills`}
    >
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          style={{
            width: 11,
            height: 11,
            border: `2px solid ${INK}`,
            background: i < matched ? MINT : "#FFFFFF",
          }}
        />
      ))}
      <span style={{ marginLeft: 6, fontFamily: mono, fontSize: 12 }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

// company tile wrapped in an ink frame so it matches the blocks
function FramedTile({ name, size = 52 }: { name: string; size?: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        lineHeight: 0,
        border: `2.5px solid ${INK}`,
        borderRadius: 4,
        boxShadow: `3px 3px 0 ${INK}`,
        background: INK,
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <CompanyTile name={name} size={size} />
    </span>
  );
}

export function DrivesBrutal(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveCard(d: DriveSummary, closingSoon = false) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="br-cardlink">
        <div
          style={{
            background: closingSoon ? "#FFDFD2" : "#FFFFFF",
            border: `2.5px solid ${INK}`,
            borderRadius: 4,
            boxShadow: `6px 6px 0 ${INK}`,
            padding: "20px 22px",
            position: "relative",
            height: "100%",
          }}
        >
          {/* countdown sticker, loudest thing on the card */}
          {!closed && (
            <span style={{ position: "absolute", top: -13, right: 16 }}>
              <Sticker
                label={urgent ? `${d.time_left} — don't wait` : d.time_left}
                bg={urgent ? ACCENT : closingSoon ? SUNNY : SKY}
                color={urgent ? "#FFFFFF" : INK}
                rotate={-3}
              />
            </span>
          )}

          <div className="flex items-start gap-4">
            <FramedTile name={d.company.name} />
            <div className="min-w-0 flex-1">
              <h3
                style={{
                  fontFamily: archivo,
                  fontWeight: 900,
                  fontSize: 20,
                  lineHeight: 1.15,
                  textTransform: "uppercase",
                }}
              >
                {d.role_title}
              </h3>
              <div style={{ fontFamily: mono, fontSize: 12, marginTop: 4 }}>
                {d.company.name} · {d.title}
              </div>
            </div>
          </div>

          {/* package + eligibility row */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {d.package_min_lpa !== null && (
              <span
                style={{
                  fontFamily: archivo,
                  fontWeight: 900,
                  fontSize: 24,
                  background: SUNNY,
                  border: `2px solid ${INK}`,
                  borderRadius: 3,
                  padding: "1px 10px",
                  boxShadow: `3px 3px 0 ${INK}`,
                }}
              >
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span
              style={{
                fontFamily: mono,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                background: closed ? "#FFFFFF" : d.eligible ? MINT : "#FFFFFF",
                border: `2px solid ${INK}`,
                borderRadius: 3,
                padding: "4px 10px",
                boxShadow: `3px 3px 0 ${INK}`,
              }}
            >
              {closed ? "Closed" : d.eligible ? "Eligible ✓" : "Not yet"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span
              style={{
                fontFamily: mono,
                fontSize: 11,
                textTransform: "uppercase",
                border: `2px solid ${INK}`,
                borderRadius: 3,
                padding: "2px 8px",
                background: "#FFFFFF",
              }}
            >
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <SkillBlocks matched={d.match.matched} total={d.match.total} />
          </div>

          <div
            className="mt-4 flex items-center justify-between gap-2"
            style={{ borderTop: `2.5px solid ${INK}`, paddingTop: 12 }}
          >
            <span style={{ fontFamily: mono, fontSize: 12 }}>
              {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </span>
            <span
              aria-hidden
              style={{ fontFamily: archivo, fontWeight: 900, fontSize: 18 }}
            >
              →
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div style={{ color: INK }}>
      <style>{`
        .br-pop { animation: brPop .18s cubic-bezier(.2,1.4,.4,1) both; }
        @keyframes brPop {
          from { opacity: 0; transform: translateY(10px) rotate(-1deg); }
          to { opacity: 1; transform: translateY(0) rotate(0deg); }
        }
        .br-btn {
          display: inline-flex; align-items: center; gap: 8px;
          border: 2.5px solid ${INK}; border-radius: 4px;
          box-shadow: 4px 4px 0 ${INK};
          font-family: ${archivo}; font-weight: 800; font-size: 13px;
          padding: 8px 16px; cursor: pointer; text-decoration: none;
          transition: transform .12s steps(2), box-shadow .12s steps(2);
        }
        .br-btn:hover { transform: translate(-2px,-2px); box-shadow: 6px 6px 0 ${INK}; }
        .br-btn:active { transform: translate(4px,4px); box-shadow: 0 0 0 ${INK}; }
        .br-cardlink { display: block; height: 100%; transition: transform .12s steps(2); }
        .br-cardlink:hover { transform: translate(-2px,-2px); }
        .br-cardlink:hover > div { box-shadow: 8px 8px 0 ${INK} !important; }
        .br-search {
          width: 100%; max-width: 320px;
          border: 2.5px solid ${INK}; border-radius: 4px;
          box-shadow: 4px 4px 0 ${INK};
          background: #FFFFFF; color: ${INK};
          font-family: ${mono}; font-size: 13px;
          padding: 10px 14px; outline: none;
        }
        .br-search:focus { box-shadow: 6px 6px 0 ${INK}; transform: translate(-1px,-1px); }
        @media (prefers-reduced-motion: reduce) {
          .br-pop { animation: none; }
          .br-btn, .br-cardlink, .br-search { transition: none; }
        }
      `}</style>

      {/* header: poster title + match sticker */}
      <div className="br-pop flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: "clamp(30px, 4vw, 40px)",
                lineHeight: 1.05,
                textTransform: "uppercase",
              }}
            >
              Company drives
            </h1>
            <Burst color={SUNNY} size={32} />
          </div>
          <p style={{ marginTop: 10, maxWidth: 560, fontSize: 15, lineHeight: 1.55 }}>
            {eligibleCount > 0
              ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
        </div>
        {eligibleCount > 0 && (
          <div
            style={{
              background: SUNNY,
              border: `2.5px solid ${INK}`,
              borderRadius: 4,
              boxShadow: `5px 5px 0 ${INK}`,
              padding: "10px 18px",
              textAlign: "center",
              transform: "rotate(2deg)",
            }}
          >
            <div style={{ fontFamily: archivo, fontWeight: 900, fontSize: 34, lineHeight: 1 }}>
              {eligibleCount}
            </div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginTop: 3,
              }}
            >
              match you
            </div>
          </div>
        )}
      </div>

      {/* search + chunky filter buttons */}
      <div className="br-pop mb-8 mt-6 flex flex-wrap items-center gap-4" style={{ animationDelay: "0.05s" }}>
        <input
          className="br-search"
          type="search"
          aria-label="Search drives"
          placeholder="Search company or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-3">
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
              className="br-btn"
              style={{
                background: filter === key ? INK : "#FFFFFF",
                color: filter === key ? "#FFF6E9" : INK,
                textTransform: "uppercase",
              }}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div
          className="br-pop"
          style={{
            background: "#FFFFFF",
            border: `2.5px solid ${INK}`,
            borderRadius: 4,
            boxShadow: `6px 6px 0 ${INK}`,
            padding: "26px 28px",
            maxWidth: 560,
          }}
        >
          <div className="flex items-center gap-3">
            <h2
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: 22,
                textTransform: "uppercase",
              }}
            >
              No drives here yet
            </h2>
            <Burst color={SKY} size={26} />
          </div>
          <p style={{ marginTop: 10, fontSize: 14, lineHeight: 1.6 }}>
            Try a different filter. New drives appear the moment your placement cell publishes
            them — and your profile decides which ones match you.
          </p>
          <div style={{ marginTop: 16 }}>
            <Link
              href="/student/profile"
              className="br-btn"
              style={{ background: ACCENT, color: "#FFFFFF", textTransform: "uppercase" }}
            >
              Complete your profile →
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {groups.closingSoon.length > 0 && (
            <section className="br-pop" style={{ animationDelay: "0.1s" }}>
              <div className="flex flex-wrap items-center gap-3">
                <h2
                  style={{
                    fontFamily: archivo,
                    fontWeight: 900,
                    fontSize: 24,
                    textTransform: "uppercase",
                    background: ACCENT,
                    color: "#FFFFFF",
                    border: `2.5px solid ${INK}`,
                    borderRadius: 4,
                    boxShadow: `4px 4px 0 ${INK}`,
                    padding: "4px 14px",
                  }}
                >
                  Closing soon
                </h2>
                <Sticker label="Don't sleep" bg={SUNNY} rotate={-3} />
                <span style={{ fontFamily: mono, fontSize: 12 }}>
                  These won't wait. Apply today, polish tomorrow.
                </span>
              </div>
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {groups.closingSoon.map((d) => driveCard(d, true))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="br-pop" style={{ animationDelay: "0.15s" }}>
              <h2
                style={{
                  fontFamily: archivo,
                  fontWeight: 900,
                  fontSize: 24,
                  textTransform: "uppercase",
                }}
              >
                Open for you
              </h2>
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {groups.open.map((d) => driveCard(d))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                <span
                  style={{
                    fontFamily: archivo,
                    fontWeight: 900,
                    fontSize: 20,
                    textTransform: "uppercase",
                  }}
                >
                  Closed ({groups.closed.length})
                </span>
              </summary>
              <div className="mt-6 grid gap-6 opacity-70 md:grid-cols-2">
                {groups.closed.map((d) => driveCard(d))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
