// riso style home: spot inks on cream paper, overprint, misregistration, grain
"use client";

import Link from "next/link";
import { CompanyTile } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// the three riso inks plus paper tones
const INK = "#23201C";
const TEAL = "#0078BF";
const RED = "#FF4D2E";
const SUN = "#F2A900";
const CARD = "#FFFDF6";
const MUTED = "#6E6557";
const ARCHIVO = "var(--font-archivo)";
const MONO = "var(--font-mono)";
const SERIF = "var(--font-newsreader)";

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

// deadline urgency in plain words
function urgencyChip(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const isHours = drive.time_left.includes("hour");
  const totalHours = isHours ? hours : hours * 24;
  return { label: drive.time_left, urgent: totalHours <= 48 };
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

export function HomeRiso(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;
  const pct = totalFields === 0 ? 0 : totalDone / totalFields;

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

      {/* hero: printed poster, overprinted ink shapes, misregistered headline */}
      <section className="riso-in relative overflow-hidden" style={{ ...printCard, padding: "28px 28px 32px" }}>
        {/* overprint circles bleeding off the corner */}
        <div aria-hidden className="pointer-events-none absolute" style={{ right: -40, top: -50, width: 220, height: 220 }}>
          <span className="absolute rounded-full" style={{ width: 170, height: 170, left: 0, top: 20, background: TEAL, opacity: 0.75, mixBlendMode: "multiply" }} />
          <span className="absolute rounded-full" style={{ width: 150, height: 150, left: 60, top: 0, background: RED, opacity: 0.7, mixBlendMode: "multiply" }} />
          <span className="absolute rounded-full" style={{ width: 90, height: 90, left: 30, top: 90, background: SUN, opacity: 0.75, mixBlendMode: "multiply" }} />
        </div>

        <div className="relative flex flex-wrap items-center gap-8">
          <div className="min-w-[260px] flex-1">
            <p style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: RED }}>
              {greeting}, {firstName}
            </p>
            <h1 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: "clamp(30px, 4.5vw, 44px)", lineHeight: 1.05, marginTop: 10, ...misreg }}>
              {headline}
            </h1>
            <p style={{ fontFamily: SERIF, fontSize: 17, lineHeight: 1.55, color: "#3E382E", maxWidth: 560, marginTop: 14 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div style={{ marginTop: 22 }}>
                <Link
                  href={heroCta.href}
                  className="riso-btn"
                  style={{
                    display: "inline-block",
                    fontFamily: ARCHIVO,
                    fontWeight: 700,
                    fontSize: 15,
                    color: "#FFFFFF",
                    background: TEAL,
                    border: `1.5px solid ${INK}`,
                    borderRadius: 6,
                    padding: "10px 20px",
                    boxShadow: `3px 3px 0 ${RED}`,
                  }}
                >
                  {heroCta.label} →
                </Link>
              </div>
            )}
          </div>

          {/* readiness: two inks overprinted, count in ink on top */}
          <div className="flex flex-col items-center" style={{ minWidth: 180 }}>
            <div className="relative" style={{ width: 150, height: 150 }}>
              <span aria-hidden className="absolute rounded-full" style={{ width: 118, height: 118, left: 4, top: 16, background: TEAL, opacity: 0.8, mixBlendMode: "multiply" }} />
              <span aria-hidden className="absolute rounded-full" style={{ width: 118, height: 118, left: 30, top: 8, background: RED, opacity: 0.75, mixBlendMode: "multiply" }} />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 34, lineHeight: 1, color: "#FFFFFF", textShadow: "1.5px 1.5px 0 rgba(35,32,28,0.6)" }}>
                  {totalDone}/{totalFields}
                </span>
                <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#FFFFFF", marginTop: 4 }}>
                  {ready ? "Ready" : "Almost"}
                </span>
              </div>
            </div>
            <div style={{ width: 150, height: 7, border: `1.5px solid ${INK}`, borderRadius: 3, marginTop: 12, overflow: "hidden", background: CARD }}>
              <div style={{ height: "100%", width: `${pct * 100}%`, background: ready ? TEAL : SUN }} />
            </div>
            <p style={{ fontFamily: MONO, fontSize: 12, color: MUTED, marginTop: 8 }}>
              {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
            </p>
          </div>
        </div>
      </section>

      {/* stats: halftone tint blocks, one ink each */}
      <section className="riso-in riso-in-1 mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Applied", value: stats.applied, note: "First click is the hardest", color: TEAL },
          { label: "In rounds", value: stats.inRounds, note: "Rounds open after shortlists", color: RED },
          { label: "Offers", value: stats.offers, note: "Waiting for your answer", color: SUN },
        ].map((s) => (
          <div key={s.label} style={{ ...printCard, padding: "16px 18px", position: "relative", overflow: "hidden" }}>
            <span aria-hidden className="absolute inset-0" style={{ ...halftone(s.color), opacity: 0.16 }} />
            <p className="relative" style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 40, lineHeight: 1, color: INK }}>
              {s.value}
            </p>
            <p className="relative" style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: s.color, marginTop: 6 }}>
              {s.label}
            </p>
            <p className="relative" style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
              {s.note}
            </p>
          </div>
        ))}
      </section>

      {/* journey: dotted printed track */}
      <section className="riso-in riso-in-2 mt-6" style={{ ...printCard, padding: "22px 24px" }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 22, ...misreg }}>Your placement journey</h2>
          <p style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="mt-6 flex items-start">
          {stages.map((stage, i) => (
            <div key={stage.label} className="relative flex-1">
              {i < stages.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-1/2 w-full"
                  style={{ top: 15, borderTop: `2.5px dotted ${stage.state === "done" ? TEAL : "#C9BBA0"}` }}
                />
              )}
              <div className="relative flex flex-col items-center text-center">
                <span className="relative flex items-center justify-center">
                  {stage.state === "current" && (
                    <span aria-hidden className="absolute rounded-full" style={{ width: 52, height: 52, ...halftone(RED), opacity: 0.5 }} />
                  )}
                  <span
                    className="relative flex items-center justify-center rounded-full"
                    style={{
                      width: 32,
                      height: 32,
                      fontFamily: MONO,
                      fontSize: 13,
                      fontWeight: 700,
                      background: stage.state === "done" ? TEAL : stage.state === "current" ? RED : CARD,
                      color: stage.state === "todo" ? MUTED : "#FFFFFF",
                      border: `1.5px solid ${INK}`,
                    }}
                  >
                    {stage.state === "done" ? "✓" : i + 1}
                  </span>
                </span>
                <span style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 14, color: INK, marginTop: 8 }}>{stage.label}</span>
                <span style={{ fontSize: 12, color: MUTED }}>{stage.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          {/* next moves: printed rows */}
          <section className="riso-in riso-in-3">
            <h2 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 22, ...misreg }}>Your next moves</h2>
            <div className="mt-3 space-y-3">
              {pendingOffers.map((o) => (
                <Link key={o.id} href="/student/offers" className="riso-row block" style={{ ...printCard, padding: "16px 18px" }}>
                  <div className="flex items-center gap-4">
                    <CompanyTile name={o.drive.company} />
                    <div className="min-w-0 flex-1">
                      <p style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 16, color: INK }}>
                        Offer from {o.drive.company} — {o.drive.role_title}
                      </p>
                      <p style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
                        Respond by {o.expires_ist}. Take your time, read every line.
                      </p>
                    </div>
                    <Stamp label="Offer" color={TEAL} bg="rgba(0,120,191,0.1)" />
                  </div>
                </Link>
              ))}

              {roundApps.map((a) => {
                const round = a.next_round!;
                const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                return (
                  <div key={a.id} style={{ ...printCard, padding: "16px 18px" }}>
                    <div className="flex flex-wrap items-center gap-4">
                      <CompanyTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 16, color: INK }}>
                          {round.name} — {a.drive.company}
                        </p>
                        <p style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </p>
                      </div>
                      {confirmed ? (
                        <Stamp label="You're confirmed" color={TEAL} bg="rgba(0,120,191,0.1)" />
                      ) : (
                        <button
                          type="button"
                          className="riso-btn"
                          onClick={() => onConfirm(a.id, round.id)}
                          style={{
                            fontFamily: ARCHIVO,
                            fontWeight: 700,
                            fontSize: 14,
                            color: "#FFFFFF",
                            background: TEAL,
                            border: `1.5px solid ${INK}`,
                            borderRadius: 6,
                            padding: "8px 16px",
                            boxShadow: `3px 3px 0 ${RED}`,
                            cursor: "pointer",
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
                const chip = urgencyChip(d);
                return (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="riso-row block" style={{ ...printCard, padding: "16px 18px" }}>
                    <div className="flex items-center gap-4">
                      <CompanyTile name={d.company.name} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 16, color: INK }}>
                          {d.role_title} — {d.company.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3">
                          <PrintDots matched={d.match.matched} total={d.match.total} />
                          <span style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>Apply by {d.deadline_ist}</span>
                        </div>
                      </div>
                      <Stamp
                        label={chip.label}
                        color={chip.urgent ? RED : "#8A6100"}
                        bg={chip.urgent ? "rgba(255,77,46,0.12)" : "rgba(242,169,0,0.18)"}
                      />
                    </div>
                  </Link>
                );
              })}

              {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                <div style={{ ...printCard, padding: "16px 18px", position: "relative", overflow: "hidden" }}>
                  <span aria-hidden className="absolute inset-0" style={{ ...halftone(TEAL), opacity: 0.12 }} />
                  <p className="relative" style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 16, color: INK }}>
                    A quiet day. That's fine — seasons have quiet days.
                  </p>
                  <p className="relative" style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
                    New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                  </p>
                </div>
              )}
            </div>
            <div className="mt-4">
              <Link
                href="/student/drives"
                className="riso-btn"
                style={{
                  display: "inline-block",
                  fontFamily: ARCHIVO,
                  fontWeight: 700,
                  fontSize: 14,
                  color: INK,
                  background: CARD,
                  border: `1.5px solid ${INK}`,
                  borderRadius: 6,
                  padding: "9px 18px",
                  boxShadow: `3px 3px 0 ${TEAL}`,
                }}
              >
                See all company drives →
              </Link>
            </div>
          </section>
        </div>

        {/* right rail */}
        <div className="min-w-0 space-y-6">
          <section className="riso-in riso-in-3" style={{ ...printCard, padding: "20px 22px" }}>
            <h3 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 17, color: INK }}>Applications at a glance</h3>
            {applications.length === 0 ? (
              <p style={{ fontSize: 13, color: MUTED, marginTop: 6, lineHeight: 1.5 }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="block">
                    <div className="flex items-center gap-3" style={{ borderBottom: `1.5px dotted #C9BBA0`, paddingBottom: 10 }}>
                      <CompanyTile name={a.drive.company} size={36} />
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 14, color: INK }}>{a.drive.company}</p>
                        <p style={{ fontFamily: MONO, fontSize: 11, color: MUTED }}>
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
              <Link href="/student/applications" style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: TEAL }}>
                View all applications →
              </Link>
            </div>
          </section>

          <section className="riso-in riso-in-3" style={{ ...printCard, padding: "20px 22px", position: "relative", overflow: "hidden" }}>
            <span aria-hidden className="absolute inset-0" style={{ ...halftone(SUN), opacity: 0.18 }} />
            <div className="relative">
              <h3 style={{ fontFamily: ARCHIVO, fontWeight: 800, fontSize: 17, color: INK }}>Today's small win</h3>
              {prepare ? (
                <>
                  <p style={{ fontFamily: ARCHIVO, fontWeight: 700, fontSize: 15, color: INK, marginTop: 6 }}>
                    30 minutes of {prepare.skill} basics
                  </p>
                  <p style={{ fontSize: 13, color: MUTED, marginTop: 2, lineHeight: 1.5 }}>
                    {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                  </p>
                </>
              ) : (
                <p style={{ fontSize: 13, color: MUTED, marginTop: 6, lineHeight: 1.5 }}>
                  Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/student/prepare"
                  className="riso-btn"
                  style={{
                    display: "inline-block",
                    fontFamily: ARCHIVO,
                    fontWeight: 700,
                    fontSize: 13,
                    color: "#FFFFFF",
                    background: TEAL,
                    border: `1.5px solid ${INK}`,
                    borderRadius: 6,
                    padding: "7px 14px",
                    boxShadow: `3px 3px 0 ${RED}`,
                  }}
                >
                  Open prepare
                </Link>
                <Link
                  href="/student/mock-interview"
                  className="riso-btn"
                  style={{
                    display: "inline-block",
                    fontFamily: ARCHIVO,
                    fontWeight: 700,
                    fontSize: 13,
                    color: INK,
                    background: CARD,
                    border: `1.5px solid ${INK}`,
                    borderRadius: 6,
                    padding: "7px 14px",
                    boxShadow: `3px 3px 0 ${TEAL}`,
                  }}
                >
                  Mock interview
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
