// brutal style home: loud blocks, hard shadows, sticker energy
"use client";

import Link from "next/link";
import { CompanyTile } from "@/components/vibe";
import { DriveSummary } from "@/lib/types";
import { HomeViewProps } from "./types";

// flat block colors, no softness anywhere
const INK = "#111111";
const ACCENT = "#FF4911";
const SUNNY = "#FFC900";
const SKY = "#4D9FFF";
const MINT = "#3DD68C";
const CREAM = "#FFF6E9";

const archivo = "var(--font-archivo), sans-serif";
const mono = "var(--font-mono), monospace";

// every card gets the same ink border + hard shadow
const card: React.CSSProperties = {
  background: "#FFFFFF",
  border: `2.5px solid ${INK}`,
  borderRadius: 4,
  boxShadow: `6px 6px 0 ${INK}`,
};

// deadline urgency picks the sticker color
function stickerFor(drive: DriveSummary) {
  const num = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const hours = drive.time_left.includes("hour") ? num : num * 24;
  if (hours <= 48) return { bg: ACCENT, color: "#FFFFFF" };
  if (hours <= 24 * 7) return { bg: SUNNY, color: INK };
  return { bg: SKY, color: INK };
}

// little star burst, pure decoration
function Burst({ color = ACCENT, size = 34 }: { color?: string; size?: number }) {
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
function FramedTile({ name, size = 48 }: { name: string; size?: number }) {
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

export function HomeBrutal(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, roundApps, confirmedRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  const statBlocks = [
    { label: "Applied", value: stats.applied, bg: ACCENT, color: "#FFFFFF", note: "First click is the hardest" },
    { label: "In rounds", value: stats.inRounds, bg: SUNNY, color: INK, note: "Rounds open after shortlists" },
    { label: "Offers", value: stats.offers, bg: SKY, color: INK, note: "Waiting for your answer" },
  ];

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
          font-family: ${archivo}; font-weight: 800; font-size: 14px;
          padding: 10px 18px; cursor: pointer; text-decoration: none;
          transition: transform .12s steps(2), box-shadow .12s steps(2);
        }
        .br-btn:hover { transform: translate(-2px,-2px); box-shadow: 6px 6px 0 ${INK}; }
        .br-btn:active { transform: translate(4px,4px); box-shadow: 0 0 0 ${INK}; }
        .br-cardlink { display: block; transition: transform .12s steps(2); }
        .br-cardlink:hover { transform: translate(-2px,-2px); }
        .br-cardlink:hover > div { box-shadow: 8px 8px 0 ${INK} !important; }
        @media (prefers-reduced-motion: reduce) {
          .br-pop { animation: none; }
          .br-btn, .br-cardlink { transition: none; }
        }
      `}</style>

      {/* hero: poster headline + giant readiness block */}
      <section className="br-pop relative" style={{ ...card, padding: "28px 28px 30px" }}>
        {/* tape strip on top */}
        <span
          aria-hidden
          style={{
            position: "absolute",
            top: -13,
            left: 36,
            width: 120,
            height: 24,
            background: SUNNY,
            border: `2px solid ${INK}`,
            transform: "rotate(-2deg)",
          }}
        />
        <div className="flex flex-wrap items-start gap-8">
          <div className="min-w-[260px] flex-1">
            <Sticker label={`${greeting}, ${firstName}`} bg={MINT} rotate={-1.5} />
            <h1
              style={{
                marginTop: 16,
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: "clamp(32px, 4.4vw, 44px)",
                lineHeight: 1.02,
                textTransform: "uppercase",
                letterSpacing: "-0.01em",
              }}
            >
              {headline}
            </h1>
            <p style={{ marginTop: 14, maxWidth: 560, fontSize: 16, lineHeight: 1.55 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div style={{ marginTop: 20 }}>
                <Link
                  href={heroCta.href}
                  className="br-btn"
                  style={{ background: ACCENT, color: "#FFFFFF", textTransform: "uppercase" }}
                >
                  {heroCta.label} →
                </Link>
              </div>
            )}
          </div>

          {/* readiness: giant numeral in a yellow block */}
          <div
            style={{
              background: SUNNY,
              border: `2.5px solid ${INK}`,
              borderRadius: 4,
              boxShadow: `6px 6px 0 ${INK}`,
              padding: "18px 24px 16px",
              textAlign: "center",
              position: "relative",
              minWidth: 190,
            }}
          >
            <span style={{ position: "absolute", top: -16, right: -14 }}>
              <Burst color={stats.offers > 0 ? MINT : ACCENT} size={36} />
            </span>
            <div
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: 72,
                lineHeight: 1,
              }}
            >
              {totalDone}/{totalFields}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: mono,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {ready ? "Ready to apply" : `Next: add ${nextNeededLabel ?? "your details"}`}
            </div>
            <div style={{ marginTop: 12 }}>
              <Sticker
                label={stats.offers > 0 ? "Placed!" : ready ? "Ready!" : "Almost!"}
                bg={stats.offers > 0 ? MINT : "#FFFFFF"}
                rotate={-3}
              />
            </div>
          </div>
        </div>
      </section>

      {/* stats: three loud color blocks */}
      <section className="br-pop mt-8 grid gap-5 sm:grid-cols-3" style={{ animationDelay: "0.05s" }}>
        {statBlocks.map((s) => (
          <div
            key={s.label}
            style={{
              background: s.bg,
              color: s.color,
              border: `2.5px solid ${INK}`,
              borderRadius: 4,
              boxShadow: `6px 6px 0 ${INK}`,
              padding: "16px 20px",
            }}
          >
            <div style={{ fontFamily: archivo, fontWeight: 900, fontSize: 48, lineHeight: 1 }}>
              {s.value}
            </div>
            <div
              style={{
                marginTop: 6,
                fontFamily: mono,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {s.label}
            </div>
            <div style={{ marginTop: 4, fontSize: 13 }}>{s.note}</div>
          </div>
        ))}
      </section>

      {/* journey: chunky blocks on a thick ink line */}
      <section className="br-pop mt-8" style={{ ...card, padding: "22px 24px", animationDelay: "0.1s" }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            style={{
              fontFamily: archivo,
              fontWeight: 900,
              fontSize: 22,
              textTransform: "uppercase",
            }}
          >
            Your placement journey
          </h2>
          <span style={{ fontFamily: mono, fontSize: 12 }}>
            {stats.applied} applied · {stats.inRounds} in rounds · {stats.offers} offer
            {stats.offers === 1 ? "" : "s"}
          </span>
        </div>
        <div className="mt-5 flex flex-wrap items-stretch" style={{ gap: 0 }}>
          {stages.map((stage, i) => (
            <div key={stage.label} className="flex items-center" style={{ flex: "1 1 140px" }}>
              <div
                style={{
                  flex: 1,
                  border: `2.5px solid ${INK}`,
                  borderRadius: 4,
                  boxShadow: `4px 4px 0 ${INK}`,
                  padding: "12px 14px",
                  background:
                    stage.state === "done" ? MINT : stage.state === "current" ? ACCENT : "#FFFFFF",
                  color: stage.state === "current" ? "#FFFFFF" : INK,
                }}
              >
                <div style={{ fontFamily: archivo, fontWeight: 900, fontSize: 20, lineHeight: 1 }}>
                  {stage.state === "done" ? "✓" : i + 1}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: archivo,
                    fontWeight: 800,
                    fontSize: 14,
                    textTransform: "uppercase",
                  }}
                >
                  {stage.label}
                </div>
                <div style={{ fontFamily: mono, fontSize: 11, marginTop: 2 }}>{stage.detail}</div>
              </div>
              {i < stages.length - 1 && (
                <span
                  aria-hidden
                  style={{ width: 22, height: 5, background: INK, flexShrink: 0 }}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          {/* next moves */}
          <section className="br-pop" style={{ animationDelay: "0.15s" }}>
            <div className="flex items-center gap-3">
              <h2
                style={{
                  fontFamily: archivo,
                  fontWeight: 900,
                  fontSize: 24,
                  textTransform: "uppercase",
                }}
              >
                Your next moves
              </h2>
              <Burst color={SUNNY} size={28} />
            </div>

            <div className="mt-4 space-y-5">
              {pendingOffers.map((o) => (
                <Link key={o.id} href="/student/offers" className="br-cardlink">
                  <div style={{ ...card, padding: "16px 18px", position: "relative" }}>
                    <span style={{ position: "absolute", top: -12, right: 16 }}>
                      <Sticker label="Offer!" bg={MINT} rotate={3} />
                    </span>
                    <div className="flex items-center gap-4">
                      <FramedTile name={o.drive.company} />
                      <div className="min-w-0 flex-1">
                        <div style={{ fontFamily: archivo, fontWeight: 800, fontSize: 16 }}>
                          Offer from {o.drive.company} — {o.drive.role_title}
                        </div>
                        <div style={{ fontFamily: mono, fontSize: 12, marginTop: 4 }}>
                          Respond by {o.expires_ist}. Take your time, read every line.
                        </div>
                      </div>
                      <span
                        aria-hidden
                        style={{
                          fontFamily: archivo,
                          fontWeight: 900,
                          fontSize: 22,
                          background: MINT,
                          border: `2px solid ${INK}`,
                          borderRadius: 3,
                          padding: "2px 10px",
                          boxShadow: `3px 3px 0 ${INK}`,
                        }}
                      >
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}

              {roundApps.map((a) => {
                const round = a.next_round!;
                const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                return (
                  <div
                    key={a.id}
                    style={{ ...card, padding: "16px 18px", background: "#FFE89A", position: "relative" }}
                  >
                    <span style={{ position: "absolute", top: -12, right: 16 }}>
                      <Sticker label="Round day" bg={SUNNY} rotate={-3} />
                    </span>
                    <div className="flex flex-wrap items-center gap-4">
                      <FramedTile name={a.drive.company} />
                      <div className="min-w-0 flex-1">
                        <div style={{ fontFamily: archivo, fontWeight: 800, fontSize: 16 }}>
                          {round.name} — {a.drive.company}
                        </div>
                        <div style={{ fontFamily: mono, fontSize: 12, marginTop: 4 }}>
                          {round.scheduled_at_ist ?? "Date coming soon"} · {a.drive.role_title}
                        </div>
                      </div>
                      {confirmed ? (
                        <Sticker label="You're confirmed ✓" bg={MINT} rotate={-2} />
                      ) : (
                        <button
                          type="button"
                          className="br-btn"
                          style={{ background: ACCENT, color: "#FFFFFF", textTransform: "uppercase" }}
                          onClick={() => onConfirm(a.id, round.id)}
                        >
                          I'll be there
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {eligibleDrives.slice(0, 3).map((d) => {
                const sticker = stickerFor(d);
                return (
                  <Link key={d.id} href={`/student/drives/${d.id}`} className="br-cardlink">
                    <div style={{ ...card, padding: "16px 18px", position: "relative" }}>
                      <span style={{ position: "absolute", top: -12, right: 16 }}>
                        <Sticker label={d.time_left} bg={sticker.bg} color={sticker.color} rotate={-3} />
                      </span>
                      <div className="flex items-center gap-4">
                        <FramedTile name={d.company.name} />
                        <div className="min-w-0 flex-1">
                          <div style={{ fontFamily: archivo, fontWeight: 800, fontSize: 16 }}>
                            {d.role_title} — {d.company.name}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-3">
                            <SkillBlocks matched={d.match.matched} total={d.match.total} />
                            <span style={{ fontFamily: mono, fontSize: 12 }}>
                              Apply by {d.deadline_ist}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}

              {pendingOffers.length === 0 && roundApps.length === 0 && eligibleDrives.length === 0 && (
                <div style={{ ...card, padding: "18px 20px", background: CREAM }}>
                  <div style={{ fontFamily: archivo, fontWeight: 800, fontSize: 16 }}>
                    A quiet day. That's fine — seasons have quiet days.
                  </div>
                  <p style={{ marginTop: 6, fontSize: 14, lineHeight: 1.55 }}>
                    New drives land here the moment your placement cell publishes them. Meanwhile,
                    one small prep session keeps you sharp.
                  </p>
                </div>
              )}
            </div>

            <div style={{ marginTop: 20 }}>
              <Link
                href="/student/drives"
                className="br-btn"
                style={{ background: "#FFFFFF", color: INK, textTransform: "uppercase" }}
              >
                See all company drives →
              </Link>
            </div>
          </section>
        </div>

        {/* right rail */}
        <div className="min-w-0 space-y-6">
          <section className="br-pop" style={{ ...card, padding: "20px 22px", animationDelay: "0.2s" }}>
            <h3
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: 18,
                textTransform: "uppercase",
              }}
            >
              Applications at a glance
            </h3>
            {applications.length === 0 ? (
              <p style={{ marginTop: 10, fontSize: 14, lineHeight: 1.55 }}>
                Nothing applied yet. Your first application is the hardest click — after that, it
                gets easier.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {applications.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="br-cardlink">
                    <div
                      style={{
                        border: `2px solid ${INK}`,
                        borderRadius: 3,
                        boxShadow: `3px 3px 0 ${INK}`,
                        padding: "10px 12px",
                        background: "#FFFFFF",
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <FramedTile name={a.drive.company} size={36} />
                        <div className="min-w-0 flex-1">
                          <div style={{ fontFamily: archivo, fontWeight: 800, fontSize: 14 }}>
                            {a.drive.company}
                          </div>
                          <div style={{ fontFamily: mono, fontSize: 11, marginTop: 2 }}>
                            {statusWords[a.status] ?? a.status}
                            {a.next_round ? ` · next: ${a.next_round.name}` : ""}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <Link
                href="/student/applications"
                className="br-btn"
                style={{ background: SKY, color: INK, padding: "8px 14px", fontSize: 13 }}
              >
                View all applications
              </Link>
            </div>
          </section>

          {/* small win: sky block */}
          <section
            className="br-pop"
            style={{
              background: SKY,
              border: `2.5px solid ${INK}`,
              borderRadius: 4,
              boxShadow: `6px 6px 0 ${INK}`,
              padding: "20px 22px",
              animationDelay: "0.25s",
              position: "relative",
            }}
          >
            <span style={{ position: "absolute", top: -14, right: 14 }}>
              <Burst color={SUNNY} size={30} />
            </span>
            <h3
              style={{
                fontFamily: archivo,
                fontWeight: 900,
                fontSize: 18,
                textTransform: "uppercase",
              }}
            >
              Today's small win
            </h3>
            {prepare ? (
              <>
                <div style={{ marginTop: 10, fontFamily: archivo, fontWeight: 800, fontSize: 16 }}>
                  30 minutes of {prepare.skill} basics
                </div>
                <p style={{ marginTop: 6, fontSize: 14, lineHeight: 1.55 }}>
                  {prepare.company} lists it, your profile doesn't yet. One focused session closes
                  that gap.
                </p>
              </>
            ) : (
              <p style={{ marginTop: 10, fontSize: 14, lineHeight: 1.55 }}>
                Your skills cover the drives you're eligible for. Keep them sharp with a mock
                interview.
              </p>
            )}
            <div className="flex flex-wrap gap-3" style={{ marginTop: 16 }}>
              <Link
                href="/student/prepare"
                className="br-btn"
                style={{ background: ACCENT, color: "#FFFFFF", padding: "8px 14px", fontSize: 13 }}
              >
                Open prepare
              </Link>
              <Link
                href="/student/mock-interview"
                className="br-btn"
                style={{ background: "#FFFFFF", color: INK, padding: "8px 14px", fontSize: 13 }}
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
