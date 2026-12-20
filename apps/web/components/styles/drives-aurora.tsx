// aurora style drives: glass cards floating over the night sky
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

// night glass panel recipe shared by every card on this page
const glass = {
  background: "rgba(13,20,32,0.72)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
  border: "1px solid rgba(148,180,255,0.14)",
  borderRadius: 20,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 18px 44px rgba(0,0,0,0.38)",
} as const;

const ink = "#EDF4FF";
const muted = "#93A7C4";
const teal = "#5EEAD4";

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

// mono countdown chip, glow colour follows urgency
function CountdownChip({ drive }: { drive: DriveSummary }) {
  const hours = hoursLeft(drive.time_left);
  const urgent = hours !== null && hours < 48;
  const soon = hours !== null && hours <= 24 * 7;
  const tone = urgent
    ? { color: "#FDA4AF", border: "rgba(253,164,175,0.45)", glow: "0 0 14px rgba(244,114,182,0.3)" }
    : soon
      ? { color: "#C4B5FD", border: "rgba(167,139,250,0.4)", glow: "0 0 14px rgba(139,92,246,0.25)" }
      : { color: teal, border: "rgba(94,234,212,0.35)", glow: "0 0 14px rgba(45,212,191,0.2)" };
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-xs"
      style={{
        fontFamily: "var(--font-mono)",
        color: tone.color,
        border: `1px solid ${tone.border}`,
        background: "rgba(13,20,32,0.6)",
        boxShadow: tone.glow,
      }}
    >
      {urgent ? `${drive.time_left} — don't wait` : drive.time_left}
    </span>
  );
}

// eligibility as a glowing chip
function EligibilityChip({ drive }: { drive: DriveSummary }) {
  if (isClosed(drive)) {
    return (
      <span className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold" style={{ color: muted, border: "1px solid rgba(148,180,255,0.25)" }}>
        Closed
      </span>
    );
  }
  if (drive.eligible) {
    return (
      <span
        className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
        style={{ color: teal, border: "1px solid rgba(94,234,212,0.45)", background: "rgba(18,59,54,0.55)", boxShadow: "0 0 14px rgba(45,212,191,0.3)" }}
      >
        ✓ Eligible
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold" style={{ color: "#C4B5FD", border: "1px solid rgba(167,139,250,0.35)", background: "rgba(46,32,84,0.4)" }}>
      Not yet — see why
    </span>
  );
}

export function DrivesAurora(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;
  const visible = { length: visibleCount };

  function driveCard(d: DriveSummary, closing = false) {
    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
        <div
          className="aurora-card h-full p-5"
          style={{
            ...glass,
            ...(closing
              ? { border: "1px solid rgba(253,164,175,0.35)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 0 28px rgba(244,114,182,0.14), 0 18px 44px rgba(0,0,0,0.38)" }
              : {}),
          }}
        >
          <div className="flex items-start gap-4">
            <CompanyTile name={d.company.name} size={52} />
            <div className="min-w-0 flex-1">
              <h3 style={{ fontSize: 18, fontWeight: 650, color: ink }}>{d.role_title}</h3>
              <p className="text-sm" style={{ color: muted }}>
                {d.company.name} · {d.title}
              </p>
            </div>
            <EligibilityChip drive={d} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {d.package_min_lpa !== null && (
              <span style={{ fontSize: 16, fontWeight: 700, color: teal }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span className="text-sm" style={{ color: muted }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <SkillDots matched={d.match.matched} total={d.match.total} />
          </div>

          <div
            className="mt-4 flex items-center justify-between gap-2 border-t pt-3"
            style={{ borderColor: "rgba(148,180,255,0.14)" }}
          >
            <span className="text-sm" style={{ color: muted }}>
              {isClosed(d) ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </span>
            {!isClosed(d) && <CountdownChip drive={d} />}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div className="relative" style={{ fontFamily: "var(--font-outfit)", color: ink }}>
      <style>{`
        @keyframes auroraDrift {
          from { transform: translate3d(0,0,0) scale(1); }
          to { transform: translate3d(36px,-24px,0) scale(1.12); }
        }
        .aurora-blob { animation: auroraDrift 24s ease-in-out infinite alternate; }
        .aurora-card { transition: border-color .25s ease, box-shadow .25s ease, transform .25s ease; }
        .aurora-card:hover { border-color: rgba(94,234,212,0.45); box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 0 26px rgba(45,212,191,0.16); transform: translateY(-2px); }
        @media (prefers-reduced-motion: reduce) {
          .aurora-blob { animation: none; }
          .aurora-card { transition: none; }
          .aurora-card:hover { transform: none; }
        }
      `}</style>

      {/* northern lights drifting behind everything */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 24 }}>
        <div className="aurora-blob absolute" style={{ width: 520, height: 520, left: "-8%", top: -160, borderRadius: "50%", background: "radial-gradient(circle, rgba(45,212,191,0.34), transparent 65%)", filter: "blur(80px)" }} />
        <div className="aurora-blob absolute" style={{ width: 560, height: 560, right: "-10%", top: -60, borderRadius: "50%", background: "radial-gradient(circle, rgba(129,140,248,0.32), transparent 65%)", filter: "blur(80px)", animationDelay: "-8s" }} />
        <div className="aurora-blob absolute" style={{ width: 460, height: 460, left: "30%", top: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(232,121,249,0.18), transparent 65%)", filter: "blur(80px)", animationDelay: "-16s" }} />
        <div className="aurora-blob absolute" style={{ width: 480, height: 480, right: "4%", bottom: -200, borderRadius: "50%", background: "radial-gradient(circle, rgba(56,189,248,0.22), transparent 65%)", filter: "blur(80px)", animationDelay: "-4s" }} />
        <div
          className="absolute inset-0"
          style={{
            opacity: 0.05,
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>

      <div className="relative">
        <div className="pp-rise">
          <h1 style={{ fontSize: 34, fontWeight: 650, color: ink }}>Company drives</h1>
          <p className="mt-1 text-sm" style={{ color: muted }}>
            {eligibleCount > 0
              ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
              : "Companies hiring from your college. Complete your profile to unlock matches."}
          </p>
        </div>

        {/* controls in a glass tray */}
        <div className="pp-rise pp-rise-1 mb-6 mt-5 flex flex-wrap items-center gap-3 p-3" style={glass}>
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
                className="rounded-full px-4 text-sm font-semibold"
                style={{
                  minHeight: 40,
                  background: filter === key ? teal : "rgba(13,20,32,0.6)",
                  color: filter === key ? "#04211C" : ink,
                  border: filter === key ? "1px solid transparent" : "1px solid rgba(148,180,255,0.3)",
                  boxShadow: filter === key ? "0 0 18px rgba(94,234,212,0.35)" : undefined,
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="pp-rise pp-rise-2 p-8 text-center" style={glass}>
            <h2 style={{ fontSize: 20, fontWeight: 650, color: ink }}>No drives here yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: muted }}>
              Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
            </p>
            <div className="mt-5">
              <Link
                href="/student/profile"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                style={{ background: teal, color: "#04211C", boxShadow: "0 0 22px rgba(94,234,212,0.35)" }}
              >
                Complete your profile →
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {groups.closingSoon.length > 0 && (
              <section className="pp-rise pp-rise-2">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 style={{ fontSize: 22, fontWeight: 650, color: ink }}>Closing soon</h2>
                  <span className="text-sm" style={{ color: "#FDA4AF" }}>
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
                <h2 style={{ fontSize: 22, fontWeight: 650, color: ink }}>Open for you</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {groups.open.map((d) => driveCard(d))}
                </div>
              </section>
            )}

            {groups.closed.length > 0 && (
              <details>
                <summary className="cursor-pointer">
                  <span style={{ fontSize: 22, fontWeight: 650, color: ink }}>Closed ({groups.closed.length})</span>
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
