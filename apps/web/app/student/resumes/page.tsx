"use client";

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";

interface Resume {
  id: string;
  file_id: string;
  original_name: string;
  size_bytes: number;
  is_active: boolean;
  created_at: string;
}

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
  butterTint: "#FFF6DE",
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
  href,
  onClick,
  tone = "violet",
  isDisabled = false,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: "violet" | "soft";
  isDisabled?: boolean;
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
    cursor: isDisabled ? "default" : "pointer",
    opacity: isDisabled ? 0.65 : 1,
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
    <button type="button" className="clay-btn" style={style} onClick={onClick} disabled={isDisabled}>
      {children}
    </button>
  );
}

// little puffy chip for the active / old state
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

// puffy PDF blob, like a little clay file token
function PdfBlob({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center"
      style={{
        width: 56,
        height: 56,
        borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
        background: active
          ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)"
          : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)",
        boxShadow:
          "inset 6px 6px 10px rgba(255,255,255,0.4), inset -6px -6px 10px rgba(0,0,0,0.18), 8px 11px 16px rgba(90,70,180,0.3)",
        color: "#FFFFFF",
        fontFamily: fredoka,
        fontWeight: 600,
        fontSize: 14,
      }}
    >
      PDF
    </span>
  );
}

export default function ResumesPage() {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [resumes, setResumes] = useState<Resume[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function load() {
    setLoadError(null);
    get<Resume[]>("/student/resumes")
      .then(setResumes)
      .catch((err) => setLoadError(apiError(err)));
  }

  useEffect(load, []);

  async function upload(file: File) {
    if (file.type !== "application/pdf") {
      toast("Only PDF resumes are allowed", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Resume must be under 5 MB", "error");
      return;
    }

    setBusy(true);
    try {
      const form = new FormData();
      form.append("resume", file);
      await api.post("/student/resumes", form);
      toast("Resume uploaded and set active");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function download(resume: Resume) {
    try {
      const res = await api.get(`/files/${resume.file_id}/download`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = resume.original_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your resumes"
        message="This is on us, not you — your resumes are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!resumes) return <Loading />;

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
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
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn, .clay-row { transition: none !important; }
        }
      `}</style>

      {/* page header in clay type, upload stays one puffy tap away */}
      <header className="clay-pop flex flex-wrap items-start justify-between gap-4" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>
            Resumes
          </h1>
          <p style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
            Your active resume rides with every application. Keep one strong version ready to fire.
          </p>
        </div>
        <div>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf"
            aria-label="Upload resume PDF"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
            }}
          />
          <PuffyButton isDisabled={busy} onClick={() => fileInput.current?.click()}>
            {busy ? "Uploading…" : "Upload resume"}
          </PuffyButton>
        </div>
      </header>

      {resumes.length === 0 ? (
        <section
          className="clay-pop clay-pop-1"
          style={{ ...clay(C.lavenderPale, 32), padding: "36px 32px", textAlign: "center" }}
        >
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>No resume yet</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>
            Upload a PDF resume (max 5 MB) to start applying
          </p>
          <div style={{ marginTop: 20 }}>
            <PuffyButton href="/student/resume-builder">Build a resume</PuffyButton>
          </div>
        </section>
      ) : (
        <div className="space-y-5">
          {resumes.map((r, i) => (
            <div
              key={r.id}
              className={`clay-row clay-pop ${i === 0 ? "clay-pop-1" : "clay-pop-2"}`}
              style={{ ...clay(r.is_active ? C.mintTint : C.white, 30), padding: "20px 24px" }}
            >
              <div className="flex flex-wrap items-center gap-4">
                <PdfBlob active={r.is_active} />
                <div className="min-w-0 flex-1">
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                    {r.original_name}
                  </p>
                  <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                    {(r.size_bytes / 1024).toFixed(0)} KB ·{" "}
                    {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {r.is_active ? (
                    <PuffyChip bg={C.mint} color="#14532D">
                      ✓ Active
                    </PuffyChip>
                  ) : (
                    <PuffyChip bg={C.lavenderPale} color={C.muted}>
                      Old
                    </PuffyChip>
                  )}
                  <PuffyButton tone="soft" onClick={() => download(r)}>
                    Download
                  </PuffyButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, marginTop: 20 }}>
        Uploading a new resume makes it active. Resumes already sent with
        applications stay frozen.
      </p>
    </div>
  );
}
