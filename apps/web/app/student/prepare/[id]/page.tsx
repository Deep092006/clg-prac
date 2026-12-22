// prepare resource detail: name, what it is for, what you learn, then open.
"use client";

import { CSSProperties, use, useEffect, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { ErrorState, Loading } from "@/components/astryx-ui";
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

// same category colors as the prepare list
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

const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  mintTint: "#E4FAF0",
  white: "#FFFFFF",
};
const fredoka = "var(--font-fredoka), sans-serif";

function clay(bg: string, radius = 24, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 10px 14px 22px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 10px 14px 22px rgba(90,70,180,0.16)",
  };
}

// what you learn: real points from the description, else honest topic points
function learnPoints(r: Resource, label: string): string[] {
  const desc = r.description?.trim();
  if (desc) {
    const sentences = desc
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 12);
    if (sentences.length >= 2) return sentences.slice(0, 4);
    if (sentences.length === 1) {
      const extra = [
        r.skillName
          ? `${r.skillName} concepts used in ${label} rounds`
          : `${label} concepts asked in placement rounds`,
        `${r.type} practice at ${r.difficulty.toLowerCase()} level`,
      ];
      if (r.companyName) extra.push(`What ${r.companyName} expects in its process`);
      return [...sentences, ...extra].slice(0, 4);
    }
  }
  const points = [
    r.skillName
      ? `${r.skillName} concepts used in ${label} rounds`
      : `${label} concepts asked in placement rounds`,
    `${r.type} practice at ${r.difficulty.toLowerCase()} level`,
  ];
  if (r.companyName) points.push(`What ${r.companyName} expects in its process`);
  return points;
}

export default function ResourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [resource, setResource] = useState<Resource | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setError(null);
    get<Resource>(`/student/prepare/resources/${id}`)
      .then(setResource)
      .catch((err) => setError(apiError(err)));
  }

  useEffect(load, [id]);

  async function toggle() {
    if (!resource) return;
    const next = resource.status === "DONE" ? "TODO" : "DONE";
    setResource({ ...resource, status: next });
    try {
      await api.put(`/student/prepare/resources/${resource.id}/progress`, { status: next });
    } catch (err) {
      setResource(resource);
      toast(apiError(err), "error");
    }
  }

  if (error && !resource) {
    return (
      <ErrorState
        detail={error}
        title="We couldn't load this resource"
        message="It may have been removed. Go back to Prepare and pick another."
        onRetry={load}
      />
    );
  }
  if (!resource) return <Loading />;

  const r = resource;
  const done = r.status === "DONE";
  const tone = CATEGORY_COLORS[r.category] ?? FALLBACK_COLOR;
  const label = CATEGORY_LABELS[r.category] ?? r.category;
  const purpose =
    r.description?.trim() ||
    `For ${label} practice${r.skillName ? ` in ${r.skillName}` : ""} — ${r.type.toLowerCase()} material at ${r.difficulty.toLowerCase()} level.`;
  const meta = [
    ["Type", r.type],
    ["Level", r.difficulty],
    ["Cost", r.isFree ? "Free" : "Paid"],
    r.skillName ? ["Skill", r.skillName] : null,
    r.companyName ? ["Company", `${r.companyName} pack`] : null,
  ].filter(Boolean) as [string, string][];

  return (
    <div className="res-detail" style={{ color: C.ink }}>
      <style>{`
        .res-detail { margin: -24px -20px 0; padding-bottom: 196px; }
        .res-hero { border-radius: 0 0 36px 36px; padding: 20px 20px 30px; }
        .res-grid { display: grid; gap: 20px; padding: 22px 20px 0; }
        .res-action { order: -1; }
        .res-bottombar { position: fixed; left: 14px; right: 14px; bottom: calc(96px + env(safe-area-inset-bottom)); z-index: 40; display: flex; gap: 10px; padding: 10px; border-radius: 999px; background: rgba(255,255,255,.94); box-shadow: 0 16px 34px rgba(90,70,180,.28); backdrop-filter: blur(8px); }
        @media (min-width: 1024px) {
          .res-detail { margin: -24px -24px 0; padding-bottom: 8px; }
          .res-hero { border-radius: 36px; padding: 30px 40px 40px; }
          .res-grid { grid-template-columns: minmax(0,1fr) 340px; gap: 24px; padding: 24px 0 0; align-items: start; }
          .res-action { order: 0; position: sticky; top: 24px; }
          .res-bottombar { display: none; }
        }
      `}</style>

      {/* hero band, category color, full width */}
      <section className="res-hero" style={{ background: `linear-gradient(135deg, ${tone.bg} 0%, ${tone.tint} 78%)` }}>
        <NextLink href="/student/prepare" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: tone.color, fontWeight: 800, fontSize: 14.5, textDecoration: "none" }}>
          ← Back to Prepare
        </NextLink>
        <div className="flex flex-wrap items-center" style={{ gap: 8, marginTop: 6 }}>
          <span style={{ display: "inline-flex", alignItems: "center", minHeight: 32, padding: "5px 14px", borderRadius: 999, background: C.white, color: tone.color, fontSize: 13, fontWeight: 800 }}>{label}</span>
          {done && <span style={{ display: "inline-flex", alignItems: "center", minHeight: 32, padding: "5px 14px", borderRadius: 999, background: "#2FA97C", color: "#fff", fontSize: 13, fontWeight: 800 }}>✓ Done</span>}
          <span style={{ fontSize: 13.5, fontWeight: 700, color: tone.color }}>{r.type} · {r.difficulty} · {r.isFree ? "Free" : "Paid"}</span>
        </div>
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: "clamp(32px, 5vw, 48px)", lineHeight: 1.15, marginTop: 16, maxWidth: 860 }}>{r.title}</h1>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: C.ink, opacity: 0.78, marginTop: 14, maxWidth: 760 }}>{purpose}</p>
      </section>

      <div className="res-grid">
        {/* main column */}
        <article style={{ ...clay(C.white, 32), padding: "28px 26px" }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>What you will learn</h2>
          <ul style={{ listStyle: "none", margin: "18px 0 0", padding: 0, display: "grid", gap: 12 }}>
            {learnPoints(r, label).map((point) => (
              <li key={point} className="flex items-start" style={{ gap: 14, background: tone.tint, borderRadius: 20, padding: "16px 18px" }}>
                <span aria-hidden style={{ flex: "0 0 auto", width: 30, height: 30, borderRadius: "50%", background: tone.bg, color: tone.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800 }}>✓</span>
                <span style={{ fontSize: 16, lineHeight: 1.6 }}>{point}</span>
              </li>
            ))}
          </ul>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, marginTop: 32 }}>About this resource</h2>
          <p style={{ fontSize: 16, lineHeight: 1.7, color: C.muted, marginTop: 12 }}>
            {purpose} Open it when you are ready, work through it, then mark it done so your Prepare progress stays honest.
          </p>
        </article>

        {/* sticky action card */}
        <aside className="res-action" style={{ ...clay(C.white, 32), padding: 24 }}>
          <a href={r.url} target="_blank" rel="noreferrer" style={{ ...clay(C.violet, 999, true), minHeight: 58, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", textDecoration: "none", fontFamily: fredoka, fontWeight: 600, fontSize: 17.5, padding: "15px 24px" }}>
            Open resource ↗
          </a>
          <button type="button" onClick={toggle} aria-pressed={done} style={{ ...clay(done ? "#2FA97C" : tone.tint, 999), width: "100%", minHeight: 54, border: "none", cursor: "pointer", color: done ? "#fff" : tone.color, fontFamily: fredoka, fontWeight: 600, fontSize: 16, padding: "13px 24px", marginTop: 12 }}>
            {done ? "✓ Done — tap to undo" : "Mark as done"}
          </button>
          <dl style={{ margin: "22px 0 0", display: "grid", gap: 0 }}>
            {meta.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between" style={{ padding: "12px 2px", borderTop: "1px solid #EFEAFF", gap: 16 }}>
                <dt style={{ fontSize: 13, fontWeight: 800, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>{k}</dt>
                <dd style={{ fontSize: 15.5, fontWeight: 700, textAlign: "right" }}>{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      {/* mobile bottom open bar */}
      <div className="res-bottombar">
        <a href={r.url} target="_blank" rel="noreferrer" style={{ flex: 1.4, minHeight: 54, borderRadius: 999, background: C.violet, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", fontFamily: fredoka, fontWeight: 600, fontSize: 16.5 }}>
          Open resource ↗
        </a>
        <button type="button" onClick={toggle} aria-pressed={done} style={{ flex: 1, minHeight: 54, borderRadius: 999, border: "none", cursor: "pointer", background: done ? "#2FA97C" : tone.tint, color: done ? "#fff" : tone.color, fontFamily: fredoka, fontWeight: 600, fontSize: 15.5 }}>
          {done ? "✓ Done" : "Mark done"}
        </button>
      </div>
    </div>
  );
}
