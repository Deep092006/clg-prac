// editorial style drives: a ruled index of companies, deadlines in mono
"use client";

import Link from "next/link";
import { DriveSummary, packageText } from "@/lib/types";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DrivesViewProps } from "./types";

// typefaces for this style
const serif = "var(--font-fraunces), Georgia, serif";
const text = "var(--font-newsreader), Georgia, serif";
const sans = "var(--font-public), system-ui, sans-serif";
const mono = "var(--font-mono), monospace";

const ink = "var(--color-text-primary)";
const muted = "var(--color-text-secondary)";
const hairline = "var(--color-border)";
const oxblood = "var(--color-accent)";
const green = "#1F6B3A";

// "3 days left" -> rough hours, so urgency can turn oxblood in time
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

// "27 Dec 2026, 10:18 AM IST" -> "27 Dec 2026"
function dateOnly(istText: string) {
  return istText.replace(/,\s*\d{1,2}:\d{2}\s*(am|pm)\s*IST$/i, "");
}

// small caps status word, no pill
function StatusWord({ word, color }: { word: string; color: string }) {
  return (
    <span
      style={{
        fontFamily: sans,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color,
      }}
    >
      {word}
    </span>
  );
}

// section header: oxblood number, serif title, hairline above
function SectionHead({ no, title, note }: { no: string; title: string; note?: string }) {
  return (
    <div
      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-4"
      style={{ borderTop: `1px solid ${ink}` }}
    >
      <span style={{ fontFamily: serif, fontSize: 20, color: oxblood }}>{no}</span>
      <h2 style={{ fontFamily: serif, fontSize: 26, fontWeight: 560, color: ink }}>
        {title}
      </h2>
      {note && (
        <span style={{ fontFamily: text, fontStyle: "italic", fontSize: 15, color: muted }}>
          {note}
        </span>
      )}
    </div>
  );
}

export function DrivesEditorial(p: DrivesViewProps) {
  const { groups, visibleCount, eligibleCount, filter, setFilter, search, setSearch } = p;

  const today = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  function driveRow(d: DriveSummary) {
    const hours = hoursLeft(d.time_left);
    const urgent = hours !== null && hours < 48;
    const closed = isClosed(d);

    return (
      <Link
        key={d.id}
        href={`/student/drives/${d.id}`}
        className="block py-5 transition-colors hover:bg-[var(--color-background-muted)]"
        style={{ borderBottom: `1px solid ${hairline}` }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-1">
          <div className="min-w-0" style={{ flex: "1 1 260px" }}>
            <p style={{ fontFamily: serif, fontSize: 21, fontWeight: 560 }}>
              {d.company.name}
            </p>
            <p style={{ fontSize: 14, color: muted }}>
              {d.role_title} · {d.title}
            </p>
          </div>

          <div style={{ flex: "0 1 220px" }}>
            {d.package_min_lpa !== null && (
              <p style={{ fontFamily: mono, fontSize: 14, color: ink }}>
                {packageText(d.package_min_lpa, d.package_max_lpa)}
              </p>
            )}
            <p style={{ fontSize: 13, color: muted }}>
              {d.work_mode}
              {d.location ? ` · ${d.location}` : ""}
              {d.match.total > 0 ? ` · ${d.match.matched} of ${d.match.total} skills` : ""}
            </p>
          </div>

          <div style={{ textAlign: "right" }}>
            <p style={{ fontFamily: mono, fontSize: 13 }}>
              {closed ? `Closed ${dateOnly(d.deadline_ist)}` : dateOnly(d.deadline_ist)}
            </p>
            <p className="mt-1">
              {closed ? (
                <StatusWord word="Closed" color={muted} />
              ) : (
                <>
                  <StatusWord
                    word={d.eligible ? "Eligible" : "Not eligible"}
                    color={d.eligible ? green : oxblood}
                  />
                  <span
                    style={{
                      fontFamily: mono,
                      fontSize: 12,
                      marginLeft: 10,
                      color: urgent ? oxblood : muted,
                      fontWeight: urgent ? 600 : 400,
                    }}
                  >
                    {d.time_left}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div className="pp-rise" style={{ fontFamily: sans, color: ink }}>
      {/* masthead */}
      <header>
        <div style={{ borderTop: `2px solid ${ink}` }} />
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
            }}
          >
            PlacePath — Company Drives
          </span>
          <span style={{ fontFamily: mono, fontSize: 12, color: muted }}>
            {today} · IST
          </span>
        </div>
        <div style={{ borderTop: `1px solid ${hairline}` }} />

        <h1
          className="mt-10"
          style={{
            fontFamily: serif,
            fontSize: "clamp(36px, 4.5vw, 50px)",
            fontWeight: 560,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
          }}
        >
          Company drives
        </h1>
        <p
          className="mt-3"
          style={{
            fontFamily: text,
            fontStyle: "italic",
            fontSize: 18,
            lineHeight: 1.55,
            color: muted,
            maxWidth: 620,
          }}
        >
          {eligibleCount > 0
            ? `${eligibleCount} drive${eligibleCount > 1 ? "s" : ""} match your profile right now. Start with the ones closing soonest.`
            : "Companies hiring from your college. Complete your profile to unlock matches."}
        </p>
      </header>

      {/* search and understated text tabs */}
      <div className="pp-rise pp-rise-1 mt-8 flex flex-wrap items-end gap-x-8 gap-y-4">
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
        <div className="flex gap-6">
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
              style={{
                fontFamily: sans,
                fontSize: 14,
                fontWeight: filter === key ? 600 : 400,
                color: filter === key ? ink : muted,
                borderBottom:
                  filter === key ? `2px solid ${oxblood}` : "2px solid transparent",
                paddingBottom: 3,
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="mt-14" style={{ borderTop: `1px solid ${ink}` }}>
          <p
            className="mt-6"
            style={{
              fontFamily: text,
              fontStyle: "italic",
              fontSize: 18,
              lineHeight: 1.6,
              color: muted,
              maxWidth: 560,
            }}
          >
            No drives here yet. Try a different filter — new drives appear the
            moment your placement cell publishes them, and your profile decides
            which ones match you.
          </p>
          <Link
            href="/student/profile"
            className="mt-4 inline-block"
            style={{ fontSize: 14, fontWeight: 600, color: ink, borderBottom: `2px solid ${oxblood}`, paddingBottom: 2 }}
          >
            Complete your profile →
          </Link>
        </div>
      ) : (
        <div>
          {groups.closingSoon.length > 0 && (
            <section className="pp-rise pp-rise-2 mt-14">
              <SectionHead
                no="01"
                title="Closing soon"
                note="These won't wait. Apply today, polish tomorrow."
              />
              <div className="mt-2">{groups.closingSoon.map(driveRow)}</div>
            </section>
          )}

          {groups.open.length > 0 && (
            <section className="pp-rise pp-rise-3 mt-14">
              <SectionHead no="02" title="Open for you" />
              <div className="mt-2">{groups.open.map(driveRow)}</div>
            </section>
          )}

          {groups.closed.length > 0 && (
            <details className="mt-14">
              <summary className="cursor-pointer" style={{ listStyle: "none" }}>
                <SectionHead no="03" title={`Closed (${groups.closed.length})`} />
              </summary>
              <div className="mt-2" style={{ opacity: 0.65 }}>
                {groups.closed.map(driveRow)}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
