// glass style drives: frosted drive cards floating over the sky
"use client";

import Link from "next/link";
import { CSSProperties } from "react";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const INK = "#10233B";
const MUTED = "#5B728C";
const BLUE = "#0071E3";
const mono = "var(--font-mono), monospace";

// the liquid glass recipe, same as the glass home
const glass: CSSProperties = {
  background: "rgba(255,255,255,0.55)",
  backdropFilter: "blur(18px) saturate(160%)",
  WebkitBackdropFilter: "blur(18px) saturate(160%)",
  border: "1px solid rgba(255,255,255,0.7)",
  borderRadius: 24,
  boxShadow: "0 20px 50px rgba(16,35,59,0.12), inset 0 1px 0 rgba(255,255,255,0.8)",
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

// blurred color blobs drifting behind everything: the living sky
function Sky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 32 }}>
      <div className="glass-drift" style={{ position: "absolute", width: 540, height: 540, left: -160, top: -200, borderRadius: "50%", background: "radial-gradient(circle, #BFE0FF 0%, rgba(191,224,255,0) 70%)", filter: "blur(60px)" }} />
      <div className="glass-drift" style={{ position: "absolute", width: 440, height: 440, right: -100, top: -40, borderRadius: "50%", background: "radial-gradient(circle, #FFE3C9 0%, rgba(255,227,201,0) 70%)", filter: "blur(60px)", animationDelay: "-7s" }} />
      <div className="glass-drift" style={{ position: "absolute", width: 500, height: 500, left: "24%", bottom: -300, borderRadius: "50%", background: "radial-gradient(circle, #D6F5E3 0%, rgba(214,245,227,0) 70%)", filter: "blur(60px)", animationDelay: "-13s" }} />
      <div className="glass-drift" style={{ position: "absolute", width: 360, height: 360, right: "16%", bottom: -120, borderRadius: "50%", background: "radial-gradient(circle, #E4DEFF 0%, rgba(228,222,255,0) 70%)", filter: "blur(60px)", animationDelay: "-4s" }} />
    </div>
  );
}

// frosted eligibility chip: mint when you clear the bar, lavender-grey when not yet
function EligibleChip({ eligible }: { eligible: boolean }) {
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-xs font-bold"
      style={{
        color: eligible ? "#14703A" : "#5A4E8C",
        background: eligible ? "rgba(214,245,227,0.85)" : "rgba(228,222,255,0.7)",
        border: "1px solid rgba(255,255,255,0.8)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      {eligible ? "✓ Eligible" : "Not yet — see why"}
    </span>
  );
}

// countdown in mono inside a frosted chip; warm red under 48 hours
function CountdownChip({ drive }: { drive: DriveSummary }) {
  const hours = hoursLeft(drive.time_left);
  const urgent = hours !== null && hours < 48;
  const soon = hours !== null && hours <= 24 * 7;
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-xs font-bold"
      style={{
        fontFamily: mono,
        color: urgent ? "#C2261B" : soon ? "#9A5B00" : MUTED,
        background: urgent ? "rgba(255,220,214,0.8)" : soon ? "rgba(255,240,204,0.85)" : "rgba(255,255,255,0.6)",
        border: "1px solid rgba(255,255,255,0.8)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      {urgent ? `${drive.time_left} — don't wait` : drive.time_left}
    </span>
  );
}

export function DrivesGlass(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveCard(d: DriveSummary, closingSoon = false) {
    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="glass-lift block"
        style={{
          ...glass,
          padding: "20px 22px",
          // closing-soon cards carry a warm peach glow on the rim
          ...(closingSoon
            ? {
                border: "1px solid rgba(255,180,120,0.85)",
                boxShadow: "0 20px 50px rgba(255,150,80,0.22), 0 0 0 4px rgba(255,190,130,0.18), inset 0 1px 0 rgba(255,255,255,0.85)",
              }
            : {}),
        }}
      >
        <div className="flex items-start gap-4">
          <CompanyTile name={d.company.name} size={52} />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold" style={{ color: INK }}>
              {d.role_title}
            </h3>
            <p className="text-sm" style={{ color: MUTED }}>
              {d.company.name} · {d.title}
            </p>
          </div>
          <EligibleChip eligible={d.eligible} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {d.package_min_lpa !== null && (
            <span className="text-base font-bold" style={{ color: BLUE }}>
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
          style={{ borderTop: "1px solid rgba(255,255,255,0.65)" }}
        >
          <span className="text-sm" style={{ color: MUTED }}>
            {isClosed(d) ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
          </span>
          {!isClosed(d) && <CountdownChip drive={d} />}
        </div>
      </Link>
    );
  }

  return (
    <div className="relative" style={{ color: INK }}>
      <style>{`
        @keyframes glassDrift { 0% { transform: translate(0,0) scale(1); } 50% { transform: translate(26px,-18px) scale(1.06); } 100% { transform: translate(-18px,14px) scale(0.97); } }
        .glass-drift { animation: glassDrift 20s ease-in-out infinite alternate; }
        .glass-lift { transition: transform .25s ease, box-shadow .25s ease; }
        .glass-lift:hover { transform: translateY(-3px); box-shadow: 0 28px 60px rgba(16,35,59,0.18), inset 0 1px 0 rgba(255,255,255,0.85); }
        @media (prefers-reduced-motion: reduce) { .glass-drift { animation: none !important; } .glass-lift { transition: none; } }
      `}</style>
      <Sky />

      <div className="relative">
        <div className="pp-rise">
          <h1 className="text-3xl font-bold">Company drives</h1>
          <p className="mt-1 text-sm" style={{ color: MUTED }}>
            {eligibleCount > 0
              ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
        </div>

        {/* controls sit in their own glass tray */}
        <div className="pp-rise pp-rise-1 mb-6 mt-5 flex flex-wrap items-center gap-3" style={{ ...glass, borderRadius: 22, padding: "12px 16px" }}>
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
                  className="rounded-full text-sm font-semibold"
                  style={{
                    padding: "8px 16px",
                    minHeight: 40,
                    cursor: "pointer",
                    color: active ? "#FFFFFF" : INK,
                    background: active
                      ? "linear-gradient(145deg, #2E8BFF, #0071E3)"
                      : "rgba(255,255,255,0.5)",
                    border: active ? "1px solid rgba(255,255,255,0.5)" : "1px solid rgba(255,255,255,0.75)",
                    boxShadow: active
                      ? "0 10px 22px rgba(0,113,227,0.32), inset 0 1px 0 rgba(255,255,255,0.45)"
                      : "inset 0 1px 0 rgba(255,255,255,0.8)",
                    backdropFilter: "blur(10px)",
                    WebkitBackdropFilter: "blur(10px)",
                    transition: "background .2s ease, color .2s ease",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleCount === 0 ? (
          <div className="pp-rise pp-rise-2" style={{ ...glass, padding: "28px 26px", textAlign: "center" }}>
            <p className="text-lg font-bold">No drives here yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: MUTED }}>
              Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
            </p>
            <Link
              href="/student/profile"
              className="glass-lift mt-5 inline-flex rounded-full"
              style={{
                background: "linear-gradient(145deg, #2E8BFF, #0071E3)",
                color: "#FFFFFF",
                fontWeight: 650,
                fontSize: 14,
                padding: "11px 22px",
                boxShadow: "0 14px 30px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              Complete your profile
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {groups.closingSoon.length > 0 && (
              <section className="pp-rise pp-rise-2">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="text-xl font-bold">Closing soon</h2>
                  <span className="text-sm font-semibold" style={{ color: "#C2510A" }}>
                    These won't wait. Apply today, polish tomorrow.
                  </span>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {groups.closingSoon.map((d) => driveCard(d, true))}
                </div>
              </section>
            )}

            {groups.open.length > 0 && (
              <section className="pp-rise pp-rise-3">
                <h2 className="text-xl font-bold">Open for you</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {groups.open.map((d) => driveCard(d))}
                </div>
              </section>
            )}

            {groups.closed.length > 0 && (
              <details>
                <summary className="cursor-pointer">
                  <span className="text-xl font-bold">Closed ({groups.closed.length})</span>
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
