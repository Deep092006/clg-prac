// riso style drives: printed poster list, ink stamps, halftone urgency
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { CompanyTile } from "@/components/vibe";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

// the three riso inks plus paper tones
const INK = "#23201C";
const TEAL = "#0078BF";
const RED = "#FF4D2E";
const SUN = "#F2A900";
const CARD = "#FFFDF6";
const MUTED = "#6E6557";
const ARCHIVO = "var(--font-archivo)";
const MONO = "var(--font-mono)";

// paper grain: tiny turbulence noise, printed over everything
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

// halftone dot fill in one ink
function halftone(color: string) {
  return {
    backgroundImage: `radial-gradient(${color} 1.2px, transparent 1.4px)`,
    backgroundSize: "8px 8px",
  } as const;
}

// printed card: ink border, small radius, teal offset shadow
const printCard = {
  background: CARD,
  border: `1.5px solid ${INK}`,
  borderRadius: 6,
  boxShadow: "4px 4px 0 rgba(0,120,191,0.25)",
} as const;

// misregistered headline: teal ink, red-orange plate printed 2px off
const misreg = {
  color: TEAL,
  textShadow: "2px 2px 0 rgba(255,77,46,0.55)",
} as const;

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

// little rotated stamp chip, like ink stamped on paper
function Stamp({ label, color, bg }: { label: string; color: string; bg?: string }) {
  return (
    <span
      style={{
        fontFamily: MONO,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color,
        background: bg ?? "transparent",
        border: `1.5px solid ${color}`,
        borderRadius: 3,
        padding: "3px 8px",
        transform: "rotate(-1.5deg)",
        display: "inline-block",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

// skill dots in print ink, same words as the shared dots
function PrintDots({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: i < matched ? TEAL : "transparent",
            border: `1.5px solid ${i < matched ? TEAL : INK}`,
            display: "inline-block",
          }}
        />
      ))}
      <span style={{ fontFamily: MONO, fontSize: 12, color: MUTED, marginLeft: 4 }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

export function DrivesRiso(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  function driveCard(d: DriveSummary, tinted = false) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);

    return (
      <Link key={d.id} href={`/student/drives/${d.id}`} className="riso-row block" style={{ ...printCard, padding: "20px 22px", position: "relative", overflow: "hidden" }}>
        {tinted && <span aria-hidden className="absolute inset-0" style={{ ...halftone(RED), opacity: 0.1 }} />}
        <div className="relative">
          <div className="flex items-start gap-4">
            <CompanyTile name={d.company.name} size={52} />
            <div className="min-w-0 flex-1">
              <h3 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 19, color: INK, lineHeight: 1.2 }}>{d.role_title}</h3>
              <p style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
                {d.company.name} · {d.title}
              </p>
            </div>
            {closed ? (
              <Stamp label="Closed" color={MUTED} />
            ) : d.eligible ? (
              <Stamp label="Eligible" color={TEAL} bg="rgba(0,120,191,0.1)" />
            ) : (
              <Stamp label="Not yet" color={MUTED} />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {d.package_min_lpa !== null && (
              <span style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 17, color: TEAL }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </span>
            )}
            <span style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
            </span>
            <PrintDots matched={d.match.matched} total={d.match.total} />
          </div>

          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-2"
            style={{ borderTop: `1.5px dotted #C9BBA0`, paddingTop: 12 }}
          >
            <span style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>
              {closed ? `Closed · ${d.deadline_ist}` : `Apply by ${d.deadline_ist}`}
            </span>
            {!closed && (
              <Stamp
                label={urgent ? `${d.time_left} — don't wait` : d.time_left}
                color={urgent ? RED : hours !== null && hours <= 24 * 7 ? "#8A6100" : MUTED}
                bg={urgent ? "rgba(255,77,46,0.12)" : hours !== null && hours <= 24 * 7 ? "rgba(242,169,0,0.18)" : "transparent"}
              />
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div className="relative">
      <style>{`
        @keyframes risoIn { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: translateY(0); } }
        .riso-in { animation: risoIn 0.5s ease both; }
        .riso-in-1 { animation-delay: 0.06s; }
        .riso-in-2 { animation-delay: 0.12s; }
        .riso-in-3 { animation-delay: 0.18s; }
        .riso-btn { transition: transform 0.12s ease, box-shadow 0.12s ease; }
        .riso-btn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 ${RED}; }
        .riso-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 ${RED}; }
        .riso-row { transition: transform 0.12s ease; }
        .riso-row:hover { transform: translate(-1px, -1px); }
        @media (prefers-reduced-motion: reduce) {
          .riso-in, .riso-btn, .riso-row { animation: none; transition: none; }
        }
      `}</style>

      {/* paper grain + soft vignette over the whole page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: GRAIN, opacity: 0.05, zIndex: 5, mixBlendMode: "multiply" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(120% 90% at 50% 40%, transparent 60%, rgba(35,32,28,0.07) 100%)",
          zIndex: 5,
        }}
      />

      <div className="riso-in relative">
        <h1 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: "clamp(30px, 4vw, 40px)", lineHeight: 1.05, ...misreg }}>
          Company drives
        </h1>
        <p style={{ fontSize: 14, color: MUTED, marginTop: 6 }}>
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </div>

      <div className="riso-in riso-in-1 mb-6 mt-5 flex flex-wrap items-center gap-3">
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
                className="riso-btn"
                onClick={() => setFilter(key)}
                style={{
                  fontFamily: ARCHIVO,
                  fontWeight: 700,
                  fontSize: 13,
                  color: active ? "#FFFFFF" : INK,
                  background: active ? TEAL : CARD,
                  border: `1.5px solid ${INK}`,
                  borderRadius: 6,
                  padding: "7px 14px",
                  boxShadow: active ? `3px 3px 0 ${RED}` : "3px 3px 0 rgba(0,120,191,0.25)",
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="riso-in riso-in-2" style={{ ...printCard, padding: "28px 26px", position: "relative", overflow: "hidden" }}>
          <span aria-hidden className="absolute inset-0" style={{ ...halftone(TEAL), opacity: 0.1 }} />
          <div className="relative">
            <h2 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 22, color: INK }}>No drives here yet</h2>
            <p style={{ fontSize: 14, color: MUTED, marginTop: 6, lineHeight: 1.55, maxWidth: 560 }}>
              Try a different filter. New drives appear the moment your placement cell publishes them — and your profile decides which ones match you.
            </p>
            <div className="mt-4">
              <Link
                href="/student/profile"
                className="riso-btn"
                style={{
                  display: "inline-block",
                  fontFamily: ARCHIVO,
                  fontWeight: 700,
                  fontSize: 14,
                  color: "#FFFFFF",
                  background: TEAL,
                  border: `1.5px solid ${INK}`,
                  borderRadius: 6,
                  padding: "9px 18px",
                  boxShadow: `3px 3px 0 ${RED}`,
                }}
              >
                Complete your profile →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.closingSoon.length > 0 && (
            <section className="riso-in riso-in-2" style={{ border: `1.5px solid ${RED}`, borderRadius: 6, padding: "18px 18px 20px", background: "rgba(255,77,46,0.05)", position: "relative", overflow: "hidden" }}>
              <span aria-hidden className="absolute inset-0" style={{ ...halftone(RED), opacity: 0.07 }} />
              <div className="relative">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 24, color: RED, textShadow: "2px 2px 0 rgba(0,120,191,0.35)" }}>
                    Closing soon
                  </h2>
                  <p style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", color: RED }}>
                    These won't wait. Apply today, polish tomorrow.
                  </p>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {groups.closingSoon.map((d) => driveCard(d, true))}
                </div>
              </div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="riso-in riso-in-3">
              <h2 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 24, ...misreg }}>Open for you</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {groups.open.map((d) => driveCard(d))}
              </div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details>
              <summary className="cursor-pointer">
                <h2 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 22, color: MUTED, display: "inline" }}>
                  Closed ({groups.closed.length})
                </h2>
              </summary>
              <div className="mt-4 grid gap-4 opacity-70 md:grid-cols-2">
                {groups.closed.map((d) => driveCard(d))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
