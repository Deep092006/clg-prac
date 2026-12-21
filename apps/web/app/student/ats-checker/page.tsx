// ats checker: score with explained breakdown plus ai role analysis
// clay styled pass: puffy surfaces around the animated score visuals
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { ErrorState, Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";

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
  peachTint: "#FFEDE6",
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
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "violet" | "soft";
  isLoading?: boolean;
  small?: boolean;
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: small ? 38 : 48,
    padding: small ? "8px 18px" : "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: small ? 14 : 16,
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
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// fredoka section heading inside clay panels
function ClayHeading({ children }: { children: ReactNode }) {
  return (
    <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: C.ink }}>{children}</h3>
  );
}

const clayStyles = `
  .clay-pop { animation: clayPop .6s ${SPRING} both; }
  .clay-pop-1 { animation-delay: .08s; }
  .clay-pop-2 { animation-delay: .16s; }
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
  @media (prefers-reduced-motion: reduce) {
    .clay-pop { animation: none !important; }
    .clay-btn, .clay-ring, .clay-bar { transition: none !important; }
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
  const color = band === "STRONG" ? "#2FA97C" : band === "OKAY" ? "#D97706" : "#DC2626";

  return (
    <div className="relative shrink-0" style={{ width: 144, height: 144 }}>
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
        className="absolute flex flex-col items-center justify-center text-center"
        style={{
          inset: 18,
          borderRadius: "50%",
          background: "radial-gradient(circle at 32% 26%, #FFFFFF, #F1EDFF 60%, #EAE4FF)",
          boxShadow:
            "inset 6px 6px 12px rgba(255,255,255,0.8), inset -6px -6px 12px rgba(43,33,69,0.08), 8px 10px 18px rgba(90,70,180,0.2)",
        }}
      >
        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 36, lineHeight: 1, color: C.ink }}>
          {score}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: C.muted, marginTop: 3 }}>
          OUT OF 100
        </span>
      </div>
    </div>
  );
}

// score history as a small line chart: progress over checks
function ScoreSparkline({ reports }: { reports: Report[] }) {
  const ordered = [...reports].reverse();
  if (ordered.length < 2) return null;

  const w = 260;
  const h = 64;
  const step = w / (ordered.length - 1);

  const points = ordered
    .map((r, i) => `${i * step},${h - (r.score / 100) * (h - 10) - 5}`)
    .join(" ");

  return (
    <div style={{ ...clay(C.lavenderPale, 24), padding: "14px 18px" }}>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-64">
        <polyline points={points} fill="none" stroke={C.violet} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {ordered.map((r, i) => (
          <circle
            key={r.id}
            cx={i * step}
            cy={h - (r.score / 100) * (h - 10) - 5}
            r="4.5"
            fill={C.violet}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        ))}
      </svg>
      <p style={{ fontSize: 12.5, color: C.muted, fontWeight: 600, marginTop: 4 }}>
        Score journey: {ordered.map((r) => r.score).join(" → ")}
      </p>
    </div>
  );
}

function ComponentBar({
  label,
  points,
  max,
  children,
}: {
  label: string;
  points: number;
  max: number;
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setShown(points), 120);
    return () => clearTimeout(t);
  }, [points]);

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="w-36 shrink-0" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>
          {label}
        </span>
        {/* puffy track with a springy violet fill */}
        <div
          className="flex-1"
          style={{
            height: 14,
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
              background: `linear-gradient(180deg, #8B6CFF, ${C.violetDeep})`,
              boxShadow: "inset 0 2px 3px rgba(255,255,255,0.45)",
            }}
          />
        </div>
        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14, color: C.violetDeep }}>
          {points}/{max}
        </span>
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

  useEffect(() => {
    load();
    loadDrives();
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

  return (
    <div style={{ color: C.ink }}>
      <style>{clayStyles}</style>
      <PageHeader
        title="Resume ATS Checker"
        subtitle="Score har point ke explanation ke saath, aur AI ka deep analysis tumhare target role ke against."
      />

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

      <section className="clay-pop" style={{ ...clay(C.white, 36), padding: "24px 28px", marginBottom: 24 }}>
        <div className="flex flex-wrap items-end gap-4">
          <Selector
            label="Kis role ke against check karna hai?"
            placeholder="General fresher role"
            value={driveId || undefined}
            onChange={(v) => setDriveId(v ?? "")}
            options={drives.map((d) => ({
              value: d.id,
              label: `${d.company.name} — ${d.role_title}`,
            }))}
          />

          <PuffyButton isLoading={running} onClick={run}>
            {running ? "Check chal raha hai..." : "Run ATS check"}
          </PuffyButton>

          <PuffyButton href="/student/resume-builder" tone="soft">
            Resume Builder kholo
          </PuffyButton>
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
        <div className="space-y-5">
          <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "28px 32px" }}>
            <div className="flex flex-wrap items-center gap-6">
              <ScoreRing score={selected.score} band={selected.band} />

              <div className="min-w-52 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <PuffyChip
                    bg={(BAND_CHIP[selected.band] ?? { bg: C.lavender }).bg}
                    color={(BAND_CHIP[selected.band] ?? { color: C.violetDeep }).color}
                  >
                    {BAND_LABEL[selected.band]}
                  </PuffyChip>
                  <span style={{ fontSize: 13.5, color: C.muted, fontWeight: 600 }}>
                    {selected.report.targetLabel ??
                      (selected.report.companyName
                        ? `${selected.report.companyName} — ${selected.report.roleTitle}`
                        : selected.report.roleTitle)}
                  </span>
                </div>
                <p style={{ fontSize: 15.5, lineHeight: 1.6, marginTop: 12, maxWidth: 560 }}>
                  {a?.verdict ??
                    "Instant report ready hai. AI deep analysis ke liye neeche dobara try karo."}
                </p>
              </div>

              <ScoreSparkline reports={reports} />
            </div>
          </section>

          <section className="clay-pop clay-pop-2" style={{ ...clay(C.white, 36), padding: "28px 32px" }}>
            <div className="space-y-5">
              <ClayHeading>Score breakdown — har point kahan se aaya</ClayHeading>

              <ComponentBar label="Skills match" points={c.skills.points} max={c.skills.max}>
                <div className="ml-36 mt-2 flex flex-wrap items-center gap-2">
                  {c.skills.matched.map((s) => (
                    <PuffyChip key={s} bg={C.mint} color="#14532D">
                      ✓ {s}
                    </PuffyChip>
                  ))}
                  {c.skills.missing.map((s) => (
                    <PuffyChip key={s} bg={C.peach} color="#7A2E14">
                      ✗ {s}
                    </PuffyChip>
                  ))}
                  {c.skills.note && (
                    <Text type="supporting" color="secondary">
                      {c.skills.note}
                    </Text>
                  )}
                </div>
              </ComponentBar>

              <ComponentBar label="Sections" points={c.sections.points} max={c.sections.max}>
                <div className="ml-36 mt-1.5">
                  <Text type="supporting" color="secondary" display="block">
                    Found: {c.sections.found.join(", ") || "none"}
                    {c.sections.missing.length > 0 && ` · Missing: ${c.sections.missing.join(", ")}`}
                  </Text>
                </div>
              </ComponentBar>

              <ComponentBar label="Numbers in bullets" points={c.quantified.points} max={c.quantified.max}>
                <div className="ml-36 mt-1.5">
                  <Text type="supporting" color="secondary" display="block">
                    {c.quantified.withNumbers} of {c.quantified.totalBullets} bullets have a number or result.
                  </Text>
                </div>
              </ComponentBar>

              <ComponentBar label="Contact info" points={c.contact.points} max={c.contact.max}>
                <div className="ml-36 mt-1.5">
                  <Text type="supporting" color="secondary" display="block">
                    {c.contact.checks.map((x) => `${x.ok ? "✓" : "✗"} ${x.label}`).join(" · ")}
                  </Text>
                </div>
              </ComponentBar>

              <ComponentBar label="Length" points={c.length.points} max={c.length.max}>
                <div className="ml-36 mt-1.5">
                  <Text type="supporting" color="secondary" display="block">
                    {c.length.words} words. {c.length.note}
                  </Text>
                </div>
              </ComponentBar>
            </div>
          </section>

          {!a && (
            <section style={{ ...clay(C.skyTint, 36), padding: "28px 32px" }}>
              <ClayHeading>AI deep analysis abhi busy hai</ClayHeading>
              <p style={{ fontSize: 14.5, color: C.muted, lineHeight: 1.6, marginTop: 8 }}>
                Score aur breakdown upar ready hai — ye bina AI ke banta hai.
                AI wala hissa (top fixes, kamzor bullets) free-tier limit ki
                wajah se ruk gaya. Ek minute baad dobara Run karo, poora
                analysis mil jayega.
              </p>
              <div style={{ marginTop: 16 }}>
                <PuffyButton isLoading={running} onClick={run}>
                  {running ? "Check chal raha hai..." : "AI analysis dobara try karo"}
                </PuffyButton>
              </div>
            </section>
          )}

          {a && (
          <>
          <section style={{ ...clay(C.butterTint, 36), padding: "28px 32px" }}>
            <ClayHeading>Top 3 fixes — pehle ye karo</ClayHeading>
            <div className="mt-4 space-y-3">
              {a.topFixes.map((f, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span
                    className="flex shrink-0 items-center justify-center"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                      background: "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)",
                      boxShadow:
                        "inset 4px 4px 7px rgba(255,255,255,0.4), inset -4px -4px 7px rgba(0,0,0,0.16), 5px 7px 11px rgba(90,70,180,0.28)",
                      color: "#FFFFFF",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    {i + 1}
                  </span>
                  <p style={{ fontSize: 15, lineHeight: 1.55, paddingTop: 4 }}>{f}</p>
                </div>
              ))}
            </div>

            {a.missingKeywords.length > 0 && (
              <>
                <div style={{ marginTop: 22 }}>
                  <ClayHeading>Missing keywords (role maangta hai, resume me nahi)</ClayHeading>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {a.missingKeywords.map((k) => (
                    <PuffyChip key={k} bg={C.butter} color="#6B4E00">
                      {k}
                    </PuffyChip>
                  ))}
                </div>
              </>
            )}

            {a.roleFitNotes.length > 0 && (
              <>
                <div style={{ marginTop: 22 }}>
                  <ClayHeading>Role fit notes</ClayHeading>
                </div>
                <ul className="mt-3 space-y-2" style={{ listStyle: "none", padding: 0 }}>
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
                          marginTop: 7,
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ fontSize: 15, lineHeight: 1.55 }}>{n}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          {a.weakBullets.length > 0 && (
            <section style={{ ...clay(C.white, 36), padding: "28px 32px" }}>
              <ClayHeading>Kamzor bullets — better version ke saath</ClayHeading>

              <div className="mt-4 space-y-4">
                {a.weakBullets.map((w, i) => (
                  <div key={i} style={{ ...clay(C.lavenderPale, 28), padding: "20px 22px" }}>
                    <div style={{ ...clay(C.peachTint, 20), padding: "12px 16px" }}>
                      <p style={{ fontSize: 14.5, lineHeight: 1.55, color: "#7A2E14" }}>
                        ✗ {w.original}
                      </p>
                    </div>
                    <div style={{ ...clay(C.mintTint, 20), padding: "12px 16px", marginTop: 10 }}>
                      <p style={{ fontSize: 14.5, lineHeight: 1.55, color: "#14532D" }}>
                        ✓ {w.better}
                      </p>
                    </div>
                    <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, marginTop: 10 }}>
                      {w.why}
                    </p>
                    <div style={{ marginTop: 12 }}>
                      <PuffyButton small tone="soft" onClick={() => copyText(w.better)}>
                        Better version copy karo
                      </PuffyButton>
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 14 }}>
                [add number] wali jagah apna asli number bharna — AI number invent nahi karta.
              </p>
            </section>
          )}
          </>
          )}
        </div>
      ) : (
        <section style={{ ...clay(C.lavenderPale, 36), padding: "28px 32px" }}>
          <p style={{ fontSize: 15, color: C.muted, lineHeight: 1.6 }}>
            Abhi koi report nahi hai. Upar role choose karke Run dabao — active
            resume check hoga.
          </p>
        </section>
      )}

      {reports.length > 1 && (
        <section style={{ ...clay(C.white, 36), padding: "24px 28px", marginTop: 20 }}>
          <ClayHeading>Purane checks</ClayHeading>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {reports.map((r) => (
              <PuffyButton
                key={r.id}
                small
                tone={selected?.id === r.id ? "violet" : "soft"}
                onClick={() => setSelected(r)}
              >
                {`${r.score}/100 · ${r.report.companyName || "General"} · ${new Date(r.createdAt).toLocaleDateString("en-IN")}${r.report.aiStatus === "BUSY" ? " · AI pending" : ""}`}
              </PuffyButton>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
