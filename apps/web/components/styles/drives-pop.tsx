// pop style drives: tonal containers, chunky segmented pills, spring press
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

const C = {
  indigo: "#5B4DFF",
  indigoTint: "#E6E2FF",
  indigoDeep: "#3D2FB8",
  coral: "#FF6B4A",
  coralTint: "#FFE5DE",
  coralDeep: "#C23E22",
  teal: "#0E9F8A",
  tealTint: "#D8F3EE",
  tealDeep: "#076B5C",
  sunny: "#FFC531",
  sunnyTint: "#FFF3D6",
  ink: "#1B1830",
  muted: "#5E5980",
  warm: "#FFF8F2",
  white: "#FFFFFF",
};

const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const sora = "var(--font-sora), sans-serif";
const pub = "var(--font-public), sans-serif";
const mono = "var(--font-mono), monospace";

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

function SkillDotsPop({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          style={{
            width: 9, height: 9, borderRadius: 999,
            background: i < matched ? C.teal : "#D9D3F2", display: "inline-block",
          }}
        />
      ))}
      <span style={{ marginLeft: 6, fontSize: 12.5, color: C.muted, fontFamily: pub }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

export function DrivesPop(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveCard(d: DriveSummary, closing: boolean) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);
    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="pop-card pop-press block" style={{ textDecoration: "none" }}>
        <div
          style={{
            background: closing ? C.coralTint : C.white,
            borderRadius: 26, padding: "20px 22px", height: "100%",
            border: `2px solid ${closing ? C.coral : C.indigoTint}`,
          }}
        >
          <div className="flex items-start gap-4">
            <CompanyTile name={d.company.name} size={54} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 18, color: C.ink, lineHeight: 1.2 }}>{d.role_title}</p>
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                {d.company.name} · {d.title}
              </p>
            </div>
            {d.eligible ? (
              <span style={{ background: C.teal, color: "#FFFFFF", borderRadius: 999, padding: "7px 14px", fontFamily: sora, fontWeight: 700, fontSize: 12.5, whiteSpace: "nowrap" }}>
                ✓ Eligible
              </span>
            ) : (
              <span style={{ background: C.indigoTint, color: C.indigoDeep, borderRadius: 999, padding: "7px 14px", fontFamily: sora, fontWeight: 700, fontSize: 12.5, whiteSpace: "nowrap" }}>
                Not yet — see why
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center" style={{ gap: 14, marginTop: 14 }}>
            {d.package_min_lpa !== null && (
              <span style={{ fontFamily: sora, fontWeight: 800, fontSize: 17, color: closing ? C.coralDeep : C.indigoDeep }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span style={{ fontSize: 13, color: C.muted }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <SkillDotsPop matched={d.match.matched} total={d.match.total} />
          </div>

          <div
            className="flex flex-wrap items-center justify-between"
            style={{ gap: 10, marginTop: 16, paddingTop: 14, borderTop: `2px dashed ${closing ? "#F5B8A6" : C.indigoTint}` }}
          >
            <span style={{ fontSize: 12.5, color: C.muted, fontFamily: mono }}>
              {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </span>
            {!closed && (
              <span
                className="inline-flex items-center gap-2"
                style={{
                  background: urgent ? C.coral : hours !== null && hours <= 24 * 7 ? C.sunny : C.indigoTint,
                  color: urgent ? "#FFFFFF" : hours !== null && hours <= 24 * 7 ? "#6B4A00" : C.indigoDeep,
                  borderRadius: 999, padding: "6px 13px", fontFamily: mono, fontSize: 12, fontWeight: 700,
                }}
              >
                <span
                  aria-hidden
                  className={urgent || (hours !== null && hours <= 24 * 7) ? "pop-pulse" : undefined}
                  style={{ width: 7, height: 7, borderRadius: 999, background: "currentColor", display: "inline-block" }}
                />
                {urgent ? `${d.time_left} — don't wait` : d.time_left}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  const filters = [
    ["all", "All"],
    ["eligible", "Eligible for me"],
    ["closing", "Open"],
  ] as const;

  return (
    <div style={{ fontFamily: pub, color: C.ink }}>
      <style>{`
        @keyframes popIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes popPulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.5); opacity: .55; } }
        .pop-in { animation: popIn .55s ${SPRING} both; }
        .pop-in-1 { animation-delay: .06s; } .pop-in-2 { animation-delay: .12s; } .pop-in-3 { animation-delay: .18s; }
        .pop-pulse { animation: popPulse 1.4s ease-in-out infinite; }
        .pop-card { transition: transform .25s ${SPRING}; }
        .pop-card:hover { transform: scale(1.015) translateY(-2px); }
        .pop-press { transition: transform .15s ${SPRING}; }
        .pop-press:active { transform: scale(.96); }
        .pop-seg { transition: all .3s ${SPRING}; }
        @media (prefers-reduced-motion: reduce) { .pop-in, .pop-pulse { animation: none !important; } }
      `}</style>

      <div className="pop-in">
        <h1 style={{ fontFamily: sora, fontSize: 34, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1 }}>
          Company{" "}
          <span className="relative inline-block">
            drives
            <svg aria-hidden width="120" height="12" viewBox="0 0 120 12" style={{ position: "absolute", left: 0, bottom: -6, width: "100%" }}>
              <path d="M2 8 Q 30 2 60 7 T 118 6" fill="none" stroke={C.coral} strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 14 }}>
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </div>

      <div className="pop-in pop-in-1 flex flex-wrap items-center" style={{ gap: 14, marginTop: 20, marginBottom: 24 }}>
        <div style={{ width: "100%", maxWidth: 320 }}>
          <TextInput
            label="Search drives"
            isLabelHidden
            type="search"
            placeholder="Search company or role…"
            value={search}
            onChange={(value) => setSearch(value)}
          />
        </div>
        {/* m3 selection morphs: selected segment fills and widens */}
        <div className="flex" style={{ background: C.indigoTint, borderRadius: 999, padding: 4, gap: 4 }}>
          {filters.map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className="pop-seg pop-press"
                style={{
                  background: active ? C.indigo : "transparent",
                  color: active ? "#FFFFFF" : C.indigoDeep,
                  border: "none", cursor: "pointer",
                  borderRadius: 999,
                  padding: active ? "10px 24px" : "10px 16px",
                  fontFamily: sora, fontWeight: 700, fontSize: 13.5,
                  minHeight: 44,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div style={{ background: C.warm, borderRadius: 28, padding: "28px 26px", border: `2px dashed ${C.sunny}`, textAlign: "center" }}>
          <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 19 }}>No drives here yet</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55, maxWidth: 520, marginInline: "auto" }}>
            Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
          </p>
          <Link
            href="/student/profile"
            className="pop-press inline-flex items-center"
            style={{
              marginTop: 18, background: C.indigo, color: "#FFFFFF", borderRadius: 999,
              padding: "12px 24px", fontFamily: sora, fontWeight: 700, fontSize: 14,
              textDecoration: "none", boxShadow: "0 4px 0 #3D2FB8",
            }}
          >
            Complete your profile
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.closingSoon.length > 0 && (
            <section className="pop-in pop-in-2">
              <div className="flex flex-wrap items-baseline" style={{ gap: 12 }}>
                <h2 style={{ fontFamily: sora, fontSize: 22, fontWeight: 700, color: C.coralDeep }}>Closing soon</h2>
                <p style={{ fontSize: 14, color: C.muted }}>These won't wait. Apply today, polish tomorrow.</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2" style={{ marginTop: 16 }}>
                {groups.closingSoon.map((d) => driveCard(d, true))}
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="pop-in pop-in-3">
              <h2 style={{ fontFamily: sora, fontSize: 22, fontWeight: 700 }}>Open for you</h2>
              <div className="grid gap-4 md:grid-cols-2" style={{ marginTop: 16 }}>
                {groups.open.map((d) => driveCard(d, false))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer" style={{ fontFamily: sora, fontSize: 20, fontWeight: 700 }}>
                Closed ({groups.closed.length})
              </summary>
              <div className="grid gap-4 md:grid-cols-2" style={{ marginTop: 16, opacity: 0.65 }}>
                {groups.closed.map((d) => driveCard(d, false))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
