// ats checker: score with explained breakdown plus ai role analysis
// clay styled pass: layout follows the figma design frame
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";

interface Report {
  id: string;
  driveId: string | null;
  score: number;
  band: string;
  createdAt: string;
  report: {
    roleTitle: string;
    companyName: string;
    targetLabel?: string;
    aiStatus?: string;
    components: {
      skills: { points: number; max: number; matched: string[]; missing: string[]; note?: string };
      sections: { points: number; max: number; found: string[]; missing: string[] };
      quantified: { points: number; max: number; withNumbers: number; totalBullets: number };
      contact: { points: number; max: number; checks: { label: string; ok: boolean }[] };
      length: { points: number; max: number; words: number; note: string };
    };
    analysis: {
      verdict: string;
      topFixes: string[];
      weakBullets: { original: string; better: string; why: string }[];
      missingKeywords: string[];
      roleFitNotes: string[];
    } | null;
  };
}

// just the bits we need for the active resume label
interface ResumeItem {
  id: string;
  original_name: string;
  is_active: boolean;
}

const BAND_LABEL: Record<string, string> = {
  STRONG: "Strong",
  OKAY: "Okay",
  NEEDS_WORK: "Needs work",
};

// band chip colors stay readable on their pastel clay backgrounds
const BAND_CHIP: Record<string, { bg: string; color: string }> = {
  STRONG: { bg: "#9BE8C8", color: "#14532D" },
  OKAY: { bg: "#FFE29A", color: "#6B4E00" },
  NEEDS_WORK: { bg: "#FFB59E", color: "#7A2E14" },
};

// clay palette, same as home-clay
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  peachTint: "#FFE9E1",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  skyTint: "#EAF5FF",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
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
  onClick,
  href,
  tone = "violet",
  isLoading = false,
  small = false,
  width,
  fontSize,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "violet" | "soft";
  isLoading?: boolean;
  small?: boolean;
  width?: number;
  fontSize?: number;
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width,
    maxWidth: "100%",
    minHeight: small ? 38 : 48,
    padding: small ? "8px 18px" : "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: fontSize ?? (small ? 14 : 16),
    color: tone === "violet" ? "#FFFFFF" : C.ink,
    cursor: isLoading ? "wait" : "pointer",
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
    opacity: isLoading ? 0.75 : 1,
  };
  if (href) {
    return (
      <NextLink href={href} className="clay-btn" style={style}>
        {children}
      </NextLink>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick} disabled={isLoading}>
      {children}
    </button>
  );
}

// little puffy chip for labels
function PuffyChip({
  bg,
  color,
  children,
  height,
  fontSize = 13,
}: {
  bg: string;
  color: string;
  children: ReactNode;
  height?: number;
  fontSize?: number;
}) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        height,
        padding: height ? "0 14px" : "7px 14px",
        fontSize,
        fontWeight: 700,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// fredoka section heading inside clay panels
function ClayHeading({ children, size = 19 }: { children: ReactNode; size?: number }) {
  return (
    <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: size, color: C.ink, lineHeight: 1.3 }}>
      {children}
    </h3>
  );
}

// "20 Dec 2026" for the checked-against line
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "20 Dec" for the little past-check bars
function fmtShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

const clayStyles = `
  .clay-pop { animation: clayPop .6s ${SPRING} both; }
  .clay-pop-1 { animation-delay: .08s; }
  .clay-pop-2 { animation-delay: .16s; }
  .clay-pop-3 { animation-delay: .24s; }
  @keyframes clayPop {
    from { opacity: 0; transform: scale(.97) translateY(8px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .clay-btn { transition: transform .18s ${SPRING}, box-shadow .18s ease; }
  .clay-btn:hover:not(:disabled) { transform: translateY(-2px) scale(1.02); }
  .clay-btn:active:not(:disabled) {
    transform: scale(.96);
    box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2) !important;
  }
  .clay-ring { transition: stroke-dashoffset 1s ${SPRING}; }
  .clay-bar { transition: width .9s ${SPRING}; }
  .ats-cols { display: grid; grid-template-columns: 640fr 456fr; gap: 24px; align-items: start; }
  @media (max-width: 1180px) { .ats-cols { grid-template-columns: 1fr; } }
  .ats-bullets { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  @media (max-width: 900px) { .ats-bullets { grid-template-columns: 1fr; } }
  .ats-pastbar { transition: transform .18s ${SPRING}; }
  .ats-pastbar:hover { transform: translateY(-2px); }
  .ats-select:focus-visible { outline: 3px solid rgba(106,69,232,.45); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) {
    .clay-pop { animation: none !important; }
    .clay-btn, .clay-ring, .clay-bar, .ats-pastbar { transition: none !important; }
  }
  .ats-m-only, .ats-m-inline { display: none; }
  .ats-chip-group, .ats-chip-row { display: contents; }
  @media (max-width: 1023px) {
    .ats-m-only { display: block; }
    .ats-m-inline { display: inline; }
    .ats-d-only { display: none !important; }
    .ats-root { padding-bottom: 8px; }
    .ats-header { margin-bottom: 16px !important; }
    .ats-root h1 { font-size: 24px !important; line-height: 1.2 !important; }
    .ats-subtitle { font-size: 13.5px !important; margin-top: 4px !important; line-height: 1.45 !important; }
    .ats-checkbar { padding: 20px !important; border-radius: 32px !important; margin-bottom: 16px !important; }
    .ats-check-label { margin-bottom: 10px !important; line-height: 1.4; }
    .ats-active-resume { margin-top: 3px; color: #5F3FE0; font-size: 12.5px; overflow-wrap: anywhere; }
    .ats-check-actions { gap: 12px !important; }
    .ats-select-wrap { width: 100% !important; }
    .ats-select { height: 52px !important; font-size: 16px !important; background: #F1EDFF !important; padding-left: 20px !important; }
    .ats-run-wrap { width: 100%; }
    .ats-checkbar .clay-btn { width: 100% !important; min-height: 54px; }
    .ats-checkbar.has-report .ats-run-wrap { display: none; }
    .ats-builder-link { display: none !important; }
    .ats-report { display: flex; flex-direction: column; gap: 16px; }
    .ats-score { order: 1; padding: 20px !important; border-radius: 32px !important; }
    .ats-score[data-band="STRONG"] { background: #E4FAF0 !important; }
    .ats-score[data-band="OKAY"] { background: #FFF6DE !important; }
    .ats-score[data-band="NEEDS_WORK"] { background: #FFE9E1 !important; }
    .ats-score-row { display: grid !important; grid-template-columns: 132px minmax(0, 1fr); column-gap: 16px; row-gap: 7px; align-items: center; }
    .ats-ring { width: 132px !important; height: 132px !important; grid-column: 1; grid-row: 1 / span 3; align-self: center; }
    .ats-ring-disc { inset: 16px !important; }
    .ats-ring-score { font-size: 40px !important; }
    .ats-score-text { display: contents; }
    .ats-band-heading { grid-column: 2; grid-row: 1; align-self: end; font-family: var(--font-fredoka), sans-serif; font-weight: 600; font-size: 26px; line-height: 1.15; }
    .ats-score[data-band="STRONG"] .ats-band-heading { color: #14532D; }
    .ats-score[data-band="OKAY"] .ats-band-heading { color: #6B4E00; }
    .ats-score[data-band="NEEDS_WORK"] .ats-band-heading { color: #7A2E14; }
    .ats-band-range { grid-column: 2; grid-row: 2; justify-self: start; }
    .ats-band-range > span { min-height: 34px; padding: 7px 14px !important; font-size: 12.5px !important; }
    .ats-checked { grid-column: 2; grid-row: 3; align-self: start; margin-top: 0 !important; font-size: 12.5px !important; line-height: 1.45; }
    .ats-verdict { grid-column: 1 / -1; grid-row: 4; margin-top: 8px !important; padding-top: 14px; border-top: 2px solid rgba(255,255,255,.72); font-size: 14.5px !important; line-height: 1.55 !important; }
    .ats-original-band, .ats-band-legend, .ats-past { display: none !important; }
    .ats-cols, .ats-rail { display: contents !important; }
    .ats-card { padding: 20px !important; border-radius: 32px !important; }
    .ats-fixes, .ats-ai-busy { order: 2; }
    .ats-fix-list { gap: 12px !important; margin-top: 16px !important; }
    .ats-fix-row { align-items: center !important; gap: 12px !important; background: rgba(255,255,255,.78); border-radius: 24px; padding: 14px; box-shadow: inset 3px 3px 6px rgba(255,255,255,.75), inset -3px -3px 6px rgba(43,33,69,.06); }
    .ats-fix-num { width: 38px !important; height: 38px !important; }
    .ats-fix-text { padding-top: 0 !important; font-size: 14px !important; line-height: 1.5 !important; }
    .ats-ai-busy .clay-btn { width: 100% !important; min-height: 54px; }
    .ats-recheck { order: 3; }
    .ats-recheck .clay-btn { width: 100% !important; min-height: 56px; font-size: 16px !important; }
    .ats-builder-mobile { order: 4; }
    .ats-builder-mobile .clay-btn { width: 100% !important; min-height: 52px; }
    .ats-keywords { order: 5; }
    .ats-keyword-chips { gap: 8px !important; margin-top: 12px !important; }
    .ats-keyword-chips > span { height: auto !important; min-height: 36px; padding: 8px 14px !important; white-space: normal !important; line-height: 1.3; }
    .ats-see-more { order: 6; font-family: var(--font-fredoka), sans-serif; font-weight: 600; font-size: 18px; margin: 6px 0 0; }
    .ats-breakdown { order: 7; }
    .ats-breakdown-list { gap: 20px !important; margin-top: 20px !important; }
    .ats-bar-head { flex-wrap: wrap; column-gap: 10px !important; row-gap: 2px; }
    .ats-bar-label { font-size: 15px !important; }
    .ats-bar-note { order: 3; flex: 1 0 100% !important; text-align: left !important; font-size: 12.5px !important; }
    .ats-bar-points { margin-left: auto; }
    .ats-bar-track { height: 14px !important; margin-top: 8px !important; }
    .ats-skill-chips { display: block !important; margin-top: 0 !important; }
    .ats-chip-group { display: block; margin-top: 12px; }
    .ats-chip-label { display: block; font-size: 11px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; margin-bottom: 8px; }
    .ats-chip-label.matched { color: #14532D; }
    .ats-chip-label.missing { color: #7A2E14; }
    .ats-chip-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .ats-chip-row > span { height: auto !important; min-height: 34px; padding: 7px 12px !important; white-space: normal !important; line-height: 1.3; }
    .ats-breakdown p { font-size: 13px !important; }
    .ats-contact-checks { display: flex; flex-wrap: wrap; gap: 8px; }
    .ats-contact-check { display: inline-flex; align-items: center; min-height: 34px; padding: 7px 11px; border-radius: 999px; background: #F1EDFF; color: #655691; font-size: 12.5px; font-weight: 700; line-height: 1.3; }
    .ats-contact-check.ok { background: #E4FAF0; color: #14532D; }
    .ats-contact-check.missing { background: #FFE9E1; color: #7A2E14; }
    .ats-contact-separator { display: none; }
    .ats-weak { order: 8; padding: 20px !important; border-radius: 32px !important; margin-top: 0 !important; }
    .ats-weak-list { gap: 20px !important; margin-top: 16px !important; }
    .ats-weak-card { padding: 16px !important; border-radius: 24px !important; }
    .ats-weak-label { display: block; font-size: 11px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; margin-bottom: 7px; }
    .ats-weak-why { flex-direction: column; align-items: stretch !important; gap: 12px !important; }
    .ats-weak .clay-btn { width: 100% !important; min-height: 52px; }
    .ats-empty { padding: 24px 20px !important; border-radius: 32px !important; }
  }
  @media (max-width: 380px) {
    .ats-score-row { grid-template-columns: 118px minmax(0, 1fr); column-gap: 14px; }
    .ats-ring { width: 118px !important; height: 118px !important; }
    .ats-ring-disc { inset: 14px !important; }
    .ats-ring-score { font-size: 36px !important; }
    .ats-band-heading { font-size: 24px; }
  }
`;

// animated score ring: fills up when the report opens
function ScoreRing({ score, band }: { score: number; band: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setShown(score), 80);
    return () => clearTimeout(t);
  }, [score]);

  const radius = 52;
  const circle = 2 * Math.PI * radius;
  // band colors stay deep enough to read at a glance
  const color = band === "STRONG" ? "#2FA97C" : band === "OKAY" ? "#D97706" : "#E0653A";

  return (
    <div className="ats-ring relative shrink-0" style={{ width: 150, height: 150 }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke={C.lavender} strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circle}
          strokeDashoffset={circle - (shown / 100) * circle}
          className="clay-ring"
        />
      </svg>
      {/* soft clay disc behind the number */}
      <div
        className="ats-ring-disc absolute flex flex-col items-center justify-center text-center"
        style={{
          inset: 18,
          borderRadius: "50%",
          background: "radial-gradient(circle at 32% 26%, #FFFFFF, #F1EDFF 60%, #EAE4FF)",
          boxShadow:
            "inset 6px 6px 12px rgba(255,255,255,0.8), inset -6px -6px 12px rgba(43,33,69,0.08), 8px 10px 18px rgba(90,70,180,0.2)",
        }}
      >
        <span className="ats-ring-score" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 38, lineHeight: 1, color: C.ink }}>
          {score}
        </span>
        <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em", color: C.muted, marginTop: 3 }}>
          OUT OF 100
        </span>
      </div>
    </div>
  );
}

// one breakdown row: label + points on top, full-width bar below
function ComponentBar({
  label,
  points,
  max,
  tone = "violet",
  noteRight,
  children,
}: {
  label: string;
  points: number;
  max: number;
  tone?: "violet" | "butter";
  noteRight?: string;
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setShown(points), 120);
    return () => clearTimeout(t);
  }, [points]);

  return (
    <div>
      <div className="ats-bar-head" style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <span className="ats-bar-label" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14.5, color: C.ink }}>
          {label}
        </span>
        {/* sections row keeps its found/missing note on this line */}
        <span
          className="ats-bar-note"
          style={{
            flex: 1,
            textAlign: "right",
            fontSize: 11.5,
            color: C.muted,
            lineHeight: 1.4,
          }}
        >
          {noteRight ?? ""}
        </span>
        <span className="ats-bar-points" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14, color: C.violetDeep }}>
          {points} / {max}
        </span>
      </div>
      {/* puffy track with a springy fill, butter for the numbers row */}
      <div
        className="ats-bar-track"
        style={{
          height: 16,
          marginTop: 8,
          borderRadius: 999,
          background: C.lavenderPale,
          boxShadow: "inset 3px 3px 6px rgba(43,33,69,0.1), inset -2px -2px 4px rgba(255,255,255,0.8)",
          overflow: "hidden",
        }}
      >
        <div
          className="clay-bar"
          style={{
            height: "100%",
            width: `${(shown / max) * 100}%`,
            borderRadius: 999,
            background:
              tone === "butter"
                ? "linear-gradient(180deg, #FFE29A, #F0B429)"
                : `linear-gradient(180deg, #8B6CFF, ${C.violetDeep})`,
            boxShadow: "inset 0 2px 3px rgba(255,255,255,0.45)",
          }}
        />
      </div>
      {children}
    </div>
  );
}

export default function AtsCheckerPage() {
  const toast = useToast();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [drivesError, setDrivesError] = useState(false);
  const [driveId, setDriveId] = useState("");
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);
  const [activeResumeName, setActiveResumeName] = useState<string | null>(null);

  function load() {
    setLoadError(null);
    get<Report[]>("/student/ats-check")
      .then((r) => {
        setReports(r);
        setSelected((prev) => prev ?? r[0] ?? null);
      })
      .catch((err) => setLoadError(apiError(err)));
  }

  function loadDrives() {
    setDrivesError(false);
    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrivesError(true));
  }

  // label-only fetch: if it fails the page just hides the resume name
  function loadActiveResume() {
    get<ResumeItem[]>("/student/resumes")
      .then((list) => {
        const active = list.find((r) => r.is_active) ?? list[0];
        setActiveResumeName(active?.original_name ?? null);
      })
      .catch(() => setActiveResumeName(null));
  }

  useEffect(() => {
    load();
    loadDrives();
    loadActiveResume();
  }, []);

  async function run() {
    setRunning(true);
    try {
      const res = await api.post("/student/ats-check", {
        driveId: driveId || undefined,
      });
      setSelected(res.data.data);
      load();

      if (res.data.data.report.aiStatus === "BUSY") {
        toast("Score ready — AI analysis busy hai, ek minute baad dobara try karo");
      } else {
        toast("ATS report ready");
      }
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setRunning(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied — Resume Builder me paste kar do");
    } catch {
      toast("Copy failed, manually select kar lo", "error");
    }
  }

  // a fresh report from Run stays visible even if the history reload fails
  if (loadError && !selected) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your ATS reports"
        message="This is on us, not you — your past checks are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!reports) return <Loading />;

  const c = selected?.report.components;
  const a = selected?.report.analysis;

  // last three checks, oldest to newest, for the mini bars
  const pastChecks = reports.slice(0, 3).reverse();
  const latestId = reports[0]?.id;

  const targetText = selected?.report.companyName
    ? `${selected.report.companyName} — ${selected.report.roleTitle}`
    : selected?.report.targetLabel ?? "General fresher role";

  const bandChip = selected ? BAND_CHIP[selected.band] ?? { bg: C.lavender, color: C.violetDeep } : null;
  const bandRange =
    selected?.band === "STRONG" ? "Band · 75–100" : selected?.band === "OKAY" ? "Band · 50–74" : "Band · under 50";

  return (
    <div className="ats-root" style={{ color: C.ink }}>
      <style>{clayStyles}</style>

      {/* page header, same clay type as the other student pages */}
      <header className="clay-pop ats-header" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>
          <span className="ats-d-only">Resume ATS Checker</span>
          <span className="ats-m-inline">ATS Checker</span>
        </h1>
        <p className="ats-subtitle" style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.55, maxWidth: 640 }}>
          <span className="ats-d-only">
            A score with an explanation for every point, plus AI analysis against your target role.
          </span>
          <span className="ats-m-inline">Every point explained. Nothing is invented.</span>
        </p>
      </header>

      {loadError && selected && (
        <div style={{ marginBottom: 20 }}>
          <ErrorState
            detail={loadError}
            title="We couldn't refresh your past checks"
            message="The report below is your latest. Your past checks are safe."
            onRetry={load}
          />
        </div>
      )}

      {/* check bar: pick a role, run the check, or jump to the builder */}
      <section
        className={`clay-pop clay-pop-1 ats-checkbar${selected ? " has-report" : ""}`}
        style={{ ...clay(C.white, 32), padding: "20px 32px 24px", marginBottom: 24 }}
      >
        <label
          className="ats-check-label"
          htmlFor="ats-role"
          style={{ display: "block", fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 10 }}
        >
          <span className="ats-d-only">
            Which role should we check against?
            {activeResumeName ? ` · Active: ${activeResumeName}` : ""}
          </span>
          <span className="ats-m-only">Check against</span>
          {activeResumeName && <span className="ats-m-only ats-active-resume">Active resume · {activeResumeName}</span>}
        </label>

        <div className="ats-check-actions flex flex-wrap items-center gap-4">
          {/* clay pill select with our own chevron */}
          <div className="ats-select-wrap" style={{ position: "relative", width: 420, maxWidth: "100%" }}>
            <select
              id="ats-role"
              className="ats-select"
              value={driveId}
              onChange={(e) => setDriveId(e.target.value)}
              style={{
                width: "100%",
                height: 46,
                borderRadius: 999,
                background: C.white,
                border: "1.5px solid #7E6CC4",
                boxShadow:
                  "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
                padding: "0 44px 0 20px",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 15,
                color: C.ink,
                appearance: "none",
                WebkitAppearance: "none",
                cursor: "pointer",
              }}
            >
              <option value="">General fresher role</option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company.name} — {d.role_title}
                </option>
              ))}
            </select>
            <span
              aria-hidden
              style={{
                position: "absolute",
                right: 18,
                top: "50%",
                transform: "translateY(-50%)",
                color: C.violetDeep,
                fontSize: 18,
                pointerEvents: "none",
              }}
            >
              ⌄
            </span>
          </div>

          <span className="ats-run-wrap">
            <PuffyButton isLoading={running} onClick={run} width={210} fontSize={15}>
              {running ? "Running check..." : "Run ATS check"}
            </PuffyButton>
          </span>

          <span className="ats-builder-link">
            <PuffyButton href="/student/resume-builder" tone="soft" width={250} fontSize={15}>
              Open Resume Builder
            </PuffyButton>
          </span>
        </div>

        {drivesError && (
          <p role="status" style={{ fontSize: 13.5, color: C.muted, marginTop: 14, lineHeight: 1.55 }}>
            We couldn&apos;t load your drives, so only the general check is available for now —{" "}
            <button
              type="button"
              onClick={loadDrives}
              style={{ color: C.violetDeep, fontWeight: 700, background: "none", border: "none", cursor: "pointer", padding: 0, fontSize: 13.5 }}
            >
              try loading drives again
            </button>
            .
          </p>
        )}
      </section>

      {selected && c ? (
        <div className="ats-report">
          {/* score card: ring, verdict and the past-check bars */}
          <section className="clay-pop clay-pop-2 ats-score" data-band={selected.band} style={{ ...clay(C.white, 36), padding: 32 }}>
            <div className="ats-score-row flex flex-wrap items-center gap-8">
              <ScoreRing score={selected.score} band={selected.band} />

              <div className="ats-score-text min-w-60 flex-1">
                <h2 className="ats-m-only ats-band-heading">{BAND_LABEL[selected.band] ?? selected.band}</h2>
                {bandChip && (
                  <span className="ats-m-only ats-band-range">
                    <PuffyChip bg={bandChip.bg} color={bandChip.color}>
                      ✓ {bandRange}
                    </PuffyChip>
                  </span>
                )}
                {bandChip && (
                  <span
                    className="ats-original-band"
                    style={{
                      ...claySmall(bandChip.bg),
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      minWidth: 150,
                      height: 38,
                      padding: "0 22px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: bandChip.color,
                    }}
                  >
                    ● {BAND_LABEL[selected.band] ?? selected.band}
                  </span>
                )}
                <p className="ats-checked" style={{ fontSize: 13.5, fontWeight: 700, color: C.muted, marginTop: 12 }}>
                  Checked against {targetText} · {fmtDate(selected.createdAt)}
                </p>
                <p className="ats-verdict" style={{ fontSize: 15, lineHeight: 1.55, marginTop: 8, maxWidth: 560 }}>
                  {a?.verdict ??
                    "Your instant report is ready. Retry the AI deep analysis to get the full verdict."}
                </p>
                <div className="ats-band-legend flex flex-wrap gap-3" style={{ marginTop: 14 }}>
                  <span
                    style={{
                      ...claySmall(C.lavenderPale),
                      display: "inline-flex",
                      alignItems: "center",
                      height: 34,
                      padding: "0 16px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: C.muted,
                    }}
                  >
                    Bands: ≥75 Strong · 50–74 Okay
                  </span>
                  <span
                    style={{
                      ...claySmall(C.peachTint),
                      display: "inline-flex",
                      alignItems: "center",
                      height: 34,
                      padding: "0 16px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#7A2E14",
                    }}
                  >
                    &lt;50 Needs work
                  </span>
                </div>
              </div>

              {/* past checks: tap a bar to open that report */}
              {pastChecks.length > 0 && (
                <div className="ats-past" style={{ marginLeft: "auto" }}>
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15, textAlign: "right" }}>
                    Past checks
                  </p>
                  <div className="flex items-end gap-5" style={{ marginTop: 10 }}>
                    {pastChecks.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        className="ats-pastbar"
                        aria-label={`View check from ${fmtDate(r.createdAt)}, score ${r.score}`}
                        aria-pressed={selected.id === r.id}
                        onClick={() => setSelected(r)}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 6,
                          background: "none",
                          border: "none",
                          padding: 0,
                          cursor: "pointer",
                        }}
                      >
                        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15, color: C.ink }}>
                          {r.score}
                        </span>
                        <span
                          style={{
                            width: 54,
                            height: Math.round(24 + r.score * 0.84),
                            borderRadius: 16,
                            background: r.id === latestId ? C.mint : C.butter,
                            boxShadow:
                              "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
                            outline: selected.id === r.id ? `2px solid ${C.violetDeep}` : "none",
                            outlineOffset: 3,
                          }}
                        />
                        <span style={{ fontSize: 11.5, color: C.muted }}>{fmtShortDate(r.createdAt)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* breakdown on the left, fixes rail on the right */}
          <div className="ats-cols" style={{ marginTop: 24 }}>
            <p className="ats-m-only ats-see-more">See more</p>
            <section className="clay-pop clay-pop-3 ats-card ats-breakdown" style={{ ...clay(C.white, 36), padding: 32 }}>
              <ClayHeading>
                <span className="ats-d-only">Score breakdown — where every point came from</span>
                <span className="ats-m-inline">Category breakdown</span>
              </ClayHeading>

              <div className="ats-breakdown-list" style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 22 }}>
                <ComponentBar label="Skills match" points={c.skills.points} max={c.skills.max}>
                  <div className="ats-skill-chips flex flex-wrap items-center gap-2" style={{ marginTop: 10 }}>
                    {c.skills.matched.length > 0 && (
                      <div className="ats-chip-group">
                        <span className="ats-m-only ats-chip-label matched">Matched</span>
                        <div className="ats-chip-row">
                          {c.skills.matched.map((s) => (
                            <PuffyChip key={s} bg={C.mint} color="#14532D" height={30} fontSize={12.5}>
                              ✓ {s}
                            </PuffyChip>
                          ))}
                        </div>
                      </div>
                    )}
                    {c.skills.missing.length > 0 && (
                      <div className="ats-chip-group">
                        <span className="ats-m-only ats-chip-label missing">Missing</span>
                        <div className="ats-chip-row">
                          {c.skills.missing.map((s) => (
                            <PuffyChip key={s} bg={C.peach} color="#7A2E14" height={30} fontSize={12.5}>
                              ✗ {s}
                            </PuffyChip>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {c.skills.note && (
                    <p style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.55, marginTop: 8 }}>
                      {c.skills.note}
                    </p>
                  )}
                </ComponentBar>

                <ComponentBar
                  label="Sections"
                  points={c.sections.points}
                  max={c.sections.max}
                  noteRight={`Found: ${c.sections.found.join(", ") || "none"}${
                    c.sections.missing.length > 0 ? ` · Missing: ${c.sections.missing.join(", ")}` : ""
                  }`}
                />

                <ComponentBar label="Numbers in bullets" points={c.quantified.points} max={c.quantified.max} tone="butter">
                  <p style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.55, marginTop: 8 }}>
                    {c.quantified.withNumbers} of {c.quantified.totalBullets} bullets have a number or result.
                  </p>
                </ComponentBar>

                <ComponentBar label="Contact info" points={c.contact.points} max={c.contact.max}>
                  <p className="ats-contact-checks" style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.55, marginTop: 8 }}>
                    {c.contact.checks.map((x, i) => (
                      <span key={x.label}>
                        {i > 0 && <span className="ats-contact-separator"> · </span>}
                        <span className={`ats-contact-check ${x.ok ? "ok" : "missing"}`}>
                          {x.ok ? "✓" : "✗"} {x.label}
                        </span>
                      </span>
                    ))}
                  </p>
                </ComponentBar>

                <ComponentBar label="Length" points={c.length.points} max={c.length.max}>
                  <p style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.55, marginTop: 8 }}>
                    {c.length.words} words. {c.length.note}
                  </p>
                </ComponentBar>
              </div>
            </section>

            <div className="ats-rail" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {!a ? (
                /* ai busy: score is ready, analysis needs one more try */
                <section className="clay-pop clay-pop-3 ats-card ats-ai-busy" style={{ ...clay(C.skyTint, 36), padding: 32 }}>
                  <ClayHeading>AI deep analysis is busy right now</ClayHeading>
                  <p style={{ fontSize: 14.5, color: C.muted, lineHeight: 1.6, marginTop: 8 }}>
                    Your score and breakdown are ready — they don&apos;t need AI. The AI part (top
                    fixes, weak bullets) hit the free-tier limit. Run the check again in a minute
                    and you&apos;ll get the full analysis.
                  </p>
                  <div style={{ marginTop: 16 }}>
                    <PuffyButton isLoading={running} onClick={run} fontSize={15}>
                      {running ? "Running check..." : "Try AI analysis again"}
                    </PuffyButton>
                  </div>
                </section>
              ) : (
                <>
                  <section className="clay-pop clay-pop-3 ats-card ats-fixes" style={{ ...clay(C.butterTint, 36), padding: 32 }}>
                    <ClayHeading>Top 3 fixes — do these first</ClayHeading>
                    <div className="ats-fix-list" style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 18 }}>
                      {a.topFixes.map((f, i) => (
                        <div key={i} className="ats-fix-row flex items-start gap-4">
                          <span
                            className="ats-fix-num flex shrink-0 items-center justify-center"
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                              background: "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)",
                              boxShadow:
                                "inset 4px 4px 7px rgba(255,255,255,0.4), inset -4px -4px 7px rgba(0,0,0,0.16), 5px 7px 11px rgba(90,70,180,0.28)",
                              color: "#FFFFFF",
                              fontFamily: fredoka,
                              fontWeight: 600,
                              fontSize: 15,
                            }}
                          >
                            {i + 1}
                          </span>
                          <p className="ats-fix-text" style={{ fontSize: 14, lineHeight: 1.55, paddingTop: 7 }}>{f}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {(a.missingKeywords.length > 0 || a.roleFitNotes.length > 0) && (
                    <section className="clay-pop clay-pop-3 ats-card ats-keywords" style={{ ...clay(C.white, 32), padding: 32 }}>
                      {a.missingKeywords.length > 0 && (
                        <>
                          <ClayHeading size={17}>Missing keywords for this role</ClayHeading>
                          <div className="ats-keyword-chips flex flex-wrap gap-2" style={{ marginTop: 14 }}>
                            {a.missingKeywords.map((k) => (
                              <PuffyChip key={k} bg={C.butter} color="#6B4E00" height={34} fontSize={12.5}>
                                {k}
                              </PuffyChip>
                            ))}
                          </div>
                          <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.55, marginTop: 14 }}>
                            Add them only where they are true — keyword stuffing fools no one.
                          </p>
                        </>
                      )}

                      {a.roleFitNotes.length > 0 && (
                        <div style={{ marginTop: a.missingKeywords.length > 0 ? 20 : 0 }}>
                          <h4 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14, color: C.ink }}>
                            Role fit notes
                          </h4>
                          <ul style={{ listStyle: "none", padding: 0, marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                            {a.roleFitNotes.map((n, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span
                                  aria-hidden
                                  style={{
                                    width: 9,
                                    height: 9,
                                    borderRadius: "50%",
                                    background: C.violet,
                                    boxShadow: "inset 2px 2px 3px rgba(255,255,255,0.5)",
                                    marginTop: 6,
                                    flexShrink: 0,
                                  }}
                                />
                                <span style={{ fontSize: 13.5, lineHeight: 1.55 }}>{n}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </section>
                  )}
                </>
              )}
            </div>
          </div>

          {/* mobile: one clear re-check after the fixes, then the builder */}
          {a && (
            <div className="ats-m-only ats-recheck">
              <PuffyButton isLoading={running} onClick={run} fontSize={16}>
                {running
                  ? "Running check..."
                  : driveId !== (selected.driveId ?? "")
                    ? "Check selected role"
                    : "Re-check resume"}
              </PuffyButton>
            </div>
          )}
          <div className="ats-m-only ats-builder-mobile">
            <PuffyButton href="/student/resume-builder" tone="soft" fontSize={15}>
              Open Resume Builder →
            </PuffyButton>
          </div>

          {/* weak bullets: old line beside the stronger rewrite */}
          {a && a.weakBullets.length > 0 && (
            <section className="clay-pop clay-pop-3 ats-weak" style={{ ...clay(C.white, 36), padding: 32, marginTop: 24 }}>
              <ClayHeading>
                {a.weakBullets.length > 1
                  ? "Weak bullets — and stronger versions"
                  : "One weak bullet — and a stronger version"}
              </ClayHeading>

              <div className="ats-weak-list" style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 18 }}>
                {a.weakBullets.map((w, i) => {
                  const needsNumber = w.better.includes("[add number]");
                  const whyText = `Why: ${w.why}${
                    needsNumber && !w.why.includes("never invents")
                      ? " Fill [add number] with your real figure — the AI never invents numbers."
                      : ""
                  }`;
                  return (
                    <div key={i}>
                      <div className="ats-bullets">
                        <div className="ats-weak-card" style={{ ...clay(C.peachTint, 20), padding: "14px 20px" }}>
                          <span className="ats-m-only ats-weak-label" style={{ color: "#7A2E14" }}>Before</span>
                          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "#7A2E14" }}>
                            ✗ {w.original}
                          </p>
                        </div>
                        <div className="ats-weak-card" style={{ ...clay(C.mintTint, 20), padding: "14px 20px" }}>
                          <span className="ats-m-only ats-weak-label" style={{ color: "#14532D" }}>Stronger</span>
                          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "#14532D" }}>
                            ✓ {w.better}
                          </p>
                        </div>
                      </div>
                      <div className="ats-weak-why flex flex-wrap items-center gap-4" style={{ marginTop: 12 }}>
                        <p style={{ flex: 1, minWidth: 240, fontSize: 13, color: C.muted, lineHeight: 1.55 }}>
                          {whyText}
                        </p>
                        <PuffyButton tone="soft" width={264} fontSize={15} onClick={() => copyText(w.better)}>
                          Copy better version
                        </PuffyButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="clay-pop clay-pop-2 ats-empty" style={{ ...clay(C.lavenderPale, 36), padding: "28px 32px" }}>
          <p style={{ fontSize: 15, color: C.muted, lineHeight: 1.6 }}>
            No report yet. Pick a role above and hit Run — your active resume gets checked.
          </p>
        </section>
      )}
    </div>
  );
}
