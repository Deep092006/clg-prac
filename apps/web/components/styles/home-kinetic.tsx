// kinetic style home: poster typography, the words carry the emotion
"use client";

import Link from "next/link";
import { CompanyTile, SkillDots } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

const ANTON = "var(--font-anton), sans-serif";
const ARCHIVO = "var(--font-archivo), sans-serif";
const MONO = "var(--font-mono), monospace";
const INK = "#111110";
const ACCENT = "#FF4D00";
const MUTED = "#6B6B66";
const LINE = "#E4E3DA";

// rough hours from "3 days left" style text
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

// loud mono countdown stamp, tilted like ink on paper
function Stamp({ drive }: { drive: DriveSummary }) {
  const hours = hoursLeft(drive.time_left);
  const urgent = hours !== null && hours < 48;
  return (
    <span
      style={{
        display: "inline-block",
        transform: "rotate(-2deg)",
        fontFamily: MONO,
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        padding: "5px 10px",
        border: `2px solid ${urgent ? ACCENT : INK}`,
        color: urgent ? "#FFFFFF" : INK,
        background: urgent ? ACCENT : "transparent",
        whiteSpace: "nowrap",
      }}
    >
      {urgent ? `${drive.time_left} — go` : drive.time_left}
    </span>
  );
}

export function HomeKinetic(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const words = headline.split(" ").filter(Boolean);
  const pct = totalFields === 0 ? 0 : totalDone / totalFields;
  let moveIndex = 0;

  return (
    <div>
      <style>{`
        .kin-line { display: inline-block; overflow: hidden; vertical-align: bottom; padding-bottom: 0.08em; margin-bottom: -0.08em; }
        .kin-word { display: inline-block; animation: kinUp 0.7s cubic-bezier(0.22,1,0.36,1) both; }
        @keyframes kinUp { from { transform: translateY(110%); } to { transform: translateY(0); } }
        .kin-outline { color: transparent; -webkit-text-stroke: 2px ${INK}; }
        .kin-outline-accent { color: transparent; -webkit-text-stroke: 2px ${ACCENT}; }
        .kin-marquee { display: flex; width: max-content; animation: kinScroll 22s linear infinite; }
        @keyframes kinScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .kin-row { position: relative; transition: transform 0.25s cubic-bezier(0.22,1,0.36,1); }
        .kin-row::after { content: ""; position: absolute; left: 0; bottom: -2px; height: 4px; width: 100%; background: ${ACCENT}; transform: scaleX(0); transform-origin: left; transition: transform 0.3s cubic-bezier(0.22,1,0.36,1); }
        .kin-row:hover { transform: translateX(8px); }
        .kin-row:hover::after { transform: scaleX(1); }
        .kin-cta { transition: transform 0.2s cubic-bezier(0.22,1,0.36,1), background 0.2s; }
        .kin-cta:hover { transform: translate(3px, -3px); box-shadow: -5px 5px 0 ${INK}; }
        @media (prefers-reduced-motion: reduce) {
          .kin-word, .kin-marquee { animation: none; }
          .kin-row, .kin-row::after, .kin-cta { transition: none; }
        }
      `}</style>

      {/* hero: the headline IS the poster */}
      <section className="pp-rise" style={{ borderTop: `4px solid ${INK}`, paddingTop: 28 }}>
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="min-w-[300px] flex-1">
            <p style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT }}>
              {greeting}, {firstName}
            </p>
            <h1
              style={{
                fontFamily: ANTON,
                fontSize: "clamp(44px, 7.5vw, 92px)",
                lineHeight: 0.95,
                letterSpacing: "-0.01em",
                textTransform: "uppercase",
                color: INK,
                marginTop: 14,
                maxWidth: 760,
              }}
            >
              {words.map((w, i) => (
                <span key={i} className="kin-line" style={{ marginRight: "0.22em" }}>
                  <span
                    className={`kin-word${i === words.length - 2 ? " kin-outline" : ""}`}
                    style={{
                      animationDelay: `${i * 0.07}s`,
                      color: i === words.length - 1 ? ACCENT : undefined,
                    }}
                  >
                    {w}
                  </span>
                </span>
              ))}
            </h1>
            <p style={{ fontFamily: ARCHIVO, fontSize: 17, lineHeight: 1.55, color: "#3D3D39", maxWidth: 560, marginTop: 18 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div style={{ marginTop: 24 }}>
                <Link
                  href={heroCta.href}
                  className="kin-cta"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 10,
                    background: ACCENT, color: "#FFFFFF",
                    fontFamily: ARCHIVO, fontWeight: 800, fontSize: 15,
                    letterSpacing: "0.08em", textTransform: "uppercase",
                    padding: "15px 26px",
                  }}
                >
                  {heroCta.label} →
                </Link>
              </div>
            )}
          </div>

          {/* readiness as a giant numeral */}
          <div style={{ textAlign: "right" }}>
            <p style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: MUTED }}>
              Profile readiness
            </p>
            <p style={{ fontFamily: ANTON, fontSize: "clamp(80px, 10vw, 128px)", lineHeight: 0.9, color: INK }}>
              {totalDone}
              <span style={{ color: ACCENT }}>/</span>
              <span className="kin-outline">{totalFields}</span>
            </p>
            <div style={{ height: 8, background: LINE, marginTop: 10, width: "100%", minWidth: 220 }}>
              <div style={{ height: "100%", width: `${pct * 100}%`, background: ready ? ACCENT : INK, transition: "width 1s cubic-bezier(0.22,1,0.36,1)" }} />
            </div>
            <p style={{ fontFamily: ARCHIVO, fontSize: 14, color: MUTED, marginTop: 8 }}>
              {ready ? "Ready to apply. Every bar cleared." : `Next: add ${nextNeededLabel ?? "your details"}`}
            </p>
          </div>
        </div>
      </section>

      {/* marquee ticker */}
      <div aria-hidden style={{ background: INK, overflow: "hidden", marginTop: 36, padding: "10px 0", transform: "rotate(-0.6deg) scale(1.01)" }}>
        <div className="kin-marquee">
          {[0, 1].map((half) => (
            <span key={half} style={{ fontFamily: ANTON, fontSize: 22, letterSpacing: "0.04em", color: "#FAFAF7", whiteSpace: "nowrap", paddingRight: 12 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i}>
                  APPLY <span style={{ color: ACCENT }}>•</span> PREPARE <span style={{ color: ACCENT }}>•</span> SHOW UP <span style={{ color: ACCENT }}>•</span> GET PLACED <span style={{ color: ACCENT }}>•</span>{" "}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* journey as oversized numbered words */}
      <section className="pp-rise pp-rise-1" style={{ marginTop: 44 }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontFamily: ANTON, fontSize: 30, textTransform: "uppercase", letterSpacing: "0.01em", color: INK }}>
            The road
          </h2>
          <p style={{ fontFamily: MONO, fontSize: 13, color: MUTED }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {stages.map((stage, i) => (
            <div key={stage.label} style={{ borderTop: `3px solid ${stage.state === "todo" ? LINE : INK}`, paddingTop: 12 }}>
              <p style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: stage.state === "done" ? ACCENT : MUTED }}>
                {String(i + 1).padStart(2, "0")}
              </p>
              <p
                className={stage.state === "current" ? "kin-outline" : ""}
                style={{
                  fontFamily: ANTON,
                  fontSize: stage.state === "current" ? 42 : 34,
                  lineHeight: 1,
                  textTransform: "uppercase",
                  color: stage.state === "done" ? ACCENT : stage.state === "todo" ? "#C9C8BE" : undefined,
                  marginTop: 4,
                }}
              >
                {stage.label}
              </p>
              <p style={{ fontFamily: ARCHIVO, fontSize: 13.5, color: MUTED, marginTop: 6 }}>
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 grid gap-10 lg:grid-cols-[2fr_1fr]">
        {/* next moves as poster rows */}
        <section className="pp-rise pp-rise-2 min-w-0">
          <h2 style={{ fontFamily: ANTON, fontSize: 30, textTransform: "uppercase", color: INK }}>
            Next moves
          </h2>
          <div style={{ marginTop: 8 }}>
            {pendingOffers.map((o) => {
              moveIndex += 1;
              return (
                <Link key={o.id} href="/student/offers" className="kin-row block" style={{ borderTop: `2px solid ${INK}`, padding: "20px 0" }}>
                  <div className="flex items-center gap-5">
                    <span className="kin-outline-accent" style={{ fontFamily: ANTON, fontSize: 54, lineHeight: 1, minWidth: 76 }}>
                      {String(moveIndex).padStart(2, "0")}
                    </span>
                    <CompanyTile name={o.drive.company} size={52} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontFamily: ANTON, fontSize: 24, textTransform: "uppercase", color: INK, lineHeight: 1.05 }}>
                        Offer — {o.drive.company}
                      </p>
                      <p style={{ fontFamily: ARCHIVO, fontSize: 14, color: MUTED, marginTop: 4 }}>
                        {o.drive.role_title} · Respond by {o.expires_ist}. Take your time, read every line.
                      </p>
                    </div>
                    <span style={{ transform: "rotate(-2deg)", fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", background: ACCENT, color: "#FFFFFF", padding: "5px 10px", whiteSpace: "nowrap" }}>
                      OFFER
                    </span>
                  </div>
                </Link>
              );
            })}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
              moveIndex += 1;
              return (
                <div key={a.id} className="kin-row" style={{ borderTop: `2px solid ${INK}`, padding: "20px 0" }}>
                  <div className="flex flex-wrap items-center gap-5">
                    <span className="kin-outline" style={{ fontFamily: ANTON, fontSize: 54, lineHeight: 1, minWidth: 76 }}>
                      {String(moveIndex).padStart(2, "0")}
                    </span>
                    <CompanyTile name={a.drive.company} size={52} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontFamily: ANTON, fontSize: 24, textTransform: "uppercase", color: INK, lineHeight: 1.05 }}>
                        {round.name} — {a.drive.company}
                      </p>
                      <p style={{ fontFamily: ARCHIVO, fontSize: 14, color: MUTED, marginTop: 4 }}>
                        {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                      </p>
                    </div>
                    {confirmed ? (
                      <span style={{ transform: "rotate(-2deg)", fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", border: `2px solid ${ACCENT}`, color: ACCENT, padding: "5px 10px", whiteSpace: "nowrap" }}>
                        CONFIRMED ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onConfirm(a.id, round.id)}
                        className="kin-cta"
                        style={{
                          background: ACCENT, color: "#FFFFFF", border: "none", cursor: "pointer",
                          fontFamily: ARCHIVO, fontWeight: 800, fontSize: 14,
                          letterSpacing: "0.06em", textTransform: "uppercase",
                          padding: "13px 20px", minHeight: 48,
                        }}
                      >
                        I'll be there
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {eligibleDrives.slice(0, 3).map((d) => {
              moveIndex += 1;
              return (
                <Link key={d.id} href={`/student/drives/${d.id}`} className="kin-row block" style={{ borderTop: `2px solid ${INK}`, padding: "20px 0" }}>
                  <div className="flex items-center gap-5">
                    <span className="kin-outline" style={{ fontFamily: ANTON, fontSize: 54, lineHeight: 1, minWidth: 76 }}>
                      {String(moveIndex).padStart(2, "0")}
                    </span>
                    <CompanyTile name={d.company.name} size={52} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontFamily: ANTON, fontSize: 24, textTransform: "uppercase", color: INK, lineHeight: 1.05 }}>
                        {d.role_title} — {d.company.name}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <SkillDots matched={d.match.matched} total={d.match.total} />
                        <span style={{ fontFamily: ARCHIVO, fontSize: 13.5, color: MUTED }}>
                          Apply by {d.deadline_ist}
                        </span>
                      </div>
                    </div>
                    <Stamp drive={d} />
                  </div>
                </Link>
              );
            })}

            {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
              <div style={{ borderTop: `2px solid ${INK}`, padding: "24px 0" }}>
                <p style={{ fontFamily: ANTON, fontSize: 28, textTransform: "uppercase", color: INK }}>
                  A quiet day.
                </p>
                <p style={{ fontFamily: ARCHIVO, fontSize: 15, color: MUTED, marginTop: 6, maxWidth: 520 }}>
                  That's fine — seasons have quiet days. New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                </p>
              </div>
            )}
          </div>
          <div style={{ borderTop: `2px solid ${INK}`, paddingTop: 20, marginTop: 4 }}>
            <Link
              href="/student/drives"
              style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 15, letterSpacing: "0.06em", textTransform: "uppercase", color: INK, borderBottom: `3px solid ${ACCENT}`, paddingBottom: 3 }}
            >
              See all company drives →
            </Link>
          </div>
        </section>

        {/* right rail */}
        <div className="min-w-0">
          <section className="pp-rise pp-rise-3">
            <h3 style={{ fontFamily: ANTON, fontSize: 22, textTransform: "uppercase", color: INK }}>
              Applications
            </h3>
            {applications.length === 0 ? (
              <p style={{ fontFamily: ARCHIVO, fontSize: 14.5, color: MUTED, marginTop: 10, lineHeight: 1.55 }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div style={{ marginTop: 6 }}>
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="kin-row block" style={{ borderTop: `1px solid ${LINE}`, padding: "12px 0" }}>
                    <div className="flex items-center gap-3">
                      <CompanyTile name={a.drive.company} size={38} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 15, color: INK }}>
                          {a.drive.company}
                        </p>
                        <p style={{ fontFamily: MONO, fontSize: 12, color: MUTED, marginTop: 2 }}>
                          {statusWords[a.status] ?? a.status}
                          {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div style={{ marginTop: 14 }}>
              <Link href="/student/applications" style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 14, color: INK, borderBottom: `3px solid ${ACCENT}`, paddingBottom: 2 }}>
                View all applications →
              </Link>
            </div>
          </section>

          <section className="pp-rise pp-rise-4" style={{ marginTop: 40, background: INK, padding: "26px 24px" }}>
            <p style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT }}>
              Today's small win
            </p>
            {prepare ? (
              <>
                <p style={{ fontFamily: ANTON, fontSize: 44, lineHeight: 1, color: "#FAFAF7", textTransform: "uppercase", marginTop: 10 }}>
                  30 min
                </p>
                <p style={{ fontFamily: ARCHIVO, fontSize: 15, color: "#E8E7DF", marginTop: 8, lineHeight: 1.5 }}>
                  {prepare.skill} basics. {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p style={{ fontFamily: ARCHIVO, fontSize: 15, color: "#E8E7DF", marginTop: 10, lineHeight: 1.55 }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/student/prepare"
                className="kin-cta"
                style={{ background: ACCENT, color: "#FFFFFF", fontFamily: ARCHIVO, fontWeight: 800, fontSize: 13.5, letterSpacing: "0.06em", textTransform: "uppercase", padding: "12px 18px" }}
              >
                Open prepare
              </Link>
              <Link
                href="/student/mock-interview"
                style={{ border: "2px solid #FAFAF7", color: "#FAFAF7", fontFamily: ARCHIVO, fontWeight: 800, fontSize: 13.5, letterSpacing: "0.06em", textTransform: "uppercase", padding: "10px 18px" }}
              >
                Mock interview
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
