// prepare: simple resource finder — colored topics, purpose cards, nothing extra.
"use client";

import { CSSProperties, useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { EmptyState, ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";

interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category: string;
  type: string;
  difficulty: string;
  isFree: boolean;
  skillName: string | null;
  companyName: string | null;
  status: "TODO" | "DONE";
}

interface Library {
  resources: Resource[];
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

const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);

// clay palette, same as home and drives
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

// old multi-color topic palette, made distinct per category
const CATEGORY_COLORS: Record<string, { bg: string; tint: string; color: string }> = {
  DSA: { bg: "#BFE3FF", tint: "#EAF5FF", color: "#1D4E79" },
  APTITUDE: { bg: "#FFE29A", tint: "#FFF6DE", color: "#6B4E00" },
  CORE_CS: { bg: "#DCCBFF", tint: "#F1EDFF", color: "#5F3FE0" },
  SQL: { bg: "#9BE8C8", tint: "#E4FAF0", color: "#14532D" },
  WEB: { bg: "#FFB59E", tint: "#FFE9E1", color: "#7A2E14" },
  SYSTEM_DESIGN: { bg: "#C7C2FF", tint: "#ECEBFF", color: "#3D348B" },
  HR: { bg: "#FFC7DD", tint: "#FFF0F6", color: "#7A2450" },
  COMPANY: { bg: "#FFD6A5", tint: "#FFF1E0", color: "#7A3E00" },
};
const FALLBACK_COLOR = { bg: "#EAE4FF", tint: "#F1EDFF", color: "#5F3FE0" };

const fredoka = "var(--font-fredoka), sans-serif";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

function clay(bg: string, radius = 24, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 10px 14px 22px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 10px 14px 22px rgba(90,70,180,0.16)",
  };
}

// clean purpose card: what it is for first, small meta below.
function ResourceCard({ r, onToggle }: { r: Resource; onToggle: (r: Resource) => void }) {
  const done = r.status === "DONE";
  const tone = CATEGORY_COLORS[r.category] ?? FALLBACK_COLOR;
  const label = CATEGORY_LABELS[r.category] ?? r.category;
  const purpose =
    r.description?.trim() ||
    `For ${label} practice${r.skillName ? ` in ${r.skillName}` : ""} — ${r.type.toLowerCase()} material at ${r.difficulty.toLowerCase()} level.`;
  const meta = [r.type, r.difficulty, r.isFree ? "Free" : null, r.companyName ? `${r.companyName} pack` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      className="flex min-w-0 flex-col"
      style={{
        ...clay(done ? C.mintTint : C.white, 28),
        padding: 18,
        borderTop: `8px solid ${tone.bg}`,
      }}
    >
      <div className="flex items-start gap-3">
        <a
          href={r.url}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 flex-1"
          style={{ textDecoration: "none", color: C.ink }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 28,
              padding: "4px 10px",
              borderRadius: 999,
              background: tone.bg,
              color: tone.color,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {label}
          </span>
          <span
            style={{
              display: "block",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 17,
              lineHeight: 1.3,
              marginTop: 10,
              textDecoration: done ? "line-through" : "none",
              opacity: done ? 0.65 : 1,
            }}
          >
            {r.title} ↗
          </span>
          <span
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              fontSize: 13.5,
              lineHeight: 1.45,
              color: C.muted,
              marginTop: 6,
            }}
          >
            {purpose}
          </span>
        </a>

        <button
          type="button"
          aria-label={done ? `Mark ${r.title} not done` : `Mark ${r.title} done`}
          aria-pressed={done}
          onClick={() => onToggle(r)}
          style={{
            flex: "0 0 auto",
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "none",
            cursor: "pointer",
            background: done ? "#2FA97C" : tone.tint,
            color: done ? "#FFFFFF" : tone.color,
            fontSize: 18,
            fontWeight: 700,
            boxShadow: "inset 3px 3px 6px rgba(255,255,255,0.6), inset -3px -3px 6px rgba(43,33,69,0.1)",
          }}
        >
          ✓
        </button>
      </div>

      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 14 }}>
        {r.skillName ? `${r.skillName} · ` : ""}{meta}
      </div>
    </article>
  );
}

export default function PreparePage() {
  const toast = useToast();
  const [library, setLibrary] = useState<Library | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");

  function load() {
    setError(null);
    get<Library>("/student/prepare/resources")
      .then(setLibrary)
      .catch((err) => setError(apiError(err)));
  }

  useEffect(load, []);

  async function toggle(r: Resource) {
    const next = r.status === "DONE" ? "TODO" : "DONE";
    // flip instantly, undo if the save fails
    setLibrary((lib) =>
      lib
        ? { resources: lib.resources.map((x) => (x.id === r.id ? { ...x, status: next } : x)) }
        : lib,
    );
    try {
      await api.put(`/student/prepare/resources/${r.id}/progress`, { status: next });
    } catch (err) {
      setLibrary((lib) =>
        lib
          ? { resources: lib.resources.map((x) => (x.id === r.id ? { ...x, status: r.status } : x)) }
          : lib,
      );
      toast(apiError(err), "error");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (library?.resources ?? []).filter((r) => {
      if (category !== "ALL" && r.category !== category) return false;
      if (!q) return true;
      return `${r.title} ${r.description ?? ""} ${CATEGORY_LABELS[r.category] ?? r.category} ${r.skillName ?? ""} ${r.companyName ?? ""}`.toLowerCase().includes(q);
    });
  }, [library, category, search]);

  if (error && !library) {
    return (
      <ErrorState
        detail={error}
        title="We couldn't load your resources"
        message="This is on us, not you — your progress is safe. Try again."
        onRetry={load}
      />
    );
  }

  if (!library) return <Loading />;

  const doneCount = library.resources.filter((r) => r.status === "DONE").length;

  return (
    <div style={{ color: C.ink, paddingBottom: 96 }}>
      <style>{`
        .pp-pill-row { scrollbar-width: none; -webkit-overflow-scrolling: touch; }
        .pp-pill-row::-webkit-scrollbar { display: none; }
        .clay-btn { transition: transform .18s ${SPRING}; }
        .clay-btn:active { transform: scale(.96); }
        @media (prefers-reduced-motion: reduce) { .clay-btn { transition: none !important; } }
      `}</style>

      {/* small title, one line of context */}
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 28, lineHeight: 1.15 }}>
          Prepare
        </h1>
        <p style={{ fontSize: 13.5, color: C.muted, marginTop: 4 }}>
          {library.resources.length} resources · {doneCount} done
        </p>
      </header>

      {/* one search bar */}
      <label
        className="flex items-center"
        style={{ ...clay(C.white, 999), minHeight: 54, padding: "0 18px", gap: 10 }}
      >
        <span aria-hidden style={{ color: C.muted, fontSize: 18 }}>⌕</span>
        <input
          type="search"
          aria-label="Search resources"
          placeholder="Search DSA, SQL, aptitude..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-0 flex-1"
          style={{
            border: "none",
            outline: "none",
            background: "transparent",
            fontSize: 16,
            color: C.ink,
            height: 54,
          }}
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            style={{
              border: "none",
              background: "transparent",
              color: C.violetDeep,
              fontWeight: 700,
              cursor: "pointer",
              minHeight: 44,
            }}
          >
            Clear
          </button>
        )}
      </label>

      {/* one row of topic pills */}
      <div
        className="pp-pill-row flex gap-2"
        style={{ overflowX: "auto", flexWrap: "nowrap", marginTop: 14, paddingBottom: 4, maskImage: "linear-gradient(to right, black calc(100% - 36px), transparent)", WebkitMaskImage: "linear-gradient(to right, black calc(100% - 36px), transparent)", paddingRight: 36 }}
      >
        {["ALL", ...CATEGORY_ORDER].map((c) => {
          const active = category === c;
          const tone = CATEGORY_COLORS[c];
          return (
            <button
              key={c}
              type="button"
              className="clay-btn"
              onClick={() => setCategory(c)}
              style={{
                ...(active ? clay(tone?.bg ?? C.violet, 999, c === "ALL") : clay(tone?.tint ?? C.white, 999)),
                flex: "0 0 auto",
                border: "none",
                cursor: "pointer",
                minHeight: 44,
                padding: "10px 18px",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 14,
                color: active ? (tone?.color ?? "#FFFFFF") : (tone?.color ?? C.ink),
              }}
            >
              {c === "ALL" ? "All" : CATEGORY_LABELS[c]}
            </button>
          );
        })}
      </div>

      {/* resources only */}
      <div style={{ marginTop: 16 }}>
        {filtered.length === 0 ? (
          <EmptyState title="No resources match" hint="Try a different topic, or clear the search." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((r) => (
              <ResourceCard key={r.id} r={r} onToggle={toggle} />
            ))}
          </div>
        )}
      </div>

      {/* AI: one round button, bottom-right, above everything */}
      <NextLink
        href="/student/study-plan"
        aria-label="AI study plan"
        className="clay-btn"
        style={{
          ...clay(C.violet, 999, true),
          position: "fixed",
          right: 20,
          bottom: 24,
          zIndex: 70,
          width: 64,
          height: 64,
          borderRadius: "50%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#FFFFFF",
          textDecoration: "none",
          fontFamily: fredoka,
          fontWeight: 700,
          fontSize: 15,
          lineHeight: 1.1,
        }}
      >
        <span aria-hidden style={{ fontSize: 17 }}>✦</span>
        AI
      </NextLink>
    </div>
  );
}
