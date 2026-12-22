"use client";

// ai resume builder: chat left, live editable resume right
// clay styled pass: puffy chat side, the resume document itself stays clean
import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { api, get, apiError, isNotFound } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { ErrorState, PageHeader, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

interface Section {
  id: string;
  type: string;
  title: string;
  bullets: string[];
  done: boolean;
  sortOrder: number;
}

interface Message {
  role: "student" | "agent";
  text: string;
}

interface DraftView {
  draft: { id: string; status: string; title: string };
  sections: Section[];
  messages: Message[];
  header: {
    fullName: string;
    email: string;
    phone: string;
    githubUrl: string;
    linkedinUrl: string;
  };
}

const SECTION_ORDER = [
  "SUMMARY",
  "PROJECTS",
  "SKILLS",
  "EXPERIENCE",
  "ACHIEVEMENTS",
  "EDUCATION",
];

const TEMPLATES = [
  { id: "classic", label: "Classic" },
  { id: "modern", label: "Modern" },
  { id: "compact", label: "Compact" },
] as const;

type Template = (typeof TEMPLATES)[number]["id"];

// clay palette, same as home-clay
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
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
  onClick,
  tone = "violet",
  isLoading = false,
  small = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "violet" | "soft";
  isLoading?: boolean;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      className="clay-btn"
      onClick={onClick}
      disabled={isLoading}
      style={{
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
        whiteSpace: "nowrap",
        opacity: isLoading ? 0.75 : 1,
      }}
    >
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

const clayStyles = `
  .clay-pop { animation: clayPop .6s ${SPRING} both; }
  .clay-pop-1 { animation-delay: .08s; }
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
  .clay-dots span { animation: clayDot 1.2s ease-in-out infinite; display: inline-block; }
  .clay-dots span:nth-child(2) { animation-delay: .15s; }
  .clay-dots span:nth-child(3) { animation-delay: .3s; }
  @keyframes clayDot {
    0%, 100% { transform: translateY(0); opacity: .45; }
    50% { transform: translateY(-3px); opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .clay-pop, .clay-dots span { animation: none !important; }
    .clay-btn { transition: none !important; }
  }
  /* mobile-only blocks stay hidden on desktop */
  .rb-m-only { display: none; }
  @media (max-width: 1023px) {
    .rb-m-only { display: block; }
    .rb-root h1 { font-size: 24px !important; line-height: 1.2 !important; }
    .rb-tools { display: none !important; }
    .rb-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
    .rb-chat { height: auto !important; border-radius: 32px !important; }
    .rb-chat-scroll { max-height: 44dvh; padding: 16px !important; }
    .rb-input-row { flex-direction: column; align-items: stretch !important; padding: 14px !important; }
    .rb-input-row .clay-btn { width: 100%; min-height: 52px !important; }
    .rb-input-row input { font-size: 16px !important; min-height: 52px; border: 1.5px solid #7E6CC4 !important; border-radius: 18px !important; padding: 0 14px !important; background: #fff !important; width: 100%; box-sizing: border-box; }
    .rb-preview { height: auto !important; border-radius: 32px !important; }
    .rb-preview-paper { max-height: 60dvh; padding: 20px !important; }
    .rb-see-more { font-family: var(--font-fredoka), sans-serif; font-weight: 600; font-size: 18px; margin: 22px 0 12px; }
    .rb-row { background: #fff; border-radius: 28px; box-shadow: inset 6px 6px 12px rgba(255,255,255,.7), inset -6px -6px 12px rgba(43,33,69,.08), 12px 16px 24px rgba(90,70,180,.18); margin-bottom: 12px; overflow: hidden; }
    .rb-row summary { list-style: none; cursor: pointer; min-height: 64px; display: flex; align-items: center; gap: 14px; padding: 14px 18px; }
    .rb-row summary::-webkit-details-marker { display: none; }
    .rb-row .rb-row-body { padding: 4px 18px 18px; }
    .rb-start-card { padding: 28px 20px !important; }
  }
`;

const INPUT_DRAFT_KEY = "resume-builder-input";

export default function ResumeBuilderPage() {
  const toast = useToast();
  const [view, setView] = useState<DraftView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [template, setTemplate] = useState<Template>("classic");
  const [generating, setGenerating] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  // reopen the same draft after refresh
  function load() {
    const saved = localStorage.getItem("resumeDraftId");

    if (!saved) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    get<DraftView>(`/student/resume-agent/${saved}`)
      .then(setView)
      .catch((err) => {
        // only a real 404 means the draft is gone; a hiccup keeps the id
        if (isNotFound(err)) localStorage.removeItem("resumeDraftId");
        else setLoadError(apiError(err));
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  // bring back a chat message that never got sent
  useEffect(() => {
    const saved = loadDraft<string>(INPUT_DRAFT_KEY);
    if (saved) setInput(saved);
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [view?.messages.length, sending]);

  async function start() {
    setSending(true);
    try {
      const res = await api.post("/student/resume-agent/start");
      setView(res.data.data);
      localStorage.setItem("resumeDraftId", res.data.data.draft.id);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setSending(false);
    }
  }

  async function send() {
    if (!view || input.trim() === "" || sending) return;

    const text = input.trim();
    setInput("");
    setSending(true);

    // show the student message right away
    setView({
      ...view,
      messages: [...view.messages, { role: "student", text }],
    });

    try {
      const res = await api.post(
        `/student/resume-agent/${view.draft.id}/message`,
        { text },
      );
      setView(res.data.data);
      clearDraft(INPUT_DRAFT_KEY);
    } catch (err) {
      toast(apiError(err), "error");
      // the message never saved: give the words back
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  // direct edit: save the section bullets the student changed
  async function saveBullets(section: Section, bullets: string[]) {
    if (!view) return;

    try {
      const res = await api.patch(
        `/student/resume-agent/${view.draft.id}/sections/${section.id}`,
        { bullets },
      );
      setView(res.data.data);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  function editBullet(section: Section, index: number, text: string) {
    const bullets = section.bullets.map((b, i) => (i === index ? text : b));
    saveBullets(section, bullets);
  }

  function addBullet(section: Section) {
    saveBullets(section, [...section.bullets, "New point — click to edit"]);
  }

  function removeBullet(section: Section, index: number) {
    saveBullets(
      section,
      section.bullets.filter((_, i) => i !== index),
    );
  }

  async function downloadPdf() {
    if (!view || generating) return;

    setGenerating(true);
    try {
      const res = await api.post(
        `/student/resume-agent/${view.draft.id}/pdf`,
        { template },
      );

      const file = await api.get(res.data.data.downloadPath, {
        responseType: "blob",
      });

      const url = URL.createObjectURL(file.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${view.header.fullName.replace(/\s+/g, "-")}-Resume.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      toast("PDF ready — set as your active resume");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <Loading />;

  // the draft fetch failed: the draft is still saved, just unreachable
  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your resume draft"
        message="This is on us, not you — your draft is safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!view) {
    return (
      <div className="rb-root" style={{ color: C.ink }}>
        <style>{clayStyles}</style>
        <PageHeader
          title="AI Resume Builder"
          subtitle="Chat with the agent, watch your resume build live, edit anything directly."
        />
        <section className="clay-pop rb-start-card" style={{ ...clay(C.white, 36), padding: "40px 36px" }}>
          <div className="text-center">
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>
              Your resume, built by talking
            </p>
            <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6, marginTop: 10, maxWidth: 520, marginInline: "auto" }}>
              The agent will interview you in simple language — Hinglish bhi
              chalega — and write polished resume bullets for you. Your profile
              details are already filled in.
            </p>
            <div style={{ marginTop: 22 }}>
              <PuffyButton isLoading={sending} onClick={start}>
                {sending ? "Starting..." : "Start building my resume"}
              </PuffyButton>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const ordered = SECTION_ORDER.map((t) =>
    view.sections.find((s) => s.type === t),
  ).filter(Boolean) as Section[];

  const contact = [
    view.header.email,
    view.header.phone,
    view.header.githubUrl,
    view.header.linkedinUrl,
  ]
    .filter(Boolean)
    .join(" | ");

  const headingColor = template === "modern" ? "text-blue-700" : "text-neutral-900";
  const bodyText = template === "compact" ? "text-[13px]" : "text-sm";

  const doneCount = ordered.filter((s) => s.done).length;

  return (
    <div className="rb-root" style={{ color: C.ink }}>
      <style>{clayStyles}</style>
      <PageHeader
        title="AI Resume Builder"
        subtitle="Left: chat with the agent. Right: your live resume — click any line to edit it yourself."
      />

      <div className="rb-tools mb-5 flex flex-wrap items-center gap-3">
        {TEMPLATES.map((t) => (
          <PuffyButton
            key={t.id}
            small
            tone={template === t.id ? "violet" : "soft"}
            onClick={() => setTemplate(t.id)}
          >
            {t.label}
          </PuffyButton>
        ))}

        <PuffyChip bg={C.lavender} color={C.violetDeep}>
          Status: {view.draft.status}
        </PuffyChip>

        <div className="ml-auto">
          <PuffyButton isLoading={generating} onClick={downloadPdf}>
            {generating ? "Making PDF..." : "Download PDF"}
          </PuffyButton>
        </div>
      </div>

      
      {/* mobile coach header, from the mobile design frame */}
      <section className="rb-m-only clay-pop" style={{ ...clay(C.white, 32), padding: 20, marginBottom: 16 }}>
        <div className="flex items-center gap-3">
          <span aria-hidden style={{ ...clay(C.violet, 999, true), width: 48, height: 48, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>AI</span>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>Your resume coach</p>
          <span style={{ marginLeft: "auto" }}>
            <PuffyChip bg={C.lavender} color={C.violetDeep}>{doneCount} of {ordered.length} done</PuffyChip>
          </span>
        </div>
        <div className="flex items-center" style={{ marginTop: 16, fontSize: 13, fontWeight: 700 }}>
          <span>Coach progress</span>
          <span style={{ marginLeft: "auto", color: C.violetDeep }}>Step {Math.min(doneCount + 1, ordered.length)} of {ordered.length}</span>
        </div>
        <div aria-hidden style={{ height: 12, borderRadius: 999, background: C.lavenderPale, marginTop: 8, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${ordered.length ? (doneCount / ordered.length) * 100 : 0}%`, borderRadius: 999, background: C.violet }} />
        </div>
      </section>

<div className="rb-grid grid gap-5 lg:grid-cols-2">
        {/* chat side: soft clay bubbles */}
        <section className="clay-pop rb-chat" style={{ ...clay(C.white, 36), height: "70vh", overflow: "hidden" }}>
          <div className="flex h-full flex-col">
            <div className="rb-chat-scroll flex-1 space-y-3 overflow-y-auto" style={{ padding: 20 }}>
              {view.messages.map((m, i) =>
                m.role === "student" ? (
                  <div
                    key={i}
                    className="ml-auto max-w-[85%] whitespace-pre-wrap"
                    style={{
                      ...clay(C.violet, 26, true),
                      borderBottomRightRadius: 10,
                      padding: "12px 16px",
                      fontSize: 14.5,
                      lineHeight: 1.55,
                      color: "#FFFFFF",
                      width: "fit-content",
                    }}
                  >
                    {m.text}
                  </div>
                ) : (
                  <div
                    key={i}
                    className="max-w-[85%] whitespace-pre-wrap"
                    style={{
                      ...clay(C.lavenderPale, 26),
                      borderBottomLeftRadius: 10,
                      padding: "12px 16px",
                      fontSize: 14.5,
                      lineHeight: 1.55,
                      color: C.ink,
                      width: "fit-content",
                    }}
                  >
                    {m.text}
                  </div>
                ),
              )}

              {sending && (
                <div
                  className="max-w-[85%]"
                  style={{
                    ...clay(C.lavenderPale, 26),
                    borderBottomLeftRadius: 10,
                    padding: "12px 16px",
                    fontSize: 14.5,
                    color: C.muted,
                    width: "fit-content",
                  }}
                >
                  Agent soch raha hai
                  <span className="clay-dots" aria-hidden>
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                </div>
              )}

              <div ref={chatEnd} />
            </div>

            <div
              className="rb-input-row flex items-center gap-3"
              style={{ borderTop: `2px solid ${C.lavender}`, padding: 14 }}
            >
              <div className="min-w-0 flex-1">
                <TextInput
                  label="Your answer"
                  isLabelHidden
                  value={input}
                  onChange={(v) => {
                    setInput(v);
                    saveDraft(INPUT_DRAFT_KEY, v);
                  }}
                  onEnter={send}
                  placeholder="Apne words me jawab do — Hinglish bhi chalega"
                />
              </div>
              <PuffyButton isLoading={sending} onClick={send}>
                Send
              </PuffyButton>
            </div>
          </div>
        </section>

        {/* resume side: clay frame, the document inside stays clean paper */}
        <section className="clay-pop clay-pop-1 rb-preview" style={{ ...clay(C.lavenderPale, 36), height: "70vh", overflow: "hidden", padding: 14 }}>
          <div
            className="rb-preview-paper h-full overflow-y-auto"
            style={{ background: C.white, borderRadius: 24, padding: 28 }}
          >
            <h2 className={`text-2xl font-bold ${headingColor}`}>
              {view.header.fullName}
            </h2>

            {contact && (
              <p className="mt-1 text-xs text-neutral-500">{contact}</p>
            )}

            {ordered.map((section) => (
              <div key={section.id} className="mt-5">
                <div className="flex items-center gap-2">
                  <h3
                    className={`text-sm font-bold tracking-wide ${headingColor}`}
                  >
                    {section.title.toUpperCase()}
                  </h3>

                  {section.done && (
                    <span
                      style={{
                        ...claySmall(C.mint),
                        padding: "3px 10px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#14532D",
                      }}
                    >
                      done
                    </span>
                  )}

                  <div className="ml-auto">
                    <button
                      type="button"
                      className="clay-btn"
                      onClick={() => addBullet(section)}
                      style={{
                        ...claySmall(C.lavenderPale),
                        padding: "5px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        color: C.violetDeep,
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      + add line
                    </button>
                  </div>
                </div>

                {template !== "modern" && (
                  <div className="mt-1 border-b border-neutral-300" />
                )}

                <ul className={`mt-2 space-y-1.5 ${bodyText}`}>
                  {section.bullets.map((b, i) => (
                    <li key={i} className="group flex items-start gap-1.5">
                      <span className="mt-0.5 text-neutral-400">•</span>

                      <span
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          editBullet(section, i, e.currentTarget.innerText.trim())
                        }
                        className="flex-1 rounded px-1 outline-none"
                        style={{ transition: "background .15s ease" }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = C.butterTint)}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                        onFocus={(e) => (e.currentTarget.style.background = C.butterTint)}
                      >
                        {b}
                      </span>

                      <span className="hidden group-hover:block">
                        <button
                          type="button"
                          aria-label="Remove line"
                          className="clay-btn"
                          onClick={() => removeBullet(section, i)}
                          style={{
                            ...claySmall(C.peach),
                            width: 26,
                            height: 26,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 15,
                            fontWeight: 700,
                            color: "#7A2E14",
                            border: "none",
                            cursor: "pointer",
                          }}
                        >
                          ×
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {ordered.length === 0 && (
              <Text type="supporting" color="secondary" display="block">
                Agent se baat shuru karo — resume yahan live banta dikhega.
              </Text>
            )}
          </div>
        </section>
      </div>

      {/* mobile see-more rows, same controls as the desktop toolbar */}
      <div className="rb-m-only">
        <p className="rb-see-more">See more</p>
        <details className="rb-row">
          <summary>
            <span aria-hidden style={{ ...claySmall(C.lavenderPale), width: 44, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: "#5F3FE0" }}>●</span>
            <span>
              <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>Templates</span>
              <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>Classic · Modern · Compact</span>
            </span>
            <span aria-hidden style={{ marginLeft: "auto", color: "#9A3F0E", fontSize: 20 }}>›</span>
          </summary>
          <div className="rb-row-body">
            <div className="flex flex-wrap gap-3">
              {TEMPLATES.map((t) => (
                <PuffyButton key={t.id} small tone={template === t.id ? "violet" : "soft"} onClick={() => setTemplate(t.id)}>
                  {t.label}
                </PuffyButton>
              ))}
            </div>
          </div>
        </details>
        <details className="rb-row">
          <summary>
            <span aria-hidden style={{ ...claySmall(C.lavenderPale), width: 44, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: "#9A3F0E" }}>↓</span>
            <span>
              <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>Download PDF</span>
              <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>Sets it active · selectable text</span>
            </span>
            <span aria-hidden style={{ marginLeft: "auto", color: "#9A3F0E", fontSize: 20 }}>›</span>
          </summary>
          <div className="rb-row-body">
            <PuffyButton isLoading={generating} onClick={downloadPdf}>
              {generating ? "Making PDF..." : "Download PDF"}
            </PuffyButton>
          </div>
        </details>
      </div>
    </div>
  );
}
