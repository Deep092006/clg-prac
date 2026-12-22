// prepare: skill gaps with resources, full library, company packs, progress
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { EmptyState, ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";

interface Profile {
  skills: { id: string; name: string }[];
}

interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category: string;
  type: string;
  difficulty: string;
  isFree: boolean;
  skillId: string | null;
  skillName: string | null;
  companyId: string | null;
  companyName: string | null;
  status: "TODO" | "DONE";
}

interface Library {
  resources: Resource[];
  categories: Record<string, { done: number; total: number }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  DSA: "DSA",
  APTITUDE: "Aptitude",
  CORE_CS: "Core CS",
  SQL: "SQL",
  WEB: "Web Dev",
  SYSTEM_DESIGN: "System Design",
  HR: "HR Prep",
  COMPANY: "Company-wise",
};

const CATEGORY_ORDER = [
  "DSA",
  "APTITUDE",
  "CORE_CS",
  "SQL",
  "WEB",
  "SYSTEM_DESIGN",
  "HR",
  "COMPANY",
];

// clay palette, same as home and drives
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

// smaller clay recipe for chips and filter pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// one pastel per category, so the library feels colour-coded
const CATEGORY_TINTS: Record<string, { bg: string; color: string }> = {
  DSA: { bg: C.skyTint, color: "#1D4E79" },
  APTITUDE: { bg: C.butter, color: "#6B4E00" },
  CORE_CS: { bg: C.lavender, color: C.violetDeep },
  SQL: { bg: C.mint, color: "#14532D" },
  WEB: { bg: C.peach, color: "#7A2E14" },
  SYSTEM_DESIGN: { bg: C.lavender, color: C.violetDeep },
  HR: { bg: C.butter, color: "#6B4E00" },
  COMPANY: { bg: C.peach, color: "#7A2E14" },
};

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({
  children,
  href,
  onClick,
  tone = "violet",
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: "violet" | "soft";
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
    cursor: "pointer",
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
  };
  if (href) {
    return (
      <NextLink href={href} className="clay-btn" style={style}>
        {children}
      </NextLink>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick}>
      {children}
    </button>
  );
}

// little puffy chip for labels and tags
function PuffyChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 13px",
        fontSize: 12.5,
        fontWeight: 700,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// thick puffy progress: soft track, mint fill that springs into place
function PuffyProgress({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      style={{
        height: 18,
        borderRadius: 999,
        background: C.lavenderPale,
        boxShadow: "inset 3px 3px 6px rgba(43,33,69,0.12), inset -3px -3px 6px rgba(255,255,255,0.8)",
        overflow: "hidden",
      }}
    >
      <div
        className="clay-fill"
        style={{
          height: "100%",
          width: `${pct}%`,
          borderRadius: 999,
          background: "linear-gradient(180deg, #7FE3B8, #2FA97C)",
          boxShadow: "inset 3px 3px 6px rgba(255,255,255,0.5), inset -3px -3px 6px rgba(0,0,0,0.14)",
        }}
      />
    </div>
  );
}

function ResourceCard({
  r,
  onToggle,
}: {
  r: Resource;
  onToggle: (r: Resource) => void;
}) {
  const done = r.status === "DONE";
  const tint = CATEGORY_TINTS[r.category] ?? { bg: C.lavender, color: C.violetDeep };
  return (
    <div className="clay-row pp-resource-card" style={{ ...clay(done ? C.mintTint : C.white, 28), padding: "18px 20px" }}>
      <div className="flex items-start gap-3">
        <CheckboxInput
          label="Mark done"
          isLabelHidden
          value={done}
          onChange={() => onToggle(r)}
        />

        <div className="min-w-0 flex-1">
          <Link href={r.url} isExternalLink weight="semibold">
            <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16.5, color: C.ink }}>
              {r.title} ↗
            </span>
          </Link>

          {r.description && (
            <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>
              {r.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <PuffyChip bg={tint.bg} color={tint.color}>
              {CATEGORY_LABELS[r.category] ?? r.category}
            </PuffyChip>
            <PuffyChip bg={C.lavenderPale} color={C.muted}>
              {r.type}
            </PuffyChip>
            <PuffyChip bg={C.lavenderPale} color={C.muted}>
              {r.difficulty}
            </PuffyChip>
            <PuffyChip bg={r.isFree ? C.mint : C.butter} color={r.isFree ? "#14532D" : "#6B4E00"}>
              {r.isFree ? "Free" : "Freemium"}
            </PuffyChip>
            {r.skillName && (
              <PuffyChip bg={C.skyTint} color="#1D4E79">
                {r.skillName}
              </PuffyChip>
            )}
            {r.companyName && (
              <PuffyChip bg={C.peach} color="#7A2E14">
                {r.companyName} pack
              </PuffyChip>
            )}
            {done && (
              <PuffyChip bg={C.mint} color="#14532D">
                ✓ done
              </PuffyChip>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PreparePage() {
  const toast = useToast();
  const [drives, setDrives] = useState<DriveSummary[] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [library, setLibrary] = useState<Library | null>(null);
  const [loading, setLoading] = useState(true);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [gapsError, setGapsError] = useState<string | null>(null);
  const [category, setCategory] = useState("ALL");
  const [company, setCompany] = useState("ALL");
  const [search, setSearch] = useState("");
  const [onlyGaps, setOnlyGaps] = useState(false);

  function loadLibrary() {
    setLibraryError(null);
    get<Library>("/student/prepare/resources")
      .then(setLibrary)
      .catch((err) => setLibraryError(apiError(err)));
  }

  // gaps need drives + profile together; wait for all three to settle
  async function load() {
    setLoading(true);
    setLibraryError(null);
    setGapsError(null);

    const [drivesRes, profileRes, libraryRes] = await Promise.allSettled([
      get<DriveSummary[]>("/student/drives"),
      get<Profile>("/student/profile"),
      get<Library>("/student/prepare/resources"),
    ]);

    if (drivesRes.status === "fulfilled") setDrives(drivesRes.value);
    else setGapsError(apiError(drivesRes.reason));

    if (profileRes.status === "fulfilled") setProfile(profileRes.value);
    else setGapsError(apiError(profileRes.reason));

    if (libraryRes.status === "fulfilled") setLibrary(libraryRes.value);
    else setLibraryError(apiError(libraryRes.reason));

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(r: Resource) {
    const next = r.status === "DONE" ? "TODO" : "DONE";

    try {
      await api.put(`/student/prepare/resources/${r.id}/progress`, {
        status: next,
      });
      loadLibrary();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (libraryError && !library) {
    return (
      <ErrorState
        detail={libraryError}
        title="We couldn't load your prep resources"
        message="This is on us, not you — your progress is safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (loading || !library) return <Loading />;

  const mySkillIds = new Set((profile?.skills ?? []).map((s) => s.id));
  const eligible = (drives ?? []).filter((d) => d.eligible);

  // one gap row per missing skill, nearest deadline first
  const gaps: { skill: string; skillId: string; company: string; role: string; driveId: string }[] = [];
  const seen = new Set<string>();

  for (const d of eligible) {
    for (const s of d.skills) {
      if (!mySkillIds.has(s.id) && !seen.has(s.id)) {
        seen.add(s.id);
        gaps.push({
          skill: s.name,
          skillId: s.id,
          company: d.company.name,
          role: d.role_title,
          driveId: d.id,
        });
      }
    }
  }

  const gapSkillIds = new Set(gaps.map((g) => g.skillId));

  const companies = [
    ...new Map(
      library.resources
        .filter((r) => r.companyId)
        .map((r) => [r.companyId as string, r.companyName as string]),
    ).entries(),
  ];

  const filtered = library.resources.filter((r) => {
    if (category !== "ALL" && r.category !== category) return false;
    if (company !== "ALL" && r.companyId !== company) return false;
    if (onlyGaps && (!r.skillId || !gapSkillIds.has(r.skillId))) return false;

    if (search.trim() !== "") {
      const q = search.toLowerCase();
      const hay = `${r.title} ${r.description ?? ""} ${r.skillName ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const totalDone = library.resources.filter((r) => r.status === "DONE").length;
  const totalPct = library.resources.length === 0 ? 0 : Math.round((totalDone / library.resources.length) * 100);

  return (
    <div className="pp-prepare" style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.96) translateY(8px); }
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
        .clay-fill { transition: width .8s ${SPRING}; }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn, .clay-row, .clay-fill { transition: none !important; }
        }
        /* desktop: wrappers disappear, original layout stays */
        .pp-pill-row, .pp-filter-controls { display: contents; }
        /* mobile below lg: priority first, same clay sizes as figma 430 frame */
        @media (max-width: 1023px) {
          .pp-prepare > header { margin-bottom: 16px !important; }
          .pp-prepare .pp-title { font-size: 24px !important; }
          .pp-prepare .pp-sub { font-size: 13.5px !important; margin-top: 4px !important; }
          .pp-prepare .pp-focus { padding: 20px !important; border-radius: 36px !important; margin-bottom: 16px !important; }
          .pp-prepare .pp-focus a, .pp-prepare .pp-gap-card a { width: 100%; min-height: 52px; }
          .pp-prepare .pp-progress { display: none !important; }
          .pp-prepare .pp-h2 { font-size: 18px !important; }
          .pp-prepare .pp-gap-card { padding: 20px !important; border-radius: 32px !important; }
          .pp-prepare .pp-filter-bar { padding: 14px !important; border-radius: 28px !important; }
          .pp-prepare .pp-pill-row {
            display: flex; gap: 8px; flex-wrap: nowrap; overflow-x: auto;
            width: 100%; padding-bottom: 4px; scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
          }
          .pp-prepare .pp-pill-row::-webkit-scrollbar { display: none; }
          .pp-prepare .pp-pill-row button { flex: 0 0 auto; min-height: 44px; }
          .pp-prepare .pp-filter-controls { display: flex; flex-wrap: wrap; gap: 10px; width: 100%; }
          .pp-prepare .pp-filter-controls > * { flex: 1 1 150px; }
          .pp-prepare .pp-filter-controls input { font-size: 16px; }
          .pp-prepare .pp-resource-grid { grid-template-columns: 1fr !important; }
          .pp-prepare .pp-resource-card { padding: 16px !important; border-radius: 28px !important; }
          .pp-prepare .pp-cat-progress { width: 100%; }
        }
      `}</style>

      {/* page header in clay type */}
      <header className="clay-pop" style={{ marginBottom: 24 }}>
        <h1 className="pp-title" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>
          Prepare
        </h1>
        <p className="pp-sub" style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
          Close one gap at a time. Small sessions, done daily, beat panic before rounds.
        </p>
      </header>

      {/* study plan invite: a butter clay tile */}
      <section className="clay-pop clay-pop-1 pp-focus" style={{ ...clay(C.butterTint, 32), padding: "24px 28px", marginBottom: 20 }}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[220px] flex-1">
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>AI Study Plan</p>
            <p style={{ fontSize: 14, color: C.muted, marginTop: 4, lineHeight: 1.55 }}>
              Deadline aur gaps dekh kar day-by-day plan — chat me refine bhi hota hai.
            </p>
          </div>
          <PuffyButton href="/student/study-plan">Mera study plan →</PuffyButton>
        </div>

        {/* mobile: prep progress lives in the focus card, like figma */}
        <div className="lg:hidden" style={{ marginTop: 18 }}>
          <div className="flex items-center gap-3">
            <p style={{ fontSize: 13, fontWeight: 600 }}>Prep progress</p>
            <p className="ml-auto" style={{ fontSize: 13, fontWeight: 700, color: C.violetDeep }}>
              {totalDone} of {library.resources.length} done
            </p>
          </div>
          <div style={{ marginTop: 8 }}>
            <PuffyProgress value={totalDone} max={library.resources.length || 1} label="Prep progress" />
          </div>
        </div>
      </section>

      {/* overall progress: big puffy bar with a percent chip */}
      <section className="clay-pop clay-pop-2 pp-progress" style={{ ...clay(C.white, 32), padding: "24px 28px", marginBottom: 28 }}>
        <div className="flex flex-wrap items-center gap-3">
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>
            Overall progress — {totalDone} of {library.resources.length} resources done
          </p>
          <span className="ml-auto">
            <PuffyChip bg={C.mint} color="#14532D">
              {totalPct}%
            </PuffyChip>
          </span>
        </div>
        <div style={{ marginTop: 14 }}>
          <PuffyProgress value={totalDone} max={library.resources.length || 1} label="Overall progress" />
        </div>
      </section>

      {libraryError && (
        <div style={{ marginBottom: 20 }}>
          <ErrorState
            detail={libraryError}
            title="We couldn't refresh your resources"
            message="What you see below may be out of date. Your progress is safe."
            onRetry={loadLibrary}
          />
        </div>
      )}

      <h2 className="pp-h2" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Your skill gaps</h2>

      <div style={{ marginTop: 14 }}>
        {gapsError ? (
          <ErrorState
            detail={gapsError}
            title="We couldn't work out your skill gaps"
            message="Your drives or profile didn't load, so we won't guess your gaps. The library below still works."
            onRetry={load}
          />
        ) : gaps.length === 0 ? (
          <EmptyState
            title="No skill gaps right now"
            hint="Your profile skills cover every drive you are eligible for. The library below still has plenty to sharpen."
          />
        ) : (
          <div className="space-y-5">
            {gaps.map((g) => {
              const tagged = library.resources
                .filter((r) => r.skillId === g.skillId)
                .slice(0, 3);

              return (
                <section key={g.skillId} className="clay-pop pp-gap-card" style={{ ...clay(C.peachTint, 32), padding: "24px 28px" }}>
                  <div className="flex flex-wrap items-center gap-3">
                    <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>
                      Practise {g.skill} basics — about 30 minutes
                    </p>
                    <PuffyChip bg={C.peach} color="#7A2E14">
                      {g.skill}
                    </PuffyChip>
                  </div>
                  <p style={{ fontSize: 14, color: C.muted, marginTop: 5, lineHeight: 1.55 }}>
                    For your {g.company} drive ({g.role}). Why: listed for the
                    drive, not on your profile yet.
                  </p>

                  {tagged.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {tagged.map((r) => (
                        <ResourceCard key={r.id} r={r} onToggle={toggle} />
                      ))}
                    </div>
                  )}

                  <div style={{ marginTop: 16 }}>
                    <PuffyButton href={`/student/drives/${g.driveId}`} tone="soft">
                      See the drive →
                    </PuffyButton>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* mobile see-more rows, like figma: jump straight to what matters */}
      <div className="lg:hidden" style={{ marginTop: 28 }}>
        <h2 className="pp-h2" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>
          See more
        </h2>
        <div className="mt-3 space-y-3">
          <NextLink
            href="#prepare-library"
            className="clay-row flex items-center gap-3"
            style={{ ...clay(C.white, 32), padding: "16px 18px", textDecoration: "none", color: C.ink }}
          >
            <span className="min-w-0 flex-1">
              <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>
                Resource library
              </span>
              <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>
                {totalDone} of {library.resources.length} done · tap for topics
              </span>
            </span>
            <span aria-hidden style={{ color: C.muted, fontSize: 20 }}>›</span>
          </NextLink>
          <NextLink
            href="/student/mock-interview"
            className="clay-row flex items-center gap-3"
            style={{ ...clay(C.white, 32), padding: "16px 18px", textDecoration: "none", color: C.ink }}
          >
            <span className="min-w-0 flex-1">
              <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>
                Mock interview
              </span>
              <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>
                Practise answers before your round
              </span>
            </span>
            <span aria-hidden style={{ color: C.muted, fontSize: 20 }}>›</span>
          </NextLink>
        </div>
      </div>

      <h2 id="prepare-library" className="pp-h2" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, marginTop: 36 }}>
        Resource library
      </h2>

      {/* filters sit on one white clay bar */}
      <div
        className="clay-pop clay-pop-3 pp-filter-bar flex flex-wrap items-center gap-2.5"
        style={{ ...clay(C.white, 28), padding: "16px 18px", marginTop: 14, marginBottom: 22 }}
      >
        <div className="pp-pill-row">
        <button
          type="button"
          className="clay-btn"
          onClick={() => setCategory("ALL")}
          style={{
            ...(category === "ALL" ? clay(C.violet, 999, true) : claySmall(C.white)),
            border: "none",
            cursor: "pointer",
            padding: "9px 18px",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 14,
            color: category === "ALL" ? "#FFFFFF" : C.ink,
          }}
        >
          All
        </button>

        {CATEGORY_ORDER.map((c) => {
          const active = category === c;
          const tint = CATEGORY_TINTS[c];
          return (
            <button
              key={c}
              type="button"
              className="clay-btn"
              onClick={() => setCategory(c)}
              style={{
                ...(active ? clay(C.violet, 999, true) : claySmall(tint.bg)),
                border: "none",
                cursor: "pointer",
                padding: "9px 18px",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 14,
                color: active ? "#FFFFFF" : tint.color,
              }}
            >
              {CATEGORY_LABELS[c]}
            </button>
          );
        })}

        </div>

        <div className="pp-filter-controls">
        {companies.length > 0 && (
          <Selector
            label="Company pack"
            isLabelHidden
            size="sm"
            value={company}
            onChange={(v) => setCompany(v ?? "ALL")}
            options={[
              { value: "ALL", label: "All company packs" },
              ...companies.map(([id, name]) => ({
                value: id,
                label: `${name} pack`,
              })),
            ]}
          />
        )}

        <CheckboxInput
          label="Only my gaps"
          value={onlyGaps}
          onChange={(checked) => setOnlyGaps(checked)}
        />

        <div className="ml-auto">
          <TextInput
            label="Search resources"
            isLabelHidden
            type="search"
            value={search}
            onChange={(v) => setSearch(v)}
            placeholder="Search resources..."
          />
        </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No resources match"
          hint="Try a different category, or clear the search."
        />
      ) : (
        CATEGORY_ORDER.map((c) => {
          const rows = filtered.filter((r) => r.category === c);
          if (rows.length === 0) return null;

          const counts = library.categories[c];
          const tint = CATEGORY_TINTS[c];

          return (
            <section key={c} style={{ marginBottom: 28 }}>
              <div className="flex flex-wrap items-center gap-3" style={{ marginBottom: 12 }}>
                <span
                  aria-hidden
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                    background: tint.bg,
                    boxShadow: "inset 3px 3px 5px rgba(255,255,255,0.7), inset -3px -3px 5px rgba(43,33,69,0.1), 3px 4px 7px rgba(90,70,180,0.16)",
                  }}
                />
                <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
                  {CATEGORY_LABELS[c]}
                </h3>

                {counts && (
                  <>
                    <PuffyChip bg={C.mintTint} color="#14532D">
                      {counts.done} of {counts.total} done
                    </PuffyChip>
                    <div className="pp-cat-progress w-36">
                      <PuffyProgress
                        value={counts.done}
                        max={counts.total || 1}
                        label={`${CATEGORY_LABELS[c]} progress`}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="pp-resource-grid grid gap-4 md:grid-cols-2">
                {rows.map((r) => (
                  <ResourceCard key={r.id} r={r} onToggle={toggle} />
                ))}
              </div>
            </section>
          );
        })
      )}

      <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55 }}>
        Adding a skill to your profile after practising it updates your match on
        every drive — matches are explained in words, never a percentage.
      </p>
    </div>
  );
}
