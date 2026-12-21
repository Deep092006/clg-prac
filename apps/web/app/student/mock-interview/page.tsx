// ai mock interview: english-only interviewer, feedback report at the end
// clay styled pass: soft clay chat and a clay-soft full-screen report
"use client";

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError, isNotFound } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { ErrorState, Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";

interface Interview {
  id: string;
  driveId: string | null;
  roundType: string;
  totalQuestions: number;
  status: string;
  answeredCount: number;
  messages: { role: string; text: string }[];
  report: {
    overallBand: string;
    summary: string;
    perQuestion: {
      question: string;
      yourAnswerSummary: string;
      feedback: string;
      betterAnswer: string;
    }[];
    strengths: string[];
    weakAreas: string[];
    communicationNotes: string[];
    nextSteps: string[];
  } | null;
  suggestedResources: {
    id: string;
    title: string;
    url: string;
    category: string;
    forArea: string;
  }[];
}

interface HistoryItem {
  id: string;
  roundType: string;
  totalQuestions: number;
  status: string;
  band: string | null;
  createdAt: string;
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
  butterTint: "#FFF6DE",
  skyTint: "#EAF5FF",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  body: "#F3F0FF",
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
  isDisabled = false,
  small = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "violet" | "soft";
  isLoading?: boolean;
  isDisabled?: boolean;
  small?: boolean;
}) {
  const disabled = isLoading || isDisabled;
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
    cursor: disabled ? "not-allowed" : "pointer",
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
    opacity: disabled ? 0.55 : 1,
  };
  if (href) {
    return (
      <NextLink href={href} className="clay-btn" style={style}>
        {children}
      </NextLink>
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
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// fredoka section heading inside clay panels
function ClayHeading({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: size, color: C.ink }}>{children}</h3>
  );
}

const clayStyles = `
  .clay-pop { animation: clayPop .6s ${SPRING} both; }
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
  .clay-answer { transition: border-color .15s ease, box-shadow .15s ease; }
  .clay-answer:focus {
    outline: none;
    border-color: ${C.violet} !important;
    box-shadow: inset 4px 4px 8px rgba(43,33,69,0.06), 0 0 0 4px rgba(106,69,232,0.18);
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
    .clay-btn, .clay-answer { transition: none !important; }
  }
`;

const ANSWER_DRAFT_KEY = "mock-answer";

export default function MockInterviewPage() {
  const toast = useToast();
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [drivesError, setDrivesError] = useState(false);
  const [interview, setInterview] = useState<Interview | null>(null);
  const [driveId, setDriveId] = useState("");
  const [roundType, setRoundType] = useState("MIXED");
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  function loadHistory() {
    setLoadError(null);
    get<HistoryItem[]>("/student/mock-interview")
      .then(setHistory)
      .catch((err) => setLoadError(apiError(err)));
  }

  function loadDrives() {
    setDrivesError(false);
    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrivesError(true));
  }

  // reopen an in-progress interview after refresh
  function restoreInterview() {
    const saved = localStorage.getItem("mockInterviewId");
    if (!saved) return;

    get<Interview>(`/student/mock-interview/${saved}`)
      .then((iv) => {
        if (iv.status === "IN_PROGRESS") setInterview(iv);
      })
      .catch((err) => {
        // only a real 404 means the interview is gone; a hiccup keeps the id
        if (isNotFound(err)) localStorage.removeItem("mockInterviewId");
        else setLoadError(apiError(err));
      });
  }

  function load() {
    loadHistory();
    loadDrives();
    restoreInterview();
  }

  useEffect(load, []);

  // bring back an answer that never got sent
  useEffect(() => {
    const saved = loadDraft<string>(ANSWER_DRAFT_KEY);
    if (saved) setAnswer(saved);
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight });
  }, [interview?.messages.length]);

  async function start() {
    setBusy(true);
    try {
      const res = await api.post("/student/mock-interview/start", {
        driveId: driveId || undefined,
        roundType,
        totalQuestions,
      });
      setInterview(res.data.data);
      localStorage.setItem("mockInterviewId", res.data.data.id);
      clearDraft(ANSWER_DRAFT_KEY);
      setAnswer("");
      loadHistory();
    } catch (err) {
      toast(apiError(err), "error");
      loadHistory();
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (!interview || !answer.trim()) return;
    setBusy(true);
    const text = answer.trim();
    setAnswer("");
    setInterview({
      ...interview,
      messages: [...interview.messages, { role: "student", text }],
    });
    try {
      const res = await api.post(`/student/mock-interview/${interview.id}/message`, { text });
      setInterview(res.data.data);
      clearDraft(ANSWER_DRAFT_KEY);
      if (res.data.data.status === "COMPLETED") {
        localStorage.removeItem("mockInterviewId");
        loadHistory();
      }
    } catch (err) {
      toast(apiError(err), "error");

      // server is the truth: refetch, restore the text only if it never saved
      try {
        const fresh = await get<Interview>(`/student/mock-interview/${interview.id}`);
        setInterview(fresh);
        const saved = fresh.messages.some(
          (m) => m.role === "student" && m.text === text,
        );
        if (saved) {
          clearDraft(ANSWER_DRAFT_KEY);
        } else {
          setAnswer(text);
          saveDraft(ANSWER_DRAFT_KEY, text);
        }
      } catch {
        setAnswer(text);
        saveDraft(ANSWER_DRAFT_KEY, text);
      }
    } finally {
      setBusy(false);
    }
  }

  async function end() {
    if (!interview) return;
    setBusy(true);
    try {
      const res = await api.post(`/student/mock-interview/${interview.id}/end`, {});
      setInterview(res.data.data);
      localStorage.removeItem("mockInterviewId");
      clearDraft(ANSWER_DRAFT_KEY);
      setAnswer("");
      loadHistory();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function openHistory(id: string) {
    try {
      const iv = await get<Interview>(`/student/mock-interview/${id}`);
      setInterview(iv);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  // history failed with nothing live to show: full error state
  if (loadError && !interview) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your mock interviews"
        message="This is on us, not you — your past interviews are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!history && !interview) return <Loading />;

  const pastInterviews = history ?? [];
  const r = interview?.report;
  // answered 0 means question 1 is on screen
  const currentQuestion = interview
    ? Math.min(interview.answeredCount + 1, interview.totalQuestions)
    : 0;

  return (
    <div style={{ color: C.ink }}>
      <style>{clayStyles}</style>
      <PageHeader
        title="AI Mock Interview"
        subtitle="A real interviewer asks one question at a time in English. You get a full feedback report at the end."
      />

      {/* history failed but a live interview is on screen: warn, don't hide it */}
      {loadError && interview && (
        <div style={{ marginBottom: 20 }}>
          <ErrorState
        detail={loadError}
            title="We couldn't load your past interviews"
            message="Your current interview below is fine. Your past interviews are safe."
            onRetry={loadHistory}
          />
        </div>
      )}

      {!interview && (
        <section className="clay-pop" style={{ ...clay(C.white, 36), padding: "28px 32px", marginBottom: 24 }}>
          <ClayHeading>Set up your mock interview</ClayHeading>

          <div className="mt-4 flex flex-wrap items-end gap-5">
            <Selector
              label="Target drive"
              placeholder="General interview"
              value={driveId || undefined}
              onChange={(v) => setDriveId(v ?? "")}
              options={drives.map((d) => ({
                value: d.id,
                label: `${d.company.name} — ${d.role_title}`,
              }))}
            />

            <div>
              <Text type="supporting" display="block">
                Round type
              </Text>
              <div className="mt-1.5 flex gap-2">
                {["TECHNICAL", "HR", "MIXED"].map((t) => (
                  <PuffyButton
                    key={t}
                    small
                    tone={roundType === t ? "violet" : "soft"}
                    onClick={() => setRoundType(t)}
                  >
                    {t === "HR" ? "HR" : t.charAt(0) + t.slice(1).toLowerCase()}
                  </PuffyButton>
                ))}
              </div>
            </div>

            <div>
              <Text type="supporting" display="block">
                Questions
              </Text>
              <div className="mt-1.5 flex gap-2">
                {[5, 8].map((n) => (
                  <PuffyButton
                    key={n}
                    small
                    tone={totalQuestions === n ? "violet" : "soft"}
                    onClick={() => setTotalQuestions(n)}
                  >
                    {String(n)}
                  </PuffyButton>
                ))}
              </div>
            </div>

            <PuffyButton isLoading={busy} onClick={start}>
              {busy ? "Interviewer is joining..." : "Start interview"}
            </PuffyButton>
          </div>

          <p style={{ fontSize: 13.5, color: C.muted, marginTop: 16 }}>
            Tip: answer in full sentences, like a real interview. Short answers
            get a follow-up question.
          </p>

          {drivesError && (
            <p role="status" style={{ fontSize: 13.5, color: C.muted, marginTop: 10, lineHeight: 1.55 }}>
              We couldn&apos;t load your drives, so only a general interview is available for now —{" "}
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
      )}

      {interview && (
        <div className="space-y-4">
          {/* full-height clay chat panel */}
          <section
            className="clay-pop"
            style={{ ...clay(C.white, 36), height: "calc(100vh - 230px)", minHeight: 480, padding: "24px 28px" }}
          >
            <div className="flex h-full flex-col">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <ClayHeading>
                  {interview.roundType === "HR" ? "HR" : interview.roundType.charAt(0) + interview.roundType.slice(1).toLowerCase()} round
                </ClayHeading>

                {interview.status === "IN_PROGRESS" ? (
                  <>
                    <PuffyChip bg={C.lavender} color={C.violetDeep}>
                      Question {currentQuestion} of {interview.totalQuestions}
                    </PuffyChip>
                    <div className="w-40">
                      <ProgressBar
                        label="Interview progress"
                        isLabelHidden
                        value={currentQuestion}
                        max={interview.totalQuestions}
                        variant="accent"
                      />
                    </div>
                    <div className="ml-auto">
                      <PuffyButton small tone="soft" isDisabled={busy} onClick={end}>
                        End interview
                      </PuffyButton>
                    </div>
                  </>
                ) : (
                  <>
                    <PuffyChip bg={C.mint} color="#14532D">
                      ✓ Completed
                    </PuffyChip>
                    <div className="ml-auto">
                      <PuffyButton onClick={() => setShowReport(true)}>
                        View feedback report
                      </PuffyButton>
                    </div>
                  </>
                )}
              </div>

              <div ref={chatRef} className="flex-1 space-y-3 overflow-y-auto pr-1">
                {interview.messages
                  .filter(
                    (m) =>
                      m.text !== "I am ready. Please start the interview." &&
                      m.text !==
                        "Please end the interview now and give me the feedback report based on my answers so far.",
                  )
                  .map((m, i) =>
                    m.role === "student" ? (
                      <div
                        key={i}
                        className="ml-auto max-w-[85%]"
                        style={{
                          ...clay(C.violet, 26, true),
                          borderBottomRightRadius: 10,
                          padding: "12px 16px",
                          color: "#FFFFFF",
                          width: "fit-content",
                        }}
                      >
                        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 12.5, letterSpacing: "0.04em", display: "block", opacity: 0.85 }}>
                          YOU
                        </span>
                        <span className="whitespace-pre-wrap" style={{ fontSize: 14.5, lineHeight: 1.55, display: "block", marginTop: 3 }}>
                          {m.text}
                        </span>
                      </div>
                    ) : (
                      <div
                        key={i}
                        className="max-w-[85%]"
                        style={{
                          ...clay(C.lavenderPale, 26),
                          borderBottomLeftRadius: 10,
                          padding: "12px 16px",
                          color: C.ink,
                          width: "fit-content",
                        }}
                      >
                        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 12.5, letterSpacing: "0.04em", display: "block", color: C.violetDeep }}>
                          INTERVIEWER
                        </span>
                        <span className="whitespace-pre-wrap" style={{ fontSize: 14.5, lineHeight: 1.55, display: "block", marginTop: 3 }}>
                          {m.text}
                        </span>
                      </div>
                    ),
                  )}

                {busy && interview.status === "IN_PROGRESS" && (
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
                    Interviewer is thinking
                    <span className="clay-dots" aria-hidden>
                      <span>.</span>
                      <span>.</span>
                      <span>.</span>
                    </span>
                  </div>
                )}
              </div>

              {interview.status === "IN_PROGRESS" && (
                <div className="mt-4 flex items-end gap-3">
                  {/* native textarea kept: astryx TextArea has no ctrl+enter key handler */}
                  <textarea
                    className="clay-answer flex-1"
                    rows={3}
                    placeholder="Type your answer in English..."
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      saveDraft(ANSWER_DRAFT_KEY, e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                    }}
                    style={{
                      borderRadius: 24,
                      border: `2px solid ${C.lavender}`,
                      background: C.white,
                      padding: "12px 16px",
                      fontSize: 14.5,
                      lineHeight: 1.55,
                      color: C.ink,
                      resize: "vertical",
                      boxShadow: "inset 4px 4px 8px rgba(43,33,69,0.05)",
                    }}
                  />
                  <PuffyButton isLoading={busy} isDisabled={!answer.trim()} onClick={send}>
                    Send answer
                  </PuffyButton>
                </div>
              )}
            </div>
          </section>

          {r && showReport && (
            <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: C.body }}>
              <style>{clayStyles}</style>
              <div className="mx-auto max-w-5xl space-y-5 px-4 py-8" style={{ color: C.ink }}>
                <div className="flex items-center gap-3">
                  <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 30 }}>Feedback report</h2>
                  <div className="ml-auto">
                    <PuffyButton tone="soft" onClick={() => setShowReport(false)}>
                      Back to chat
                    </PuffyButton>
                  </div>
                </div>

              <section className="clay-pop" style={{ ...clay(C.white, 36), padding: "26px 30px" }}>
                <div className="flex flex-wrap items-center gap-4">
                  <PuffyChip
                    bg={(BAND_CHIP[r.overallBand] ?? { bg: C.lavender }).bg}
                    color={(BAND_CHIP[r.overallBand] ?? { color: C.violetDeep }).color}
                  >
                    {BAND_LABEL[r.overallBand]}
                  </PuffyChip>
                  <p style={{ fontSize: 15.5, lineHeight: 1.6, maxWidth: 640 }}>{r.summary}</p>
                </div>
              </section>

              <div className="grid gap-5 md:grid-cols-2">
                <section style={{ ...clay(C.mintTint, 36), padding: "26px 30px" }}>
                  <ClayHeading>Strengths</ClayHeading>
                  <ul className="mt-3 space-y-2" style={{ listStyle: "none", padding: 0 }}>
                    {r.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          aria-hidden
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            background: "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)",
                            boxShadow: "inset 3px 3px 5px rgba(255,255,255,0.45), 3px 4px 7px rgba(47,169,124,0.3)",
                            color: "#FFFFFF",
                            fontSize: 12,
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            marginTop: 1,
                          }}
                        >
                          ✓
                        </span>
                        <span style={{ fontSize: 15, lineHeight: 1.55 }}>{s}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section style={{ ...clay(C.white, 36), padding: "26px 30px" }}>
                  <ClayHeading>Weak areas</ClayHeading>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.weakAreas.map((w) => (
                      <PuffyChip key={w} bg={C.peach} color="#7A2E14">
                        {w}
                      </PuffyChip>
                    ))}
                  </div>

                  {interview.suggestedResources.length > 0 && (
                    <>
                      <div style={{ marginTop: 20 }}>
                        <ClayHeading>Study these next</ClayHeading>
                      </div>
                      <div className="mt-3 space-y-2.5">
                        {interview.suggestedResources.map((res) => (
                          <a
                            key={res.id}
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="clay-btn block"
                            style={{ textDecoration: "none", color: C.ink }}
                          >
                            <div style={{ ...clay(C.lavenderPale, 22), padding: "13px 17px" }}>
                              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>{res.title}</span>
                              <span style={{ fontSize: 13, color: C.muted }}> · for {res.forArea}</span>
                            </div>
                          </a>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              </div>

              <section style={{ ...clay(C.white, 36), padding: "26px 30px" }}>
                <ClayHeading>Question by question</ClayHeading>
                <div className="mt-4 space-y-4">
                  {r.perQuestion.map((q, i) => (
                    <div key={i} style={{ ...clay(C.lavenderPale, 28), padding: "20px 22px" }}>
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>
                        Q{i + 1}. {q.question}
                      </p>
                      <p style={{ fontSize: 14.5, lineHeight: 1.6, marginTop: 8 }}>
                        <strong>You said:</strong> {q.yourAnswerSummary}
                      </p>
                      <p style={{ fontSize: 14.5, lineHeight: 1.6, marginTop: 4 }}>
                        <strong>Feedback:</strong> {q.feedback}
                      </p>
                      <div style={{ ...clay(C.mintTint, 20), padding: "13px 16px", marginTop: 12 }}>
                        <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "#14532D" }}>
                          <strong>Better answer:</strong> {q.betterAnswer}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid gap-5 md:grid-cols-2">
                <section style={{ ...clay(C.skyTint, 36), padding: "26px 30px" }}>
                  <ClayHeading>Communication notes</ClayHeading>
                  <ul className="mt-3 space-y-2" style={{ listStyle: "none", padding: 0 }}>
                    {r.communicationNotes.map((n, i) => (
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
                </section>

                <section style={{ ...clay(C.butterTint, 36), padding: "26px 30px" }}>
                  <ClayHeading>Next steps</ClayHeading>
                  <div className="mt-3 space-y-2.5">
                    {r.nextSteps.map((n, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <span
                          className="flex shrink-0 items-center justify-center"
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                            background: "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)",
                            boxShadow:
                              "inset 3px 3px 6px rgba(255,255,255,0.4), inset -3px -3px 6px rgba(0,0,0,0.16), 4px 5px 9px rgba(90,70,180,0.28)",
                            color: "#FFFFFF",
                            fontFamily: fredoka,
                            fontWeight: 600,
                            fontSize: 13,
                          }}
                        >
                          {i + 1}
                        </span>
                        <span style={{ fontSize: 15, lineHeight: 1.55, paddingTop: 2 }}>{n}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <PuffyButton
                      onClick={() => {
                        setInterview(null);
                        loadHistory();
                      }}
                    >
                      New mock interview
                    </PuffyButton>
                    <PuffyButton href="/student/study-plan" tone="soft">
                      Make a study plan
                    </PuffyButton>
                  </div>
                </section>
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {pastInterviews.length > 0 && (
        <section style={{ ...clay(C.white, 36), padding: "24px 28px", marginTop: 20 }}>
          <ClayHeading>Past interviews</ClayHeading>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {pastInterviews.map((h) => (
              <PuffyButton key={h.id} small tone="soft" onClick={() => openHistory(h.id)}>
                {`${h.roundType} · ${h.totalQuestions}Q · ${h.status === "COMPLETED" && h.band ? BAND_LABEL[h.band] : "In progress"} · ${new Date(h.createdAt).toLocaleDateString("en-IN")}`}
              </PuffyButton>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
