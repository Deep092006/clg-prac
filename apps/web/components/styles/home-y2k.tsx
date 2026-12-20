// y2k style home: chrome headline, candy gloss, bubble readiness
"use client";

import Link from "next/link";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const INK = "#141B3D";
const MUTED = "#5E6B9E";
const BORDER = "#D8E1FF";
const MAGENTA = "#E879F9";
const CANDY = "linear-gradient(90deg, #2DD4BF, #38BDF8, #818CF8, #E879F9)";
const CHROME =
  "linear-gradient(180deg, #EAF0FF 0%, #A9BCEF 28%, #4E63A8 50%, #DCE6FF 52%, #6E84C4 74%, #C9D7FA 100%)";
const archivo = "var(--font-archivo), sans-serif";
const mono = "var(--font-mono), monospace";

// chrome text: metallic gradient clipped into the letters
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

// glossy candy pill: gradient + white gloss on the top half
const glossPill: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 48%, rgba(255,255,255,0) 52%), ${CANDY}`,
  color: "#FFFFFF",
  fontWeight: 700,
  fontSize: 14,
  padding: "11px 22px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.65)",
  boxShadow: "0 10px 24px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.7)",
  whiteSpace: "nowrap",
  cursor: "pointer",
};

const card: React.CSSProperties = {
  background: "#FFFFFF",
  border: `1.5px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: "0 14px 34px rgba(79,110,220,0.10)",
};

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

// glossy sphere node for the journey track
function Bubble({ state, index }: { state: string; index: number }) {
  const fill =
    state === "done"
      ? "radial-gradient(circle at 32% 28%, #FFFFFF 0%, #A7F3D0 30%, #2DD4BF 75%, #0D9488 100%)"
      : state === "current"
        ? "radial-gradient(circle at 32% 28%, #FFFFFF 0%, #FBCFE8 30%, #E879F9 75%, #B81FE0 100%)"
        : "radial-gradient(circle at 32% 28%, #FFFFFF 0%, #E6ECFF 45%, #C3D0F5 100%)";
  return (
    <span
      aria-hidden
      className="flex items-center justify-center rounded-full text-sm font-bold"
      style={{
        width: 36,
        height: 36,
        background: fill,
        color: state === "todo" ? MUTED : "#FFFFFF",
        border: "1px solid rgba(255,255,255,0.8)",
        boxShadow:
          state === "current"
            ? "0 8px 20px rgba(232,121,249,0.45), inset 0 2px 3px rgba(255,255,255,0.8)"
            : "0 6px 14px rgba(79,110,220,0.18), inset 0 2px 3px rgba(255,255,255,0.8)",
        textShadow: state === "todo" ? "none" : "0 1px 2px rgba(20,27,61,0.35)",
      }}
    >
      {state === "done" ? "✓" : index + 1}
    </span>
  );
}

// deadline chip: mono, candy border; urgent goes magenta
function CountdownChip({ drive }: { drive: DriveSummary }) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const totalHours = drive.time_left.includes("hour") ? hours : hours * 24;
  const urgent = totalHours <= 48;
  const soon = totalHours <= 24 * 7;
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
      {drive.time_left}
    </span>
  );
}

export function HomeY2k(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const pct = totalFields === 0 ? 0 : totalDone / totalFields;
  const doneCount = stages.filter((s) => s.state === "done").length;
  const trackPct = stages.length === 0 ? 0 : (doneCount / stages.length) * 100;

  return (
    <div className="relative">
      <style>{`
        @keyframes y2kTwinkle { 0%, 100% { transform: scale(0.7) rotate(0deg); opacity: 0.55; } 50% { transform: scale(1.15) rotate(20deg); opacity: 1; } }
        @keyframes y2kFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes y2kShine { 0% { background-position: 0% 0%; } 50% { background-position: 0% 100%; } 100% { background-position: 0% 0%; } }
        .y2k-twinkle { animation: y2kTwinkle 2.4s ease-in-out infinite; }
        .y2k-float { animation: y2kFloat 5s ease-in-out infinite; }
        .y2k-shine { animation: y2kShine 7s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .y2k-twinkle, .y2k-float, .y2k-shine { animation: none !important; }
        }
      `}</style>

      {/* soft candy blobs behind everything */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
        <div style={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(56,189,248,0.20), transparent 65%)", top: -140, right: -80 }} />
        <div style={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle, rgba(232,121,249,0.16), transparent 65%)", top: 240, left: -160 }} />
        <div style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(45,212,191,0.14), transparent 65%)", bottom: -60, right: 120 }} />
      </div>

      <div className="relative" style={{ zIndex: 1 }}>
        {/* hero: chrome headline, bubble readiness */}
        <section className="pp-rise relative overflow-hidden p-6 sm:p-9" style={{ ...card, borderRadius: 28 }}>
          <Sparkle color={MAGENTA} size={18} style={{ top: 22, right: 36 }} />
          <Sparkle color="#38BDF8" size={12} style={{ top: 64, right: 120, animationDelay: "0.8s" }} />
          <div className="flex flex-wrap items-center gap-8">
            <div className="min-w-[260px] flex-1">
              <p className="text-sm font-bold uppercase" style={{ color: "#9333EA", letterSpacing: "0.18em" }}>
                {greeting}, {firstName}
              </p>
              <h1 className="y2k-shine mt-3" style={{ ...chromeText, fontSize: "clamp(36px, 5vw, 56px)", lineHeight: 1.02 }}>
                {headline}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed" style={{ color: MUTED }}>
                {seniorLine}
              </p>
              {heroCta && (
                <div className="mt-6">
                  <Link href={heroCta.href} style={glossPill}>
                    {heroCta.label} →
                  </Link>
                </div>
              )}
            </div>

            {/* readiness bubble */}
            <div className="flex flex-col items-center gap-3">
              <div
                className="y2k-float relative flex items-center justify-center rounded-full"
                style={{
                  width: 148,
                  height: 148,
                  background:
                    "radial-gradient(circle at 32% 26%, #FFFFFF 0%, #E0F2FE 34%, #C7D2FE 68%, #A5B4FC 100%)",
                  border: "1.5px solid rgba(255,255,255,0.9)",
                  boxShadow: "0 22px 44px rgba(99,102,241,0.28), inset 0 -14px 24px rgba(129,140,248,0.35), inset 0 4px 8px rgba(255,255,255,0.9)",
                }}
              >
                <span
                  aria-hidden
                  style={{ position: "absolute", top: 16, left: 26, width: 34, height: 18, borderRadius: "50%", background: "rgba(255,255,255,0.85)", filter: "blur(3px)", transform: "rotate(-24deg)" }}
                />
                <div className="relative text-center">
                  <span style={{ ...chromeText, fontSize: 40, lineHeight: 1 }}>
                    {totalDone}/{totalFields}
                  </span>
                  <span className="mt-1 block text-xs font-bold uppercase" style={{ color: ready ? "#0D9488" : "#9333EA", letterSpacing: "0.14em" }}>
                    {ready ? "Ready" : "Almost"}
                  </span>
                </div>
              </div>
              <div style={{ width: 148, height: 8, borderRadius: 999, background: "#E6ECFF", overflow: "hidden" }}>
                <div style={{ width: `${pct * 100}%`, height: "100%", background: CANDY, borderRadius: 999, transition: "width 1s cubic-bezier(.22,1,.36,1)" }} />
              </div>
              <p className="text-xs" style={{ color: MUTED }}>
                {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
              </p>
            </div>
          </div>
        </section>

        {/* journey: candy track with bubble nodes */}
        <section className="pp-rise pp-rise-1 mt-6 p-6" style={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold" style={{ color: INK }}>Your placement journey</h2>
            <p className="text-sm" style={{ color: MUTED }}>
              {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
            </p>
          </div>
          <div className="relative mt-6">
            <div aria-hidden style={{ position: "absolute", left: "12.5%", right: "12.5%", top: 17, height: 5, borderRadius: 999, background: "#E6ECFF" }} />
            <div aria-hidden style={{ position: "absolute", left: "12.5%", top: 17, height: 5, borderRadius: 999, background: CANDY, width: `${trackPct * 0.75}%`, transition: "width 1s cubic-bezier(.22,1,.36,1)" }} />
            <div className="relative flex items-start">
              {stages.map((stage, i) => (
                <div key={stage.label} className="flex flex-1 flex-col items-center text-center">
                  <Bubble state={stage.state} index={i} />
                  <span className="mt-2 text-sm font-semibold" style={{ color: INK }}>{stage.label}</span>
                  <span className="text-xs" style={{ color: MUTED }}>{stage.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* stats: chrome numerals */}
        <section className="pp-rise pp-rise-2 mt-6 grid grid-cols-3 gap-4">
          {[
            { value: stats.applied, label: "Applied", note: "First click is the hardest" },
            { value: stats.inRounds, label: "In rounds", note: "Rounds open after shortlists" },
            { value: stats.offers, label: "Offers", note: "Waiting for your answer" },
          ].map((s) => (
            <div key={s.label} className="relative overflow-hidden p-5" style={card}>
              <span style={{ ...chromeText, fontSize: 44, lineHeight: 1 }}>{s.value}</span>
              <p className="mt-2 text-xs font-bold uppercase" style={{ color: MUTED, letterSpacing: "0.12em" }}>{s.label}</p>
              <p className="mt-1 text-sm" style={{ color: MUTED }}>{s.note}</p>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0 space-y-6">
            {/* next moves */}
            <section className="pp-rise pp-rise-2">
              <h2 className="text-lg font-bold" style={{ color: INK }}>Your next moves</h2>
              <div className="mt-3 space-y-3">
                {pendingOffers.map((o) => (
                  <Link key={o.id} href="/student/offers" className="block">
                    <div className="pp-lift relative flex items-center gap-4 p-4" style={card}>
                      <CompanyTile name={o.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold" style={{ color: INK }}>
                          Offer from {o.drive.company} — {o.drive.role_title}
                        </p>
                        <p className="text-sm" style={{ color: MUTED }}>
                          Respond by {o.expires_ist}. Take your time, read every line.
                        </p>
                      </div>
                      <span style={{ ...glossPill, padding: "6px 14px", fontSize: 12 }}>Offer ✦</span>
                    </div>
                  </Link>
                ))}

                {roundApps.map((a) => {
                  const round = a.next_round!;
                  const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                  return (
                    <div key={a.id} className="flex flex-wrap items-center gap-4 p-4" style={card}>
                      <CompanyTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold" style={{ color: INK }}>
                          {round.name} — {a.drive.company}
                        </p>
                        <p className="text-sm" style={{ color: MUTED }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <span style={{ padding: "6px 14px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#0D9488", background: "#CCFBF1", border: "1.5px solid #5EEAD4" }}>
                          You're confirmed ✓
                        </span>
                      ) : (
                        <button type="button" style={{ ...glossPill, padding: "9px 18px", fontSize: 13 }} onClick={() => onConfirm(a.id, round.id)}>
                          I'll be there
                        </button>
                      )}
                    </div>
                  );
                })}

                {eligibleDrives.slice(0, 3).map((d) => (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="block">
                    <div className="pp-lift flex items-center gap-4 p-4" style={card}>
                      <CompanyTile name={d.company.name} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold" style={{ color: INK }}>
                          {d.role_title} — {d.company.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                          <SkillDots matched={d.match.matched} total={d.match.total} />
                          <span className="text-sm" style={{ color: MUTED }}>Apply by {d.deadline_ist}</span>
                        </div>
                      </div>
                      <CountdownChip drive={d} />
                    </div>
                  </Link>
                ))}

                {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                  <div className="p-4" style={{ ...card, background: "#F4F7FF" }}>
                    <p className="font-semibold" style={{ color: INK }}>
                      A quiet day. That's fine — seasons have quiet days.
                    </p>
                    <p className="text-sm" style={{ color: MUTED }}>
                      New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link href="/student/drives" style={{ ...glossPill, backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.7), rgba(255,255,255,0.2))", backgroundColor: "#FFFFFF", color: "#9333EA", border: "1.5px solid #C7D2FE", boxShadow: "0 8px 20px rgba(79,110,220,0.12)" }}>
                  See all company drives →
                </Link>
              </div>
            </section>
          </div>

          {/* right rail */}
          <div className="min-w-0 space-y-6">
            <section className="pp-rise pp-rise-3 p-5" style={card}>
              <h3 className="font-bold" style={{ color: INK }}>Applications at a glance</h3>
              {applications.length === 0 ? (
                <p className="mt-2 text-sm" style={{ color: MUTED }}>
                  Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {applications.slice(0, 3).map((a) => (
                    <Link key={a.id} href={`/student/applications/${a.id}`} className="block">
                      <div className="flex items-center gap-3">
                        <CompanyTile name={a.drive.company} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold" style={{ color: INK }}>{a.drive.company}</p>
                          <p className="text-sm" style={{ color: MUTED }}>
                            {statusWords[a.status] ?? a.status}
                            {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Link href="/student/applications" className="text-sm font-semibold" style={{ color: "#9333EA" }}>
                  View all applications →
                </Link>
              </div>
            </section>

            <section className="pp-rise pp-rise-4 relative overflow-hidden p-5" style={{ ...card, background: "linear-gradient(160deg, #FFFFFF 55%, #F7E0FF 130%)" }}>
              <Sparkle color="#38BDF8" size={13} style={{ top: 14, right: 16, animationDelay: "1.2s" }} />
              <h3 className="font-bold" style={{ color: INK }}>Today's small win</h3>
              {prepare ? (
                <>
                  <p className="mt-2 font-semibold" style={{ color: INK }}>
                    30 minutes of {prepare.skill} basics
                  </p>
                  <p className="text-sm" style={{ color: MUTED }}>
                    {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm" style={{ color: MUTED }}>
                  Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/student/prepare" style={{ ...glossPill, padding: "9px 18px", fontSize: 13 }}>
                  Open prepare
                </Link>
                <Link href="/student/mock-interview" className="text-sm font-semibold" style={{ color: "#9333EA", padding: "9px 6px" }}>
                  Mock interview →
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
