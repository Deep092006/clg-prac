// pop style home: material 3 expressive energy, tonal color roles, spring motion
"use client";

import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { CompanyTile } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// flat role colors, m3 tonal system: saturated accents on soft tint containers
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

// hours left from "3 days left" style text
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;
  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

// m3 expressive: wavy progress means "in progress"
function WavyProgress({ pct, color }: { pct: number; color: string }) {
  const width = 260;
  const filled = Math.max(0, Math.min(1, pct)) * width;
  const wave = (w: number) => {
    let d = "M0 6";
    for (let x = 0; x < w; x += 10) d += ` q 5 -7 10 0`;
    return d;
  };
  return (
    <svg width={width} height="14" viewBox={`0 0 ${width} 14`} aria-hidden className="max-w-full">
      <path d={wave(width)} fill="none" stroke="#E3DDF7" strokeWidth="4" strokeLinecap="round" />
      <path
        d={wave(filled)}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        className="pop-wave"
      />
    </svg>
  );
}

// scalloped cookie blob behind the readiness numeral
function CookieBlob({ color }: { color: string }) {
  const bumps = 9;
  const r = 52;
  const pts: string[] = [];
  for (let i = 0; i <= bumps * 2; i++) {
    const a = (i / (bumps * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r - 9;
    pts.push(`${i === 0 ? "M" : "L"}${(60 + rr * Math.cos(a)).toFixed(1)} ${(60 + rr * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden className="pop-spin-slow">
      <path d={pts.join(" ") + " Z"} fill={color} />
    </svg>
  );
}

// deadline chip with a live ticking feel: pulsing dot + mono countdown text
function CountdownChip({ drive }: { drive: DriveSummary }) {
  const hours = hoursLeft(drive.time_left);
  const urgent = hours !== null && hours < 48;
  const soon = hours !== null && hours <= 24 * 7;
  const bg = urgent ? C.coral : soon ? C.sunny : C.indigoTint;
  const fg = urgent ? "#FFFFFF" : soon ? "#6B4A00" : C.indigoDeep;
  return (
    <span
      className="inline-flex items-center gap-2 whitespace-nowrap"
      style={{
        background: bg,
        color: fg,
        borderRadius: 999,
        padding: "7px 14px",
        fontFamily: mono,
        fontSize: 12.5,
        fontWeight: 700,
      }}
    >
      <span
        aria-hidden
        className={urgent || soon ? "pop-pulse" : undefined}
        style={{ width: 7, height: 7, borderRadius: 999, background: fg, display: "inline-block" }}
      />
      {urgent ? `${drive.time_left} — go now` : drive.time_left}
    </span>
  );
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
            width: 9,
            height: 9,
            borderRadius: 999,
            background: i < matched ? C.teal : "#D9D3F2",
            display: "inline-block",
          }}
        />
      ))}
      <span style={{ marginLeft: 6, fontSize: 12.5, color: C.muted, fontFamily: pub }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}

export function HomePop(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const pct = totalFields === 0 ? 0 : totalDone / totalFields;
  const hasMoves = pendingOffers.length > 0 || roundApps.length > 0 || eligibleDrives.length > 0;

  return (
    <div style={{ fontFamily: pub, color: C.ink }}>
      <style>{`
        @keyframes popIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes popPulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.5); opacity: .55; } }
        @keyframes popSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes popWaveFlow { from { stroke-dashoffset: 40; } to { stroke-dashoffset: 0; } }
        @keyframes popNumeral { 0% { transform: scale(.4); } 60% { transform: scale(1.12); } 100% { transform: scale(1); } }
        .pop-in { animation: popIn .55s ${SPRING} both; }
        .pop-in-1 { animation-delay: .06s; } .pop-in-2 { animation-delay: .12s; }
        .pop-in-3 { animation-delay: .18s; } .pop-in-4 { animation-delay: .24s; }
        .pop-pulse { animation: popPulse 1.4s ease-in-out infinite; }
        .pop-spin-slow { animation: popSpin 40s linear infinite; }
        .pop-wave { stroke-dasharray: 6 4; animation: popWaveFlow 1.2s linear infinite; }
        .pop-numeral { animation: popNumeral .7s ${SPRING} both; display: inline-block; }
        .pop-card { transition: transform .25s ${SPRING}; }
        .pop-card:hover { transform: scale(1.015) translateY(-2px); }
        .pop-press { transition: transform .15s ${SPRING}; }
        .pop-press:active { transform: scale(.96); }
        @media (prefers-reduced-motion: reduce) {
          .pop-in, .pop-pulse, .pop-spin-slow, .pop-wave, .pop-numeral { animation: none !important; }
        }
      `}</style>

      {/* hero: bold indigo container, sunny pill cta */}
      <section
        className="pop-in relative overflow-hidden"
        style={{ background: C.indigo, borderRadius: 32, padding: "30px 32px", color: "#FFFFFF" }}
      >
        <div
          aria-hidden
          style={{
            position: "absolute", right: -40, top: -40, width: 180, height: 180,
            borderRadius: "46% 54% 58% 42% / 48% 44% 56% 52%", background: "rgba(255,255,255,0.12)",
          }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute", right: 110, bottom: -60, width: 120, height: 120,
            borderRadius: "58% 42% 44% 56% / 52% 58% 42% 48%", background: "rgba(255,197,49,0.35)",
          }}
        />
        <div className="relative flex flex-wrap items-center gap-8">
          <div style={{ flex: "1 1 320px", minWidth: 260 }}>
            <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#CFC8FF" }}>
              {greeting}, {firstName}
            </p>
            <h1 style={{ fontFamily: sora, fontSize: 38, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.02em", marginTop: 8 }}>
              {headline}
            </h1>
            <p style={{ marginTop: 12, fontSize: 16, lineHeight: 1.55, color: "rgba(255,255,255,0.82)", maxWidth: 560 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div style={{ marginTop: 22 }}>
                <Link
                  href={heroCta.href}
                  className="pop-press inline-flex items-center gap-2"
                  style={{
                    background: C.sunny, color: "#3D2C00", borderRadius: 999,
                    padding: "13px 26px", fontFamily: sora, fontWeight: 700, fontSize: 15,
                    textDecoration: "none", boxShadow: "0 6px 0 #D9A400",
                  }}
                >
                  {heroCta.label} <span aria-hidden>→</span>
                </Link>
              </div>
            )}
          </div>

          {/* readiness: cookie blob + big numeral + wavy progress */}
          <div
            style={{
              background: C.tealTint, borderRadius: 28, padding: "20px 24px",
              color: C.ink, minWidth: 300, flex: "0 1 340px",
            }}
          >
            <div className="flex items-center gap-4">
              <div className="relative" style={{ width: 120, height: 120, flexShrink: 0 }}>
                <CookieBlob color={ready ? C.teal : C.sunny} />
                <span
                  className="pop-numeral"
                  style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: sora, fontSize: 27, fontWeight: 800, color: "#FFFFFF", zIndex: 2, letterSpacing: "-0.02em" }}
                >
                  {totalDone}/{totalFields}
                </span>
              </div>
              <div>
                <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 17 }}>
                  {ready ? "Ready to apply" : "Almost there"}
                </p>
                <p style={{ fontSize: 13.5, color: C.muted, marginTop: 4, lineHeight: 1.45 }}>
                  {ready
                    ? "Your profile clears the bar. Now it's about picking your moment."
                    : `One more thing: add ${nextNeededLabel ?? "your details"} and you're in.`}
                </p>
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <WavyProgress pct={pct} color={ready ? C.teal : C.indigo} />
              <p style={{ fontSize: 12, color: C.muted, marginTop: 6, fontFamily: mono }}>
                {ready ? "profile complete — wavy line, steady heart" : "still moving — the wave means in progress"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* journey: chunky connected pills */}
      <section className="pop-in pop-in-1" style={{ background: C.white, borderRadius: 28, padding: "22px 26px", marginTop: 20, border: `2px solid ${C.indigoTint}` }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontFamily: sora, fontSize: 20, fontWeight: 700 }}>Your placement journey</h2>
          <p style={{ fontSize: 13.5, color: C.muted }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer{stats.offers === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap" style={{ gap: 8, marginTop: 16 }}>
          {stages.map((stage, i) => {
            const done = stage.state === "done";
            const current = stage.state === "current";
            return (
              <div
                key={stage.label}
                className="flex items-center"
                style={{
                  flex: "1 1 160px",
                  background: done ? C.teal : current ? C.indigo : C.indigoTint,
                  color: done || current ? "#FFFFFF" : C.muted,
                  borderRadius: 999,
                  padding: "12px 18px",
                  gap: 10,
                  transform: current ? "scale(1.03)" : undefined,
                  boxShadow: current ? "0 8px 20px rgba(91,77,255,0.30)" : undefined,
                  transition: `transform .3s ${SPRING}`,
                }}
              >
                <span
                  aria-hidden
                  className="flex items-center justify-center"
                  style={{
                    width: 28, height: 28, borderRadius: 999, flexShrink: 0,
                    background: done || current ? "rgba(255,255,255,0.22)" : "#FFFFFF",
                    fontFamily: sora, fontWeight: 800, fontSize: 14,
                    color: done || current ? "#FFFFFF" : C.indigo,
                  }}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span>
                  <span style={{ display: "block", fontFamily: sora, fontWeight: 700, fontSize: 14.5, lineHeight: 1.15 }}>{stage.label}</span>
                  <span style={{ display: "block", fontSize: 12, opacity: 0.85 }}>{stage.detail}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* stats: three tonal mini-cards, one role color each */}
      <section className="pop-in pop-in-2 grid gap-4 sm:grid-cols-3" style={{ marginTop: 20 }}>
        {[
          { n: stats.applied, label: "Applications sent", bg: C.indigoTint, fg: C.indigoDeep, accent: C.indigo },
          { n: stats.inRounds, label: "In rounds right now", bg: C.coralTint, fg: C.coralDeep, accent: C.coral },
          { n: stats.offers, label: stats.offers === 1 ? "Offer in hand" : "Offers in hand", bg: C.tealTint, fg: C.tealDeep, accent: C.teal },
        ].map((s) => (
          <div key={s.label} className="pop-card" style={{ background: s.bg, borderRadius: 24, padding: "18px 22px" }}>
            <span className="pop-numeral" style={{ fontFamily: sora, fontSize: 46, fontWeight: 800, lineHeight: 1, color: s.accent }}>
              {s.n}
            </span>
            <p style={{ marginTop: 6, fontWeight: 600, fontSize: 14, color: s.fg }}>{s.label}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]" style={{ marginTop: 24 }}>
        {/* next moves: action cards, big tap targets */}
        <section className="pop-in pop-in-3 min-w-0">
          <h2 style={{ fontFamily: sora, fontSize: 22, fontWeight: 700 }}>Your next moves</h2>
          <p style={{ fontSize: 14, color: C.muted, marginTop: 4 }}>Tap one. That's the whole plan for today.</p>
          <div className="space-y-4" style={{ marginTop: 16 }}>
            {pendingOffers.map((o) => (
              <Link key={o.id} href="/student/offers" className="pop-card pop-press block" style={{ textDecoration: "none" }}>
                <div style={{ background: C.tealTint, borderRadius: 26, padding: "20px 22px", border: `2px solid ${C.teal}` }}>
                  <div className="flex flex-wrap items-center gap-4">
                    <CompanyTile name={o.drive.company} size={54} />
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 18, color: C.ink }}>
                        Offer from {o.drive.company} — {o.drive.role_title}
                      </p>
                      <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                        Respond by {o.expires_ist}. Take your time, read every line.
                      </p>
                    </div>
                    <span style={{ background: C.teal, color: "#FFFFFF", borderRadius: 999, padding: "9px 18px", fontFamily: sora, fontWeight: 700, fontSize: 13.5 }}>
                      Offer — decide
                    </span>
                  </div>
                </div>
              </Link>
            ))}

            {roundApps.map((a) => {
              const round = a.next_round!;
              const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
              return (
                <div key={a.id} className="pop-card" style={{ background: C.white, borderRadius: 26, padding: "20px 22px", border: `2px solid ${C.indigoTint}` }}>
                  <div className="flex flex-wrap items-center gap-4">
                    <CompanyTile name={a.drive.company} size={54} />
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 18 }}>
                        {round.name} — {a.drive.company}
                      </p>
                      <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                        {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                      </p>
                    </div>
                    {confirmed ? (
                      <span style={{ background: C.tealTint, color: C.tealDeep, borderRadius: 999, padding: "9px 18px", fontFamily: sora, fontWeight: 700, fontSize: 13.5 }}>
                        ✓ You're confirmed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onConfirm(a.id, round.id)}
                        className="pop-press"
                        style={{
                          background: C.indigo, color: "#FFFFFF", border: "none", cursor: "pointer",
                          borderRadius: 999, padding: "13px 24px", fontFamily: sora, fontWeight: 700, fontSize: 14.5,
                          boxShadow: "0 5px 0 #3D2FB8", minHeight: 48,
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
              const hours = hoursLeft(d.time_left);
              const urgent = hours !== null && hours < 48;
              return (
                <Link key={d.id} href={`/student/drives/${d.id}`} className="pop-card pop-press block" style={{ textDecoration: "none" }}>
                  <div
                    style={{
                      background: urgent ? C.coralTint : C.white,
                      borderRadius: 26, padding: "20px 22px",
                      border: `2px solid ${urgent ? C.coral : C.indigoTint}`,
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <CompanyTile name={d.company.name} size={54} />
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 18, color: C.ink }}>
                          {d.role_title} — {d.company.name}
                        </p>
                        <div className="flex flex-wrap items-center" style={{ gap: 14, marginTop: 6 }}>
                          <SkillDotsPop matched={d.match.matched} total={d.match.total} />
                          <span style={{ fontSize: 12.5, color: C.muted, fontFamily: mono }}>Apply by {d.deadline_ist}</span>
                        </div>
                      </div>
                      <CountdownChip drive={d} />
                    </div>
                  </div>
                </Link>
              );
            })}

            {!hasMoves && (
              <div style={{ background: C.warm, borderRadius: 26, padding: "22px 24px", border: `2px dashed ${C.sunny}` }}>
                <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 17 }}>A quiet day. That's fine — seasons have quiet days.</p>
                <p style={{ fontSize: 14, color: C.muted, marginTop: 5, lineHeight: 1.55 }}>
                  New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                </p>
              </div>
            )}
          </div>
          <div style={{ marginTop: 18 }}>
            <Button label="See all company drives" variant="secondary" href="/student/drives" as={Link} />
          </div>
        </section>

        {/* right rail */}
        <div className="min-w-0 space-y-5">
          <section className="pop-in pop-in-3" style={{ background: C.white, borderRadius: 26, padding: "20px 22px", border: `2px solid ${C.indigoTint}` }}>
            <h3 style={{ fontFamily: sora, fontSize: 17, fontWeight: 700 }}>Applications at a glance</h3>
            {applications.length === 0 ? (
              <p style={{ fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
                Nothing applied yet. Your first application is the hardest click — after that, it gets easier.
              </p>
            ) : (
              <div className="space-y-3" style={{ marginTop: 12 }}>
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="pop-card flex items-center gap-3" style={{ textDecoration: "none", background: C.indigoTint, borderRadius: 18, padding: "12px 14px" }}>
                    <CompanyTile name={a.drive.company} size={38} />
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontFamily: sora, fontWeight: 700, fontSize: 14.5, color: C.ink }}>{a.drive.company}</span>
                      <span style={{ display: "block", fontSize: 12.5, color: C.muted }}>
                        {statusWords[a.status] ?? a.status}
                        {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
            <div style={{ marginTop: 14 }}>
              <Button label="View all applications" variant="ghost" size="sm" href="/student/applications" as={Link} />
            </div>
          </section>

          <section className="pop-in pop-in-4" style={{ background: C.sunnyTint, borderRadius: 26, padding: "20px 22px", border: `2px solid ${C.sunny}` }}>
            <h3 style={{ fontFamily: sora, fontSize: 17, fontWeight: 700 }}>Today's small win</h3>
            {prepare ? (
              <>
                <p style={{ fontFamily: sora, fontWeight: 700, fontSize: 15.5, marginTop: 8 }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p style={{ fontSize: 14, color: C.muted, marginTop: 4, lineHeight: 1.55 }}>
                  {prepare.company} lists it, your profile doesn't yet. One focused session closes that gap.
                </p>
              </>
            ) : (
              <p style={{ fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock interview.
              </p>
            )}
            <div className="flex flex-wrap gap-2" style={{ marginTop: 16 }}>
              <Link
                href="/student/prepare"
                className="pop-press inline-flex items-center"
                style={{
                  background: C.coral, color: "#FFFFFF", borderRadius: 999, padding: "11px 22px",
                  fontFamily: sora, fontWeight: 700, fontSize: 14, textDecoration: "none", boxShadow: "0 4px 0 #C23E22",
                }}
              >
                Open prepare
              </Link>
              <Button label="Mock interview" variant="ghost" size="sm" href="/student/mock-interview" as={Link} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
