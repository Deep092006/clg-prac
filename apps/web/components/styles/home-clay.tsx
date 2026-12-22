// clay style home: soft 3d puffy surfaces, everything looks touchable
// layout + metrics follow the figma frame "Clay version — Student Home (Desktop)" (66:2)
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, ChevronRight, Clock3, Menu, Route, Send, Sparkles, Star, Target, Zap } from "lucide-react";
import { CompanyTile, JourneyStage, SkillDots } from "@/components/vibe";
import { DriveSummary, packageText } from "@/lib/types";
import { HomeViewProps } from "./types";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  peachTint: "#FFE9E1",
  peachText: "#9A3F0E",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  mintText: "#14532D",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  butterText: "#6B4E00",
  skyTint: "#EAF5FF",
  skyText: "#1D4E79",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const mono = "var(--font-mono), monospace";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 32, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

// smaller clay recipe for chips and small pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({
  children,
  href,
  onClick,
  tone = "violet",
  disabled = false,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: "violet" | "soft";
  disabled?: boolean;
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    padding: "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 16,
    color: tone === "violet" ? "#FFFFFF" : C.ink,
    cursor: disabled ? "wait" : "pointer",
    opacity: disabled ? 0.65 : 1,
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
  };
  if (href) {
    return (
      <Link href={href} className="clay-btn" style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

// little puffy chip for labels
function PuffyChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "7px 14px",
        fontSize: 13,
        fontWeight: 700,
        color,
        whiteSpace: "normal",
        lineHeight: 1.35,
        maxWidth: "100%",
      }}
    >
      {children}
    </span>
  );
}

// mono chip on the right of a next-move row (countdowns and day tags)
function MonoChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 34,
        padding: "0 14px",
        fontFamily: mono,
        fontSize: 12.5,
        fontWeight: 700,
        color,
        whiteSpace: "normal",
        lineHeight: 1.35,
        textAlign: "center",
        maxWidth: "100%",
      }}
    >
      {children}
    </span>
  );
}

// countdown chip color follows how close the deadline is
function urgencyColors(hours: number) {
  if (hours <= 48) return { bg: C.peach, color: "#7A2E14" };
  if (hours <= 24 * 7) return { bg: C.butter, color: C.butterText };
  return { bg: C.skyTint, color: C.skyText };
}

function urgency(drive: DriveSummary) {
  const hours = Number(drive.time_left.replace(/[^0-9.]/g, "")) || 0;
  const totalHours = drive.time_left.includes("hour") ? hours : hours * 24;
  return urgencyColors(totalHours);
}

// "2 days left" from the api -> rough hours for chip color
function hoursFromWords(words: string) {
  if (words === "Deadline passed") return 0;
  const count = Number(words.replace(/[^0-9.]/g, "")) || 0;
  if (words.includes("minute")) return count / 60;
  if (words.includes("hour")) return count;
  return count * 24;
}

// readiness as a big puffy orb with a soft progress ring
function ReadinessOrb({ done, total, ready, loading }: { done: number; total: number; ready: boolean; loading: boolean }) {
  const pct = total === 0 ? 0 : done / total;

  // numbers still settling: show a soft pulsing orb, never a wrong fraction
  if (loading) {
    return (
      <div className="relative shrink-0" style={{ width: 150, height: 150 }} aria-label="Loading your readiness">
        <div
          className="clay-orb animate-pulse absolute"
          style={{
            inset: 16,
            borderRadius: "50%",
            background: "radial-gradient(circle at 32% 26%, #EAE4FF, #C4B0FF 55%, #9B84F2)",
            boxShadow:
              "inset 8px 8px 16px rgba(255,255,255,0.45), inset -8px -8px 16px rgba(0,0,0,0.16), 10px 14px 22px rgba(90,70,180,0.3)",
          }}
        />
      </div>
    );
  }

  // ring band from the file: outer ellipse 150, inner 118 -> stroke 16, r 67
  const r = 67;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: 150, height: 150 }}>
      <svg width="150" height="150" viewBox="0 0 150 150" aria-hidden>
        <circle cx="75" cy="75" r={r} fill="none" stroke={C.lavender} strokeWidth="16" />
        <circle
          cx="75"
          cy="75"
          r={r}
          fill="none"
          stroke={ready ? "#2FA97C" : C.violet}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          transform="rotate(-90 75 75)"
          style={{ transition: `stroke-dashoffset 1s ${SPRING}` }}
        />
      </svg>
      <div
        className="clay-orb absolute flex flex-col items-center justify-center text-center"
        style={{
          inset: 16,
          borderRadius: "50%",
          background: ready
            ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)"
            : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
          boxShadow:
            "inset 8px 8px 16px rgba(255,255,255,0.45), inset -8px -8px 16px rgba(0,0,0,0.16), 10px 14px 22px rgba(90,70,180,0.3)",
          color: "#FFFFFF",
        }}
      >
        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1 }}>
          {done}/{total}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", marginTop: 6 }}>
          {ready ? "READY" : "ALMOST"}
        </span>
      </div>
    </div>
  );
}

// one next-move row: tile, title + sub, chip or button on the right
function MoveRow({
  href,
  tile,
  title,
  sub,
  right,
  bg = C.white,
}: {
  href?: string;
  tile: ReactNode;
  title: string;
  sub: ReactNode;
  right?: ReactNode;
  bg?: string;
}) {
  const inner = (
    <div className="p-[18px_20px] sm:p-[22px]" style={{ ...clay(bg, 30), minHeight: 92 }}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-[20px]">
        <div className="flex min-w-0 flex-1 items-center" style={{ gap: 20 }}>
          {tile}
          <div className="min-w-0 flex-1">
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, lineHeight: 1.25 }}>{title}</p>
            <div style={{ fontSize: 13.5, color: C.muted, lineHeight: "19px", marginTop: 4 }}>{sub}</div>
          </div>
        </div>
        {right ? <div className="pl-[68px] sm:pl-0">{right}</div> : null}
      </div>
    </div>
  );
  if (href) {
    return (
      <Link href={href} className="clay-row block" style={{ textDecoration: "none", color: C.ink }}>
        {inner}
      </Link>
    );
  }
  return inner;
}

// colored square tile with an icon, same size and radius as a company tile
function IconTile({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <span
      aria-hidden
      style={{
        ...claySmall(bg),
        borderRadius: 13,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 48,
        height: 48,
        flexShrink: 0,
        color: "#FFFFFF",
      }}
    >
      {children}
    </span>
  );
}


// figma date chip is short: "Wed 23 Dec · 10 AM IST"
function shortDate(words: string | null) {
  if (!words) return "Date coming soon";
  return words.replace(",", " ·").replace(":00", "");
}

function weekdayLong(words: string | null | undefined) {
  const day = words?.split(" ")[0];
  const names: Record<string, string> = {
    Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday",
    Fri: "Friday", Sat: "Saturday", Sun: "Sunday",
  };
  return day ? names[day] ?? "today" : "today";
}

function workModeText(drive: DriveSummary) {
  const mode = drive.work_mode.toLowerCase().replace(/^./, (c) => c.toUpperCase());
  return drive.location ? `${mode} · ${drive.location}` : mode;
}

// one see-more row on mobile: icon circle, title, sub, chevron
function MobileSeeRow({
  href, icon, title, sub, iconBg = C.lavenderPale, iconColor = C.violet,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  sub: string;
  iconBg?: string;
  iconColor?: string;
}) {
  return (
    <Link
      href={href}
      className="clay-row flex items-center"
      style={{
        ...clay(C.white, 30),
        minHeight: 76,
        padding: "14px 18px",
        gap: 16,
        color: C.ink,
        textDecoration: "none",
      }}
    >
      <span
        aria-hidden
        style={{
          ...claySmall(iconBg),
          width: 44,
          height: 44,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: iconColor,
        }}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block truncate"
          style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16, lineHeight: "21px" }}
        >
          {title}
        </span>
        <span
          className="block truncate"
          style={{ fontSize: 13, color: C.muted, lineHeight: "17px", marginTop: 7 }}
        >
          {sub}
        </span>
      </span>
      <ChevronRight size={22} color={C.violet} style={{ flexShrink: 0 }} />
    </Link>
  );
}

export function HomeClay(p: HomeViewProps) {
  const {
    firstName, greeting, headline, seniorLine, heroCta, ready,
    totalDone, totalFields, nextNeededLabel, stages, stats,
    pendingOffers, acceptedOffer, roundApps, confirmedRounds, pendingRounds, onConfirm,
    eligibleDrives, applications, prepare, statusWords,
  } = p;

  // one source of truth: every count, stage and note below reads these
  const appliedCount = applications.length;
  const inRoundsCount = applications.filter(
    (a) => a.status === "IN_ROUNDS" || a.status === "SHORTLISTED",
  ).length;
  const offersCount = stats.offers;
  const withdrawnCount = applications.filter((a) => a.status === "WITHDRAWN").length;

  // placed means an offer was accepted (the offer stage carries it when
  // the applications list is empty, like the demo data)
  const acceptedApp = applications.find((a) => a.status === "ACCEPTED");
  const offerStage = stages.find((s) => s.label === "Offer");
  const placed = acceptedApp !== undefined || offerStage?.detail === "Accepted — placed";

  // company name: from the accepted application, else the senior line names it
  const seniorCompany = seniorLine.match(/^You accepted (.+?)\./)?.[1];
  const placedCompany = acceptedApp?.drive.company ?? seniorCompany ?? null;
  const placedRole = acceptedOffer?.drive.role_title ?? acceptedApp?.drive.role_title ?? null;
  const joinSkill = prepare?.skill ?? "your core stack";

  const appliedNote = placed
    ? "Season complete"
    : appliedCount > 0
      ? "Sent — now we wait and prep"
      : "First click is the hardest";

  const inRoundsNote = inRoundsCount > 0
    ? "Rounds live — prep time"
    : placed
      ? "All rounds cleared"
      : "Rounds open after shortlists";

  const offersNote = placed
    ? "Placed — offer accepted"
    : pendingOffers.length > 0
      ? "Waiting for your answer"
      : offersCount > 0
        ? "On record — check your offers"
        : "The goal — keep going";

  const statTiles = [
    { label: "Applied", value: appliedCount, bg: C.skyTint, note: appliedNote, noteColor: C.skyText, icon: Send },
    { label: "In rounds", value: inRoundsCount, bg: C.butterTint, note: inRoundsNote, noteColor: C.butterText, icon: Target },
    { label: "Offers", value: offersCount, bg: C.mintTint, note: offersNote, noteColor: C.mintText, icon: Star },
  ];

  // journey stages agree with the same counts: done only when data proves it
  const derivedStages: JourneyStage[] = stages.map((stage) => {
    if (stage.label === "Profile ready") {
      return {
        ...stage,
        detail: ready ? "Complete" : `${p.neededDone} of ${p.neededTotal} needed`,
        state: ready ? "done" : "current",
      };
    }
    if (stage.label === "Applied") {
      return {
        ...stage,
        detail: appliedCount > 0
          ? `${appliedCount} application${appliedCount > 1 ? "s" : ""}`
          : placed
            ? "No live applications"
            : "Not yet",
        state: appliedCount > 0 ? "done" : ready && !placed ? "current" : "todo",
      };
    }
    if (stage.label === "In rounds") {
      return {
        ...stage,
        detail: inRoundsCount > 0
          ? `${inRoundsCount} live`
          : placed
            ? "Cleared"
            : appliedCount > 0
              ? "Waiting on shortlists"
              : "Ahead of you",
        state: inRoundsCount > 0 ? "current" : placed ? "done" : "todo",
      };
    }
    if (stage.label === "Offer") {
      return {
        ...stage,
        detail: placed
          ? "Accepted — placed"
          : pendingOffers.length > 0
            ? "Waiting on you"
            : offersCount > 0
              ? "See your offers"
              : "The goal",
        state: placed ? "done" : pendingOffers.length > 0 ? "current" : "todo",
      };
    }
    return stage;
  });

  // wait for readiness numbers to settle so the orb never flashes a wrong fraction
  const [orbSettled, setOrbSettled] = useState(false);

  useEffect(() => {
    setOrbSettled(false);
    const timer = setTimeout(() => setOrbSettled(true), 600);
    return () => clearTimeout(timer);
  }, [totalDone, totalFields, ready]);

  const orbCaption = !orbSettled
    ? "Checking your readiness…"
    : placed
      ? placedCompany
        ? `Placed at ${placedCompany}`
        : "Placed — offer accepted"
      : ready
        ? "Ready to apply"
        : `Next: add ${nextNeededLabel ?? "your details"}`;

  // at a glance: accepted first, then the rest in applied order
  const glanceApps = [...applications]
    .sort((a, b) => (a.status === "ACCEPTED" ? -1 : b.status === "ACCEPTED" ? 1 : 0))
    .slice(0, 4);

  const hasMoves =
    placed || pendingOffers.length > 0 || roundApps.length > 0 || eligibleDrives.length > 0;

  // mobile home follows figma 66:132: one priority, closing drive, counts, see more
  const unconfirmedRound = roundApps.find(
    (a) => !(a.next_round!.attendance_confirmed || confirmedRounds.has(a.next_round!.id)),
  );
  const priorityDrive = eligibleDrives[0];
  const closingDrive =
    eligibleDrives.find((d) => d.id !== priorityDrive?.id) ?? eligibleDrives[0];

  type MobilePriority = {
    bg: string;
    tile: ReactNode;
    title: string;
    sub: string;
    chip: string;
    chipBg: string;
    chipColor: string;
    button: string;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
  };

  let mobilePriority: MobilePriority;
  if (unconfirmedRound) {
    const round = unconfirmedRound.next_round!;
    mobilePriority = {
      bg: C.butterTint,
      tile: <CompanyTile name={unconfirmedRound.drive.company} size={52} />,
      title: `Confirm ${unconfirmedRound.drive.company} round`,
      sub: `${round.name} · ${unconfirmedRound.drive.role_title}`,
      chip: shortDate(round.scheduled_at_ist),
      chipBg: C.butter,
      chipColor: C.butterText,
      button: pendingRounds?.has(round.id) ? "Confirming…" : "Confirm I'll be there",
      onClick: () => onConfirm(unconfirmedRound.id, round.id),
      disabled: pendingRounds?.has(round.id),
    };
  } else if (pendingOffers[0]) {
    const offer = pendingOffers[0];
    mobilePriority = {
      bg: C.mintTint,
      tile: <CompanyTile name={offer.drive.company} size={52} />,
      title: `Offer from ${offer.drive.company}`,
      sub: `${offer.drive.role_title} · read it slowly, then decide`,
      chip: `Respond by ${shortDate(offer.expires_ist)}`,
      chipBg: C.mint,
      chipColor: C.mintText,
      button: "See your offer",
      href: "/student/offers",
    };
  } else if (placed) {
    mobilePriority = {
      bg: C.mintTint,
      tile: <CompanyTile name={placedCompany ?? "Offer"} size={52} />,
      title: "Complete your offer paperwork",
      sub: `${placedCompany ?? "Your company"} · ${placedRole ?? "your role"}`,
      chip: acceptedOffer?.paperwork_time_left
        ? `${acceptedOffer.paperwork_time_left} · ${shortDate(acceptedOffer.paperwork_deadline_ist)}`
        : "Paperwork next",
      chipBg: C.mint,
      chipColor: C.mintText,
      button: "See your offer",
      href: "/student/offers",
    };
  } else if (!ready && nextNeededLabel) {
    mobilePriority = {
      bg: C.lavenderPale,
      tile: (
        <span
          aria-hidden
          style={{
            ...claySmall(C.violet),
            borderRadius: 15,
            width: 52,
            height: 52,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
          }}
        >
          <Check size={24} strokeWidth={2.6} />
        </span>
      ),
      title: "Finish your profile",
      sub: `Add your ${nextNeededLabel} and every drive opens up`,
      chip: `${totalDone} of ${totalFields} ready`,
      chipBg: C.lavender,
      chipColor: C.violetDeep,
      button: `Add ${nextNeededLabel}`,
      href: "/student/profile",
    };
  } else if (priorityDrive) {
    mobilePriority = {
      bg: C.butterTint,
      tile: <CompanyTile name={priorityDrive.company.name} size={52} />,
      title: `Apply to ${priorityDrive.company.name}`,
      sub: `${priorityDrive.role_title} · ${priorityDrive.match.matched} of ${priorityDrive.match.total} listed skills`,
      chip: priorityDrive.time_left,
      chipBg: C.butter,
      chipColor: C.butterText,
      button: "See drive and apply",
      href: `/student/drives/${priorityDrive.id}`,
    };
  } else if (roundApps[0]) {
    const app = roundApps[0];
    mobilePriority = {
      bg: C.mintTint,
      tile: <CompanyTile name={app.drive.company} size={52} />,
      title: `You're confirmed — ${app.drive.company}`,
      sub: `${app.next_round!.name} · ${app.drive.role_title}`,
      chip: shortDate(app.next_round!.scheduled_at_ist),
      chipBg: C.mint,
      chipColor: C.mintText,
      button: "Open application",
      href: `/student/applications/${app.id}`,
    };
  } else {
    mobilePriority = {
      bg: C.lavenderPale,
      tile: (
        <span
          aria-hidden
          style={{
            ...claySmall(C.violet),
            borderRadius: 15,
            width: 52,
            height: 52,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
          }}
        >
          <Sparkles size={23} />
        </span>
      ),
      title: "You're all caught up",
      sub: "No drives need you today. Sharpen one skill instead.",
      chip: "Quiet day",
      chipBg: C.lavender,
      chipColor: C.violetDeep,
      button: "Open prepare",
      href: "/student/prepare",
    };
  }

  const mobileButtonStyle: CSSProperties = {
    ...clay(C.violet, 999, true),
    width: "100%",
    minHeight: 52,
    marginTop: 12,
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 16,
    color: "#FFFFFF",
    textDecoration: "none",
    cursor: mobilePriority.disabled ? "wait" : "pointer",
    opacity: mobilePriority.disabled ? 0.65 : 1,
  };

  const shortStatus: Record<string, string> = {
    APPLIED: "in review",
    SHORTLISTED: "shortlisted",
    IN_ROUNDS: "in rounds",
    OFFERED: "offer waiting",
    ACCEPTED: "placed",
    DECLINED: "offer declined",
    REJECTED: "not selected",
    WITHDRAWN: "withdrawn",
  };
  const statusRank: Record<string, number> = {
    ACCEPTED: 0, OFFERED: 1, IN_ROUNDS: 2, SHORTLISTED: 3, APPLIED: 4,
  };
  const applicationsSub =
    applications.length === 0
      ? "No applications yet · drives are waiting"
      : [...applications]
          .sort((a, b) => (statusRank[a.status] ?? 9) - (statusRank[b.status] ?? 9))
          .slice(0, 2)
          .map(
            (a) =>
              `${a.drive.company.replace(/\s+\d{6,}$/, "")} ${shortStatus[a.status] ?? statusWords[a.status] ?? a.status}`,
          )
          .join(" · ");
  const prepareDay = weekdayLong(roundApps[0]?.next_round?.scheduled_at_ist);

  const mobileHome = (
    <div>
      <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, lineHeight: "23px", margin: 0 }}>
        Do this first
      </h1>

      <section
        className="clay-pop"
        style={{ ...clay(mobilePriority.bg, 32), padding: "20px 20px 14px", marginTop: 7 }}
      >
        <div className="flex items-start" style={{ gap: 14 }}>
          {mobilePriority.tile}
          <div className="min-w-0 flex-1">
            <h2
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 17,
                lineHeight: "22px",
              }}
            >
              {mobilePriority.title}
            </h2>
            <p style={{ fontSize: 13.5, color: C.muted, lineHeight: "18px", marginTop: 6 }}>
              {mobilePriority.sub}
            </p>
          </div>
        </div>

        <span
          style={{
            ...claySmall(mobilePriority.chipBg),
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            minHeight: 36,
            maxWidth: "100%",
            padding: "0 14px",
            marginTop: 10,
            fontFamily: mono,
            fontSize: 12,
            fontWeight: 700,
            color: mobilePriority.chipColor,
          }}
        >
          <CalendarDays size={18} style={{ flexShrink: 0 }} />
          <span className="truncate">{mobilePriority.chip}</span>
        </span>

        {mobilePriority.href ? (
          <Link href={mobilePriority.href} className="clay-btn" style={mobileButtonStyle}>
            {mobilePriority.button}
          </Link>
        ) : (
          <button
            type="button"
            className="clay-btn"
            style={mobileButtonStyle}
            onClick={mobilePriority.onClick}
            disabled={mobilePriority.disabled}
          >
            {mobilePriority.button}
          </button>
        )}
      </section>

      <h2
        style={{
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 18,
          lineHeight: "23px",
          margin: "56px 0 0",
        }}
      >
        Closing soon
      </h2>

      {closingDrive ? (
        <Link
          href={`/student/drives/${closingDrive.id}`}
          className="clay-row block"
          style={{ color: C.ink, textDecoration: "none", marginTop: 7 }}
        >
          <section style={{ ...clay(C.peachTint, 32), padding: "20px 20px 6px" }}>
            <div className="flex items-start" style={{ gap: 14 }}>
              <CompanyTile name={closingDrive.company.name} size={52} />
              <div className="min-w-0 flex-1">
                <h3
                  className="truncate"
                  style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, lineHeight: "22px" }}
                >
                  {closingDrive.company.name} — {closingDrive.role_title}
                </h3>
                <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 6 }}>
                  <span
                    style={{
                      ...claySmall(C.mint),
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      minHeight: 28,
                      padding: "0 12px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: C.mintText,
                    }}
                  >
                    <Check size={15} strokeWidth={3} /> Eligible
                  </span>
                  <span style={{ fontSize: 13, color: C.muted }}>{workModeText(closingDrive)}</span>
                </div>
              </div>
              <ChevronRight size={22} color={C.violet} style={{ flexShrink: 0, marginTop: 12 }} />
            </div>

            <div className="flex flex-wrap items-center" style={{ gap: 14, marginTop: 20 }}>
              <span
                style={{
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 17,
                  lineHeight: "22px",
                  color: C.violetDeep,
                }}
              >
                {packageText(closingDrive.package_min_lpa, closingDrive.package_max_lpa)}
              </span>
              {closingDrive.match.total > 0 && (
                <span className="inline-flex items-center" style={{ gap: 7 }}>
                  {Array.from({ length: Math.min(closingDrive.match.total, 8) }).map((_, i) => (
                    <span
                      key={i}
                      aria-hidden
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        background: i < closingDrive.match.matched ? "#2FA97C" : C.lavender,
                      }}
                    />
                  ))}
                  <span style={{ fontSize: 12.5, color: C.muted, marginLeft: 3 }}>
                    {closingDrive.match.matched} of {closingDrive.match.total} skills
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center" style={{ gap: 14, marginTop: 6 }}>
              <span
                style={{
                  ...claySmall(urgency(closingDrive).bg),
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 32,
                  padding: "0 14px",
                  fontFamily: mono,
                  fontSize: 12,
                  fontWeight: 700,
                  color: urgency(closingDrive).color,
                }}
              >
                {closingDrive.time_left}
              </span>
              <span
                className="inline-flex items-center"
                style={{ gap: 6, fontSize: 12, fontWeight: 600, color: C.peachText }}
              >
                <Clock3 size={17} /> Apply by {closingDrive.deadline_ist}
              </span>
            </div>
          </section>
        </Link>
      ) : (
        <section style={{ ...clay(C.white, 32), padding: 20, marginTop: 7 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
            No eligible drive is closing soon
          </p>
          <p style={{ fontSize: 13.5, color: C.muted, lineHeight: "19px", marginTop: 6 }}>
            New drives land here the moment your placement cell publishes them.
          </p>
          <Link
            href="/student/drives"
            style={{
              display: "inline-block",
              marginTop: 12,
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 15,
              color: C.violetDeep,
              textDecoration: "none",
            }}
          >
            See all company drives →
          </Link>
        </section>
      )}

      <section
        aria-label="Your counts"
        className="relative grid"
        style={{
          ...clay(C.white, 32),
          gridTemplateColumns: "136px 130px 1fr",
          minHeight: 96,
          padding: "16px 0 20px",
          marginTop: 52,
        }}
      >
        <span aria-hidden className="absolute" style={{ left: 136, top: 22, width: 2, height: 52, background: C.lavender, borderRadius: 999 }} />
        <span aria-hidden className="absolute" style={{ left: 266, top: 22, width: 2, height: 52, background: C.lavender, borderRadius: 999 }} />
        {[
          { icon: Send, value: appliedCount, label: "Applied", color: C.skyText, pad: 24 },
          { icon: Target, value: inRoundsCount, label: "In rounds", color: C.butterText, pad: 18 },
          { icon: Star, value: offersCount, label: "Offers", color: C.mintText, pad: 18 },
        ].map((stat) => {
          const IconComp = stat.icon;
          return (
            <div key={stat.label} style={{ paddingLeft: stat.pad, minWidth: 0 }}>
              <div className="flex items-center" style={{ gap: 8 }}>
                <IconComp size={18} color={C.violet} />
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 26, lineHeight: "34px" }}>
                  {stat.value}
                </span>
              </div>
              <p style={{ fontSize: 13.5, fontWeight: 600, color: stat.color, lineHeight: "18px", marginTop: 4 }}>
                {stat.label}
              </p>
            </div>
          );
        })}
      </section>

      <h2
        style={{
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 18,
          lineHeight: "23px",
          margin: "54px 0 0",
        }}
      >
        See more
      </h2>
      <div className="flex flex-col" style={{ gap: 12, marginTop: 9 }}>
        <MobileSeeRow
          href="/student/profile"
          icon={<Route size={22} />}
          title="Readiness & journey"
          sub={`${totalDone}/${totalFields} ready · ${ready ? "profile complete" : `next: add ${nextNeededLabel ?? "your details"}`}`}
        />
        <MobileSeeRow
          href="/student/applications"
          icon={<Send size={22} />}
          title="Your applications"
          sub={applicationsSub}
        />
        <MobileSeeRow
          href="/student/prepare"
          icon={<Sparkles size={22} />}
          title={`Prepare for ${prepareDay}`}
          sub={
            prepare
              ? `${prepare.skill} basics for ${prepare.company}`
              : "Technical round prep, in one place"
          }
          iconBg={C.butterTint}
          iconColor={C.butterText}
        />
      </div>

      <div className="flex justify-center" style={{ marginTop: 52 }}>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("placepath:open-menu"))}
          style={{
            ...claySmall(C.lavenderPale),
            width: 220,
            minHeight: 40,
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
            color: C.violetDeep,
            cursor: "pointer",
          }}
        >
          <Menu size={19} /> Tap ☰ for all sections
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
        .clay-pop-4 { animation-delay: .24s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .clay-btn { transition: transform .18s ${SPRING}, box-shadow .18s ease; }
        .clay-btn:hover { transform: translateY(-2px) scale(1.02); }
        .clay-btn:active {
          transform: scale(.96);
          box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2) !important;
        }
        .clay-row { transition: transform .2s ${SPRING}; }
        .clay-row:hover { transform: translateY(-3px); }
        .clay-glance { transition: background .15s ease; }
        .clay-glance:hover { background: #EAE4FF !important; }
        .clay-orb { animation: clayBreathe 5s ease-in-out infinite; }
        @keyframes clayBreathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop, .clay-orb { animation: none !important; }
          .clay-btn, .clay-row, .clay-glance { transition: none !important; }
        }
      `}</style>

      <div className="lg:hidden">{mobileHome}</div>

      <div className="hidden lg:block">
      {/* hero: big puffy panel with the readiness orb */}
      <section className="clay-pop p-[24px_20px_20px] sm:p-[28px_36px_22px]" style={{ ...clay(C.white, 36) }}>
        <div className="flex flex-wrap" style={{ gap: 32, alignItems: "flex-start" }}>
          <div className="min-w-[260px] flex-1">
            {/* greeting chip: fixed 212x32 in the figma frame */}
            <span
              style={{
                ...claySmall(C.lavender),
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 212,
                height: 32,
                fontSize: 13,
                fontWeight: 700,
                color: C.violetDeep,
                whiteSpace: "nowrap",
              }}
            >
              {greeting}, {firstName}
            </span>
            <h1
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 38,
                lineHeight: "44px",
                marginTop: 18,
              }}
            >
              {headline}
            </h1>
            <p style={{ color: C.muted, fontSize: 15.5, lineHeight: "24px", marginTop: 6, maxWidth: 560 }}>
              {seniorLine}
            </p>
            {heroCta && (
              <div style={{ marginTop: 6 }}>
                <PuffyButton href={heroCta.href}>{heroCta.label} →</PuffyButton>
              </div>
            )}
          </div>
          <div className="flex flex-col items-center" style={{ paddingRight: 10, marginTop: -4 }}>
            <ReadinessOrb done={totalDone} total={totalFields} ready={ready} loading={!orbSettled} />
            <p style={{ fontSize: 13.5, color: C.muted, marginTop: 14 }}>{orbCaption}</p>
          </div>
        </div>
      </section>

      {/* journey: puffy blobs on a soft track */}
      <section className="clay-pop clay-pop-1 p-[26px_16px_20px] sm:p-[26px_36px_20px]" style={{ ...clay(C.white, 36), marginTop: 24 }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>Your placement journey</h2>
          <p style={{ fontSize: 13.5, color: C.muted }}>
            {appliedCount} applied · {inRoundsCount} in rounds · {offersCount} offer{offersCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="relative" style={{ marginTop: 16 }}>
          {/* soft track behind the blobs: file track spans x406..1306 of the 1120 panel */}
          <span
            aria-hidden
            className="absolute"
            style={{
              left: "clamp(24px, 7%, 74px)",
              right: "clamp(24px, 7%, 74px)",
              top: 22,
              height: 12,
              borderRadius: 999,
              background: C.lavenderPale,
              boxShadow: "inset 3px 3px 6px rgba(43,33,69,0.08)",
            }}
          />
          {/* blob pitch 280 in the file: centers 140/420/700/980 of the panel */}
          <div className="relative flex justify-between px-2 sm:px-[76px]">
            {derivedStages.map((stage, i) => {
              const isCurrent = stage.state === "current";
              const isDone = stage.state === "done";
              return (
                <div key={stage.label} className="flex flex-col items-center text-center" style={{ width: 120, flexShrink: 1, minWidth: 0 }}>
                  <span
                    className="flex items-center justify-center"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                      background: isDone
                        ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)"
                        : isCurrent
                          ? "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)"
                          : C.lavenderPale,
                      boxShadow: isCurrent
                        ? "inset 6px 6px 10px rgba(255,255,255,0.4), inset -6px -6px 10px rgba(0,0,0,0.18), 10px 14px 20px rgba(90,70,180,0.35)"
                        : "inset 5px 5px 9px rgba(255,255,255,0.65), inset -5px -5px 9px rgba(43,33,69,0.08), 7px 9px 14px rgba(90,70,180,0.16)",
                      color: stage.state === "todo" ? C.muted : "#FFFFFF",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 18,
                    }}
                  >
                    {isDone ? <Check size={20} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="text-[13px] sm:text-[15px]" style={{ fontFamily: fredoka, fontWeight: 600, marginTop: 8 }}>
                    {stage.label}
                  </span>
                  <span className="text-[11px] sm:text-[12.5px]" style={{ color: C.muted, marginTop: 2 }}>{stage.detail}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* stats: three puffy pastel tiles */}
      <section className="clay-pop clay-pop-2 grid gap-6 sm:grid-cols-3" style={{ marginTop: 24 }}>
        {statTiles.map((t) => {
          const IconComp = t.icon;
          return (
            <div key={t.label} style={{ ...clay(t.bg, 32), padding: "26px 26px 17px", minHeight: 140 }}>
              <div className="flex items-center" style={{ gap: 14 }}>
                <span
                  aria-hidden
                  style={{
                    ...claySmall(C.white),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 44,
                    height: 44,
                    color: C.violet,
                    flexShrink: 0,
                  }}
                >
                  <IconComp size={18} strokeWidth={2.2} />
                </span>
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 44, lineHeight: 1 }}>
                  {t.value}
                </span>
              </div>
              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16, display: "block", marginTop: 14 }}>
                {t.label}
              </span>
              <span style={{ fontSize: 13, color: t.noteColor, display: "block", marginTop: 4 }}>{t.note}</span>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]" style={{ marginTop: 30 }}>
        <div className="min-w-0">
          {/* next moves */}
          <section className="clay-pop clay-pop-3">
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Your next moves</h2>
            <p style={{ fontSize: 14.5, color: C.muted, marginTop: 4 }}>Tap one. That&apos;s the whole plan for today.</p>
            <div className="flex flex-col" style={{ gap: 14, marginTop: 18 }}>
              {placed ? (
                <>
                  {/* placed: paperwork, document check, joining prep */}
                  <MoveRow
                    href="/student/offers"
                    tile={<CompanyTile name={placedCompany ?? "Offer"} size={48} />}
                    title="Complete your offer paperwork"
                    sub={
                      acceptedOffer?.paperwork_deadline_ist
                        ? `${placedCompany} · ${placedRole} — upload documents by ${acceptedOffer.paperwork_deadline_ist}`
                        : `${placedCompany ?? "Your company"} · ${placedRole ?? "your role"} — your placement cell will share the document list and deadline.`
                    }
                    right={
                      acceptedOffer?.paperwork_time_left ? (
                        <MonoChip {...urgencyColors(hoursFromWords(acceptedOffer.paperwork_time_left))}>
                          {acceptedOffer.paperwork_time_left}
                        </MonoChip>
                      ) : (
                        <MonoChip bg={C.skyTint} color={C.skyText}>
                          Paperwork
                        </MonoChip>
                      )
                    }
                  />
                  <MoveRow
                    href="/student/offers"
                    tile={
                      <IconTile bg="#0F5E5C">
                        <Check size={22} strokeWidth={2.6} />
                      </IconTile>
                    }
                    title="Document verification"
                    sub="Keep originals ready. The placement cell confirms your slot by email."
                    right={
                      <MonoChip bg={C.skyTint} color={C.skyText}>
                        This week
                      </MonoChip>
                    }
                  />
                  <MoveRow
                    href="/student/prepare"
                    tile={
                      <IconTile bg="#5B2A3C">
                        <Sparkles size={20} />
                      </IconTile>
                    }
                    title="Prep for joining"
                    sub={`30 minutes of ${joinSkill} basics, then stop for the day.`}
                    right={
                      <MonoChip bg={C.mint} color={C.mintText}>
                        Today
                      </MonoChip>
                    }
                  />
                </>
              ) : (
                <>
                  {pendingOffers.map((o) => (
                    <MoveRow
                      key={o.id}
                      href="/student/offers"
                      bg={C.mintTint}
                      tile={<CompanyTile name={o.drive.company} size={48} />}
                      title={`Offer from ${o.drive.company} — ${o.drive.role_title}`}
                      sub={`Respond by ${o.expires_ist}. Take your time, read every line.`}
                      right={
                        <PuffyChip bg={C.mint} color={C.mintText}>
                          🎉 Offer
                        </PuffyChip>
                      }
                    />
                  ))}

                  {roundApps.map((a) => {
                    const round = a.next_round!;
                    const confirmed = round.attendance_confirmed || confirmedRounds.has(round.id);
                    return (
                      <MoveRow
                        key={a.id}
                        bg={C.butterTint}
                        tile={<CompanyTile name={a.drive.company} size={48} />}
                        title={`${round.name} — ${a.drive.company}`}
                        sub={`${round.scheduled_at_ist ?? "Date coming soon"} · ${a.drive.role_title}`}
                        right={
                          confirmed ? (
                            <PuffyChip bg={C.mint} color={C.mintText}>
                              ✓ You&apos;re confirmed
                            </PuffyChip>
                          ) : (
                            <PuffyButton
                              disabled={pendingRounds?.has(round.id)}
                              onClick={() => onConfirm(a.id, round.id)}
                            >
                              {pendingRounds?.has(round.id) ? "Confirming…" : "I'll be there"}
                            </PuffyButton>
                          )
                        }
                      />
                    );
                  })}

                  {eligibleDrives.slice(0, 3).map((d) => {
                    const chip = urgency(d);
                    return (
                      <MoveRow
                        key={d.id}
                        href={`/student/drives/${d.id}`}
                        tile={<CompanyTile name={d.company.name} size={48} />}
                        title={`${d.role_title} — ${d.company.name}`}
                        sub={
                          <span className="flex flex-wrap items-center" style={{ gap: 12 }}>
                            <SkillDots matched={d.match.matched} total={d.match.total} />
                            <span>Apply by {d.deadline_ist}</span>
                          </span>
                        }
                        right={<MonoChip {...chip}>{d.time_left}</MonoChip>}
                      />
                    );
                  })}
                </>
              )}

              {!hasMoves && (
                <div style={{ ...clay(C.lavenderPale, 30), padding: "22px 26px" }}>
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                    A quiet day. That&apos;s fine — seasons have quiet days.
                  </p>
                  <p style={{ fontSize: 14, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
                    New drives land here the moment your placement cell publishes them. Meanwhile, one small prep session keeps you sharp.
                  </p>
                </div>
              )}
            </div>

            {applications.length > 0 ? (
              <div style={{ marginTop: 36 }}>
                <Link
                  href="/student/applications"
                  style={{
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 15,
                    color: C.violetDeep,
                    textDecoration: "none",
                  }}
                >
                  View all applications →
                </Link>
              </div>
            ) : (
              <div style={{ marginTop: 20 }}>
                <PuffyButton href="/student/drives" tone="soft">
                  See all company drives →
                </PuffyButton>
              </div>
            )}
          </section>
        </div>

        {/* right rail */}
        <div className="min-w-0 flex flex-col" style={{ gap: 16 }}>
          <section className="clay-pop clay-pop-3" style={{ ...clay(C.white, 32), padding: "22px 20px 17px" }}>
            <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, paddingLeft: 6 }}>Applications at a glance</h3>
            {applications.length === 0 ? (
              <p style={{ fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
                {placed
                  ? placedCompany
                    ? `You're placed at ${placedCompany}. No live applications right now — your offer is the record of how you got here.`
                    : "You're placed. No live applications right now — your offer is the record of how you got here."
                  : pendingOffers.length > 0
                    ? `An offer from ${pendingOffers[0].drive.company} is waiting for your answer. No live applications listed right now.`
                    : "Nothing applied yet. Your first application is the hardest click — after that, it gets easier."}
              </p>
            ) : (
              <>
                <div className="flex flex-col" style={{ gap: 6, marginTop: 12 }}>
                  {glanceApps.map((a) => (
                    <Link
                      key={a.id}
                      href={`/student/applications/${a.id}`}
                      className="clay-glance"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        height: 28,
                        padding: "0 12px 0 16px",
                        borderRadius: 999,
                        background: C.lavenderPale,
                        textDecoration: "none",
                        color: C.ink,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {a.drive.company} · {a.drive.role_title}
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: a.status === "ACCEPTED" ? C.mintText : C.muted,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {statusWords[a.status] ?? a.status}
                      </span>
                    </Link>
                  ))}
                </div>
                {placed && withdrawnCount > 0 && (
                  <p style={{ fontSize: 12.5, color: C.muted, marginTop: 12 }}>
                    Others withdrew when you accepted.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="clay-pop clay-pop-4" style={{ ...clay(C.butterTint, 32), padding: "24px 26px 28px" }}>
            <div className="flex items-center" style={{ gap: 14 }}>
              <span
                aria-hidden
                style={{
                  ...claySmall(C.white),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 44,
                  height: 44,
                  color: C.butterText,
                  flexShrink: 0,
                }}
              >
                <Zap size={18} fill="currentColor" />
              </span>
              <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>Today&apos;s small win</h3>
            </div>
            {placed ? (
              <>
                <p style={{ fontSize: 15, fontWeight: 600, marginTop: 10 }}>
                  30 minutes of {joinSkill} basics
                </p>
                <p style={{ fontSize: 13.5, color: C.butterText, lineHeight: "20px", marginTop: 6 }}>
                  {placedCompany
                    ? `Your ${placedCompany} team uses it daily. One focused session, then enjoy the evening.`
                    : "Your team uses it daily. One focused session, then enjoy the evening."}
                </p>
              </>
            ) : prepare ? (
              <>
                <p style={{ fontSize: 15, fontWeight: 600, marginTop: 10 }}>
                  30 minutes of {prepare.skill} basics
                </p>
                <p style={{ fontSize: 13.5, color: C.butterText, lineHeight: "20px", marginTop: 6 }}>
                  {prepare.company} lists it, your profile doesn&apos;t yet. One focused session closes that gap.
                </p>
                <div className="flex flex-wrap gap-3" style={{ marginTop: 16 }}>
                  <PuffyButton href="/student/prepare">Open prepare</PuffyButton>
                  <PuffyButton href="/student/mock-interview" tone="soft">
                    Mock interview
                  </PuffyButton>
                </div>
              </>
            ) : (
              <>
                <p style={{ fontSize: 13.5, color: C.butterText, lineHeight: "20px", marginTop: 14 }}>
                  Your skills cover the drives you&apos;re eligible for. Keep them sharp with a mock interview.
                </p>
                <div className="flex flex-wrap gap-3" style={{ marginTop: 16 }}>
                  <PuffyButton href="/student/prepare">Open prepare</PuffyButton>
                  <PuffyButton href="/student/mock-interview" tone="soft">
                    Mock interview
                  </PuffyButton>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
      </div>
    </div>
  );
}
