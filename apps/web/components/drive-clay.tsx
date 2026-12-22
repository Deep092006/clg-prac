"use client";

import { CSSProperties, ReactNode } from "react";

// shared clay bits for the drive new/edit pages

export const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  mintTint: "#E4FAF0",
  butterTint: "#FFF6DE",
  skyTint: "#EAF5FF",
  white: "#FFFFFF",
};

export const fredoka = "var(--font-fredoka), sans-serif";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
export function clay(bg: string, radius = 32, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

// smaller clay recipe for chips and pills
export function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// big puffy action button, violet primary or soft white
export function ClayButton({
  children,
  onClick,
  disabled,
  soft,
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  soft?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`clay-btn min-h-[52px] rounded-full px-7 text-[16px] font-semibold ${className}`}
      style={{
        ...(soft ? clay(C.white, 999) : clay(C.violet, 999, true)),
        color: soft ? C.ink : "#FFFFFF",
        fontFamily: fredoka,
        border: "none",
        cursor: disabled ? "wait" : "pointer",
        opacity: disabled ? 0.65 : 1,
      }}
    >
      {children}
    </button>
  );
}

// mobile sticky bottom bar: one big button, profile-style
export function MobileActionBar({
  children,
  note,
}: {
  children: ReactNode;
  note?: string;
}) {
  return (
    <div className="lg:hidden">
      <div
        style={{
          position: "sticky",
          // sit above the admin mobile bottom nav
          bottom: "calc(104px + env(safe-area-inset-bottom))",
          zIndex: 20,
          marginTop: 20,
          ...clay(C.white, 999),
          padding: 8,
        }}
      >
        {children}
      </div>
      {note && (
        <p className="mt-2 text-center text-[12.5px]" style={{ color: C.muted }}>
          {note}
        </p>
      )}
    </div>
  );
}
