// shared vibe pieces: company tiles, readiness ring, journey track, celebration
"use client";

import { useEffect, useState } from "react";

// deep solid tile colors, picked from the company name so a company keeps its color
const tileColors = [
  "#141B34", // midnight
  "#B34A00", // sunrise dark
  "#0F5E5C", // teal
  "#5B2A3C", // plum
  "#1E5631", // forest
  "#7A2E2A", // mahogany
  "#2448D8", // cobalt
  "#6B4E00", // brass dark
];

function tileColor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return tileColors[hash % tileColors.length];
}

function initials(name: string) {
  // camelCase naam se bhi sahi initials: TechNova -> TN, DataWorks -> DW
  const spaced = name.replace(/([a-z])([A-Z])/g, "$1 $2");
  const parts = spaced.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

// colored square with the company initials, like an app icon
export function CompanyTile({
  name,
  size = 48,
}: {
  name: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center font-bold text-white"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: tileColor(name),
        fontSize: size * 0.36,
        letterSpacing: "0.02em",
      }}
    >
      {initials(name)}
    </span>
  );
}

// ring that fills to the profile completeness, with the count in the middle
export function ReadinessRing({
  done,
  total,
  ready,
}: {
  done: number;
  total: number;
  ready: boolean;
}) {
  const [shown, setShown] = useState(0);
  const pct = total === 0 ? 0 : done / total;

  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 150);
    return () => clearTimeout(t);
  }, [pct]);

  const r = 52;
  const circumference = 2 * Math.PI * r;

  return (
    <div className="relative" style={{ width: 132, height: 132 }}>
      <svg width="132" height="132" viewBox="0 0 132 132">
        <circle
          cx="66"
          cy="66"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="10"
        />
        <circle
          cx="66"
          cy="66"
          r={r}
          fill="none"
          stroke={ready ? "#3ECF6E" : "#FF7A1A"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown)}
          transform="rotate(-90 66 66)"
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold leading-none text-white">
          {done}/{total}
        </span>
        <span
          className="mt-1 text-xs font-semibold uppercase tracking-wide"
          style={{ color: ready ? "#3ECF6E" : "#FFB37A" }}
        >
          {ready ? "Ready" : "Almost"}
        </span>
      </div>
    </div>
  );
}

export interface JourneyStage {
  label: string;
  detail: string;
  state: "done" | "current" | "todo";
}

// placement journey as a connected track: profile -> applied -> rounds -> offer
export function JourneyTrack({ stages }: { stages: JourneyStage[] }) {
  return (
    <div className="flex items-start">
      {stages.map((stage, i) => (
        <div key={stage.label} className="relative flex-1">
          {i < stages.length - 1 && (
            <span
              aria-hidden
              className="absolute left-1/2 top-[15px] h-[3px] w-full rounded"
              style={{
                background:
                  stage.state === "done" ? "#3ECF6E" : "var(--color-border)",
              }}
            />
          )}
          <div className="relative flex flex-col items-center text-center">
            <span
              className="flex items-center justify-center rounded-full text-sm font-bold"
              style={{
                width: 32,
                height: 32,
                background:
                  stage.state === "done"
                    ? "#3ECF6E"
                    : stage.state === "current"
                      ? "#FF7A1A"
                      : "var(--color-background-muted)",
                color:
                  stage.state === "todo"
                    ? "var(--color-text-secondary)"
                    : stage.state === "current"
                      ? "#16181D"
                      : "#0B2E16",
                boxShadow:
                  stage.state === "current"
                    ? "0 0 0 5px #FFE9D6"
                    : undefined,
              }}
            >
              {stage.state === "done" ? "✓" : i + 1}
            </span>
            <span className="mt-2 text-sm font-semibold">{stage.label}</span>
            <span
              className="text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {stage.detail}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// little confetti burst for big moments (apply success, offer)
export function Celebration() {
  const pieces = [
    { left: "8%", delay: "0s", color: "#FF7A1A", size: 8 },
    { left: "18%", delay: "0.15s", color: "#3ECF6E", size: 7 },
    { left: "30%", delay: "0.05s", color: "#FFD23F", size: 9 },
    { left: "42%", delay: "0.25s", color: "#6D8BFF", size: 7 },
    { left: "54%", delay: "0.1s", color: "#FF7A1A", size: 8 },
    { left: "66%", delay: "0.3s", color: "#3ECF6E", size: 7 },
    { left: "78%", delay: "0.02s", color: "#FFD23F", size: 9 },
    { left: "90%", delay: "0.2s", color: "#FF6B9D", size: 7 },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="pp-confetti"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 0.6,
            background: p.color,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );
}

// skill match as filled dots, e.g. 3 of 4
export function SkillDots({ matched, total }: { matched: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${matched} of ${total} listed skills`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block rounded-full"
          style={{
            width: 8,
            height: 8,
            background: i < matched ? "#3ECF6E" : "var(--color-border-emphasized)",
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>
        {matched} of {total} skills
      </span>
    </span>
  );
}
