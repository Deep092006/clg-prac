// ai mock interview: english-only interviewer, feedback report at the end
// rebuilt to match the figma design: setup strip, chat + feedback cards, past strip
"use client";

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { Mic } from "lucide-react";
import { api, get, apiError, isNotFound } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { ApplicationSummary, DriveSummary } from "@/lib/types";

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

// only the counts we need from the home payload
interface HomeCounts {
  application_counts: Record<string, number>;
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
  style: extraStyle,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "violet" | "soft";
  isLoading?: boolean;
  isDisabled?: boolean;
  small?: boolean;
  style?: CSSProperties;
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
    ...extraStyle,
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

// "TECHNICAL" -> "Technical", "HR" stays "HR"
function typeLabel(t: string) {
  return t === "HR" ? "HR" : t.charAt(0) + t.slice(1).toLowerCase();
}

// the api sends ist text like "23 Dec 2026, 10:00 AM IST"; make it "Wed 23 Dec, 10:00 AM IST"
function formatRound(raw: string) {
  const d = new Date(raw.replace(/\s*IST$/, ""));
  if (Number.isNaN(d.getTime())) return raw;
  const weekday = d.toLocaleDateString("en-IN", { weekday: "short" });
  const dayMonth = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const time = d
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .replace("am", "AM")
    .replace("pm", "PM");
  return `${weekday} ${dayMonth}, ${time} IST`;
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
  .mock-select:focus {
    outline: none;
    box-shadow: inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 0 0 0 4px rgba(106,69,232,0.18);
  }
  .clay-dots span { animation: clayDot 1.2s ease-in-out infinite; display: inline-block; }
  .clay-dots span:nth-child(2) { animation-delay: .15s; }
  .clay-dots span:nth-child(3) { animation-delay: .3s; }
  @keyframes clayDot {
    0%, 100% { transform: translateY(0); opacity: .45; }
    50% { transform: translateY(-3px); opacity: 1; }
  }
  .mock-main {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 376px;
    gap: 24px;
    align-items: stretch;
  }
  .mock-chat { display: flex; flex-direction: column; height: 100%; min-height: 692px; }
  .mock-feedback { display: flex; flex-direction: column; height: 100%; min-height: 692px; }
  @media (max-width: 1179px) {
    .mock-main { grid-template-columns: minmax(0, 1fr); }
    .mock-chat { height: auto; min-height: 480px; }
    .mock-feedback { height: auto; min-height: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .clay-pop, .clay-dots span { animation: none !important; }
    .clay-btn, .clay-answer { transition: none !important; }
  }
  .mock-m-only { display: none; }
  @media (max-width: 1023px) {
    .mock-m-only { display: block; }
    .mock-root { display: flex; flex-direction: column; }
    .mock-root h1 { font-size: 24px !important; }
    .mock-head { order: 1; margin-bottom: 16px !important; }
    .mock-main { order: 2; margin-top: 0 !important; gap: 16px !important; }
    .mock-see-more { order: 3; font-family: var(--font-fredoka), sans-serif; font-weight: 600; font-size: 18px; margin: 22px 0 0; }
    .mock-setup { order: 4; padding: 20px !important; border-radius: 32px !important; margin-top: 12px; }
    .mock-past { order: 5; padding: 20px !important; border-radius: 32px !important; margin-top: 16px !important; }
    .mock-setup .clay-btn { min-height: 48px; }
    .mock-select { height: 48px !important; font-size: 16px !important; max-width: 100% !important; }
    .mock-chat { padding: 20px !important; border-radius: 32px !important; min-height: 0 !important; }
    .mock-feedback { padding: 20px !important; border-radius: 32px !important; }
    .mock-messages { max-height: 40dvh; }
    .mock-messages > div { max-width: 92% !important; }
    .clay-answer { font-size: 16px !important; height: 124px !important; padding: 14px 14px 32px !important; }
    .mock-send-row .clay-btn { width: 100% !important; min-height: 54px; }
    .mock-past .clay-btn { height: 44px !important; white-space: normal !important; text-align: left; }
    .mock-report-inner { padding: 20px 14px 32px !important; }
    .mock-report-inner h2 { font-size: 24px !important; }
    .mock-report-inner section { padding: 20px !important; border-radius: 32px !important; }
  }
`;

const ANSWER_DRAFT_KEY = "mock-answer";

// setup pill widths from the design
const TYPE_WIDTHS: Record<string, number> = { TECHNICAL: 118, HR: 76, MIXED: 96 };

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
  const [lastReport, setLastReport] = useState<Interview | null>(null);
  const [counts, setCounts] = useState<{ applied: number; inRounds: number; offers: number } | null>(null);
  const [realRound, setRealRound] = useState<string | null>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  // feedback card data: full interview of the latest completed mock, without opening it
  function loadLastReport(list: HistoryItem[]) {
    const completed = list.filter((h) => h.status === "COMPLETED");
    if (completed.length === 0) {
      setLastReport(null);
      return;
    }
    const latest = completed.reduce((a, b) =>
      new Date(b.createdAt).getTime() > new Date(a.createdAt).getTime() ? b : a,
    );
    get<Interview>(`/student/mock-interview/${latest.id}`)
      .then(setLastReport)
      .catch(() => {});
  }

  function loadHistory() {
    setLoadError(null);
    get<HistoryItem[]>("/student/mock-interview")
      .then((list) => {
        setHistory(list);
        loadLastReport(list);
      })
      .catch((err) => setLoadError(apiError(err)));
  }

  function loadDrives() {
    setDrivesError(false);
    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrivesError(true));
  }

  // extra reads for the banner and the counts line; both may fail quietly
  function loadExtras() {
    get<HomeCounts>("/student/home")
      .then((home) => {
        const c = home.application_counts ?? {};
        setCounts({
          applied: Object.values(c).reduce((sum, n) => sum + n, 0),
          inRounds: (c.IN_ROUNDS ?? 0) + (c.SHORTLISTED ?? 0),
          offers: (c.OFFERED ?? 0) + (c.ACCEPTED ?? 0),
        });
      })
      .catch(() => {});

    get<ApplicationSummary[]>("/student/applications")
      .then((apps) => {
        const now = Date.now();
        let best: { at: number; text: string } | null = null;
        for (const app of apps) {
          const raw = app.next_round?.scheduled_at_ist;
          if (!raw) continue;
          const at = new Date(raw.replace(/\s*IST$/, "")).getTime();
          // unparseable dates still count, they just sort last
          const when = Number.isNaN(at) ? Infinity : at;
          if (when !== Infinity && when < now) continue;
          if (!best || when < best.at) best = { at: when, text: formatRound(raw) };
        }
        setRealRound(best?.text ?? null);
      })
      .catch(() => {});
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
    loadExtras();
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
      setShowReport(false);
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
      setShowReport(false);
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

  // setup pills mirror the running interview once one exists
  const shownType = interview ? interview.roundType : roundType;
  const shownCount = interview ? interview.totalQuestions : totalQuestions;
  const setupLocked = interview !== null;

  const interviewDrive = interview?.driveId
    ? drives.find((d) => d.id === interview.driveId)
    : undefined;
  const targetText = interviewDrive
    ? `${interviewDrive.company.name} — ${interviewDrive.role_title}`
    : "General interview";

  // hide the synthetic kickoff/end messages the backend stores
  const visibleMessages = (interview?.messages ?? []).filter(
    (m) =>
      m.text !== "I am ready. Please start the interview." &&
      m.text !==
        "Please end the interview now and give me the feedback report based on my answers so far.",
  );

  // the current question is the last interviewer message with no answer after it
  let currentIdx = -1;
  visibleMessages.forEach((m, i) => {
    currentIdx = m.role === "student" ? -1 : i;
  });
  if (interview?.status !== "IN_PROGRESS") currentIdx = -1;

  // number the questions by counting interviewer messages in order
  let questionCounter = 0;
  const numbered = visibleMessages.map((m) => {
    if (m.role !== "student") questionCounter += 1;
    return { ...m, questionNo: m.role === "student" ? 0 : questionCounter };
  });

  // the feedback card prefers the interview on screen once it has a report
  const feedbackIv =
    interview?.status === "COMPLETED" && interview.report ? interview : lastReport;
  const fr = feedbackIv?.report ?? null;
  const betterAnswer = fr?.perQuestion[0]?.betterAnswer ?? "";
  const betterShort =
    betterAnswer.length > 160 ? `${betterAnswer.slice(0, 160)}…` : betterAnswer;

  return (
    <div className="mock-root" style={{ color: C.ink }}>
      <style>{clayStyles}</style>

      {/* page header from the design */}
      <div className="mock-head" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, color: C.ink }}>
          AI Mock Interview
        </h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6 }}>
          A patient coach, not a judge. One question at a time — then a full feedback report.
        </p>
      </div>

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

      <p className="mock-m-only mock-see-more">See more</p>

      {/* setup strip: always visible, locks while an interview runs */}
      <section className="clay-pop mock-setup" style={{ ...clay(C.white, 32), padding: "24px 32px" }}>
        <div className="flex flex-wrap items-center" style={{ gap: "12px 16px" }}>
          <div style={{ minWidth: 200 }}>
            <ClayHeading size={17}>Set up your mock</ClayHeading>
            {interview ? (
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 4 }}>
                Target: {targetText}
              </p>
            ) : (
              <div className="flex items-center" style={{ gap: 8, marginTop: 6 }}>
                <span style={{ fontSize: 13.5, color: C.muted }}>Target:</span>
                <select
                  className="mock-select"
                  aria-label="Target drive"
                  value={driveId}
                  onChange={(e) => setDriveId(e.target.value)}
                  style={{
                    ...claySmall(C.lavenderPale),
                    height: 38,
                    maxWidth: 260,
                    padding: "0 12px",
                    border: "none",
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: C.ink,
                    cursor: "pointer",
                  }}
                >
                  <option value="">General interview</option>
                  {drives.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.company.name} — {d.role_title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* round type pills */}
          <div className="flex" style={{ gap: 8 }}>
            {["TECHNICAL", "HR", "MIXED"].map((t) => {
              const active = shownType === t;
              return (
                <button
                  key={t}
                  type="button"
                  className="clay-btn"
                  disabled={setupLocked}
                  onClick={() => setRoundType(t)}
                  style={{
                    ...(active ? clay(C.violet, 999, true) : clay(C.white, 999)),
                    width: TYPE_WIDTHS[t],
                    height: 44,
                    border: "none",
                    fontSize: 14.5,
                    fontWeight: 700,
                    color: active ? "#FFFFFF" : C.ink,
                    cursor: setupLocked ? "not-allowed" : "pointer",
                    opacity: setupLocked && !active ? 0.55 : 1,
                  }}
                >
                  {typeLabel(t)}
                </button>
              );
            })}
          </div>

          {/* question count chips */}
          <div>
            <span style={{ fontSize: 12.5, color: C.muted, display: "block", marginBottom: 4 }}>
              Questions
            </span>
            <div className="flex" style={{ gap: 8 }}>
              {[5, 8].map((n) => {
                const active = shownCount === n;
                return (
                  <button
                    key={n}
                    type="button"
                    className="clay-btn"
                    disabled={setupLocked}
                    onClick={() => setTotalQuestions(n)}
                    style={{
                      ...(active ? clay(C.violet, 999, true) : clay(C.white, 999)),
                      width: 52,
                      height: 36,
                      border: "none",
                      fontSize: 14,
                      fontWeight: 700,
                      color: active ? "#FFFFFF" : C.ink,
                      cursor: setupLocked ? "not-allowed" : "pointer",
                      opacity: setupLocked && !active ? 0.55 : 1,
                    }}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          {/* nearest real round, when one is coming up */}
          {realRound && (
            <div
              style={{
                ...claySmall(C.butter),
                flex: "1 1 300px",
                maxWidth: 348,
                height: 44,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 16px",
                fontSize: 13,
                fontWeight: 700,
                color: "#6B4E00",
                textAlign: "center",
              }}
            >
              Real round: {realRound}
            </div>
          )}

          {!interview && (
            <div className="ml-auto">
              <PuffyButton isLoading={busy} onClick={start}>
                {busy ? "Interviewer is joining..." : "Start interview"}
              </PuffyButton>
            </div>
          )}
        </div>

        {drivesError && !interview && (
          <p role="status" style={{ fontSize: 13.5, color: C.muted, marginTop: 14, lineHeight: 1.55 }}>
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

      {/* chat + feedback side by side */}
      <div className="mock-main" style={{ marginTop: 24 }}>
        <section className="clay-pop mock-chat" style={{ ...clay(C.white, 36), padding: "28px 32px" }}>
          <div className="flex h-full flex-col">
            {interview ? (
              <>
                {/* chat header */}
                <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
                  <span
                    aria-hidden
                    style={{
                      ...claySmall(C.lavender),
                      width: 44,
                      height: 44,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Mic size={20} color="#5F3FE0" />
                  </span>
                  <div>
                    <ClayHeading size={20}>{typeLabel(interview.roundType)} round</ClayHeading>
                    <p style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
                      {interviewDrive
                        ? `${interviewDrive.company.name} · ${interviewDrive.role_title} practice`
                        : "General practice"}
                    </p>
                  </div>

                  {interview.status === "IN_PROGRESS" ? (
                    <span
                      style={{
                        ...claySmall(C.lavender),
                        width: 150,
                        height: 36,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 13,
                        fontWeight: 700,
                        color: C.violetDeep,
                      }}
                    >
                      Question {currentQuestion} of {interview.totalQuestions}
                    </span>
                  ) : (
                    <span
                      style={{
                        ...claySmall(C.mint),
                        height: 36,
                        padding: "0 16px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#14532D",
                      }}
                    >
                      ✓ Completed
                    </span>
                  )}

                  <div className="ml-auto">
                    {interview.status === "IN_PROGRESS" ? (
                      <PuffyButton
                        small
                        tone="soft"
                        isDisabled={busy}
                        onClick={end}
                        style={{ width: 136, height: 44, minHeight: 44 }}
                      >
                        End interview
                      </PuffyButton>
                    ) : (
                      <PuffyButton onClick={() => setShowReport(true)}>
                        View feedback report
                      </PuffyButton>
                    )}
                  </div>
                </div>

                {/* progress track */}
                <div
                  aria-hidden
                  style={{
                    height: 12,
                    borderRadius: 999,
                    background: C.lavenderPale,
                    marginTop: 18,
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${interview.status === "COMPLETED" ? 100 : interview.totalQuestions ? (currentQuestion / interview.totalQuestions) * 100 : 0}%`,
                      borderRadius: 999,
                      background: C.violet,
                      transition: "width .4s ease",
                    }}
                  />
                </div>

                {/* messages */}
                <div
                  ref={chatRef}
                  className="mock-messages flex-1 overflow-y-auto"
                  style={{ marginTop: 20, paddingRight: 4, display: "flex", flexDirection: "column", gap: 14 }}
                >
                  {numbered.map((m, i) => {
                    if (m.role === "student") {
                      return (
                        <div
                          key={i}
                          style={{
                            ...clay(C.violet, 28, true),
                            borderBottomRightRadius: 10,
                            padding: "16px 24px",
                            color: "#FFFFFF",
                            width: "fit-content",
                            maxWidth: 512,
                            alignSelf: "flex-end",
                          }}
                        >
                          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", display: "block", color: "#EAE4FF" }}>
                            YOU
                          </span>
                          <span className="whitespace-pre-wrap" style={{ fontSize: 15, lineHeight: 1.55, display: "block", marginTop: 4 }}>
                            {m.text}
                          </span>
                        </div>
                      );
                    }

                    // the question waiting for an answer gets the mint card
                    if (i === currentIdx) {
                      return (
                        <div
                          key={i}
                          style={{ ...clay(C.mintTint, 30), padding: "22px 24px", width: "100%" }}
                        >
                          <div className="flex" style={{ gap: 14 }}>
                            <span
                              aria-hidden
                              style={{
                                ...claySmall(C.mint),
                                width: 40,
                                height: 40,
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontFamily: fredoka,
                                fontWeight: 600,
                                fontSize: 16,
                                color: "#14532D",
                                flexShrink: 0,
                              }}
                            >
                              ?
                            </span>
                            <div>
                              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", display: "block", color: "#14532D" }}>
                                INTERVIEWER · QUESTION {m.questionNo} — ANSWER THIS ONE
                              </span>
                              <span
                                className="whitespace-pre-wrap"
                                style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17.5, lineHeight: 1.4, display: "block", marginTop: 4, color: C.ink }}
                              >
                                {m.text}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={i}
                        style={{
                          ...clay(C.lavenderPale, 28),
                          borderBottomLeftRadius: 10,
                          padding: "16px 24px",
                          color: C.ink,
                          width: "fit-content",
                          maxWidth: 540,
                          alignSelf: "flex-start",
                        }}
                      >
                        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", display: "block", color: C.violetDeep }}>
                          INTERVIEWER · QUESTION {m.questionNo}
                        </span>
                        <span className="whitespace-pre-wrap" style={{ fontSize: 15, lineHeight: 1.55, display: "block", marginTop: 4 }}>
                          {m.text}
                        </span>
                      </div>
                    );
                  })}

                  {busy && interview.status === "IN_PROGRESS" && (
                    <div
                      style={{
                        ...clay(C.lavenderPale, 28),
                        borderBottomLeftRadius: 10,
                        padding: "16px 24px",
                        fontSize: 15,
                        color: C.muted,
                        width: "fit-content",
                        alignSelf: "flex-start",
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
                  <>
                    <p style={{ fontSize: 13, color: C.muted, marginTop: 14 }}>
                      One question at a time. Full sentences help — short answers get a follow-up.
                    </p>

                    {/* answer box with the shortcut hint inside */}
                    <div style={{ position: "relative", marginTop: 12 }}>
                      {/* native textarea kept: astryx TextArea has no ctrl+enter key handler */}
                      <textarea
                        className="clay-answer"
                        placeholder="Type your answer in English…"
                        value={answer}
                        onChange={(e) => {
                          setAnswer(e.target.value);
                          saveDraft(ANSWER_DRAFT_KEY, e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                        }}
                        style={{
                          width: "100%",
                          height: 104,
                          boxSizing: "border-box",
                          borderRadius: 26,
                          border: "2px solid #E2D9FF",
                          background: C.white,
                          padding: "14px 14px 30px",
                          fontSize: 15,
                          lineHeight: 1.55,
                          color: C.ink,
                          resize: "vertical",
                          boxShadow: "inset 4px 4px 8px rgba(43,33,69,0.05)",
                        }}
                      />
                      <span
                        aria-hidden
                        style={{ position: "absolute", left: 14, bottom: 10, fontSize: 12, color: C.muted, pointerEvents: "none" }}
                      >
                        Ctrl + Enter to send
                      </span>
                    </div>

                    <div className="mock-send-row flex" style={{ justifyContent: "flex-end", marginTop: 12 }}>
                      <PuffyButton
                        isLoading={busy}
                        isDisabled={!answer.trim()}
                        onClick={send}
                        style={{ width: 188, height: 48, minHeight: 48 }}
                      >
                        Send answer →
                      </PuffyButton>
                    </div>
                  </>
                )}
              </>
            ) : (
              /* no interview yet: a quiet room waiting for the start button */
              <div className="flex flex-1 flex-col items-center justify-center" style={{ textAlign: "center", padding: "24px 16px" }}>
                <span
                  aria-hidden
                  style={{
                    ...claySmall(C.lavender),
                    width: 64,
                    height: 64,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Mic size={28} color="#5F3FE0" />
                </span>
                <div style={{ marginTop: 16 }}>
                  <ClayHeading size={20}>Ready when you are</ClayHeading>
                </div>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginTop: 8, maxWidth: 420 }}>
                  Set up your mock above and press Start interview. The interviewer asks one
                  question at a time, in English — and you get a full feedback report at the end.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* feedback card: the last completed mock at a glance */}
        <section className="clay-pop mock-feedback" style={{ ...clay(C.white, 36), padding: "28px 32px" }}>
          <ClayHeading size={20}>Feedback report</ClayHeading>

          {fr && feedbackIv ? (
            <>
              <span
                style={{
                  ...claySmall((BAND_CHIP[fr.overallBand] ?? { bg: C.butter }).bg),
                  minWidth: 196,
                  height: 34,
                  padding: "0 16px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                  color: (BAND_CHIP[fr.overallBand] ?? { color: "#6B4E00" }).color,
                  marginTop: 14,
                }}
              >
                Last mock · {BAND_LABEL[fr.overallBand] ?? fr.overallBand}
              </span>

              <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55, marginTop: 14 }}>{fr.summary}</p>

              {fr.strengths.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <ClayHeading size={16}>Strengths</ClayHeading>
                  <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
                    {fr.strengths.slice(0, 3).map((s, i) => (
                      <div key={i} className="flex items-start" style={{ gap: 10 }}>
                        <span
                          aria-hidden
                          style={{
                            ...claySmall(C.mint),
                            width: 28,
                            height: 28,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 14,
                            fontWeight: 700,
                            color: "#14532D",
                            flexShrink: 0,
                          }}
                        >
                          ✓
                        </span>
                        <span style={{ fontSize: 14, lineHeight: 1.5, paddingTop: 4 }}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {fr.weakAreas.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <ClayHeading size={16}>Weak areas</ClayHeading>
                  <div className="flex flex-wrap" style={{ gap: 8, marginTop: 10 }}>
                    {fr.weakAreas.map((w) => (
                      <span
                        key={w}
                        style={{
                          ...claySmall(C.peach),
                          height: 34,
                          padding: "0 14px",
                          display: "inline-flex",
                          alignItems: "center",
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: "#7A2E14",
                        }}
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {betterShort && (
                <div style={{ ...clay(C.mintTint, 24), padding: 16, marginTop: 20 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: "#14532D", display: "block" }}>
                    Better answer
                  </span>
                  <p style={{ fontSize: 13, color: "#14532D", lineHeight: 1.55, marginTop: 6 }}>
                    “{betterShort}”
                  </p>
                </div>
              )}

              {fr.nextSteps.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <ClayHeading size={16}>Next steps</ClayHeading>
                  <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
                    {fr.nextSteps.slice(0, 3).map((n, i) => (
                      <div key={i} className="flex items-start" style={{ gap: 10 }}>
                        <span
                          aria-hidden
                          style={{
                            ...claySmall(C.butter),
                            width: 28,
                            height: 28,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontFamily: fredoka,
                            fontWeight: 600,
                            fontSize: 13,
                            color: "#6B4E00",
                            flexShrink: 0,
                          }}
                        >
                          {i + 1}
                        </span>
                        <span style={{ fontSize: 14, lineHeight: 1.5, paddingTop: 4 }}>{n}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ marginTop: "auto", paddingTop: 24 }}>
                <PuffyButton
                  tone="soft"
                  onClick={() => {
                    setInterview(feedbackIv);
                    setShowReport(true);
                  }}
                  style={{ width: "100%", height: 48, minHeight: 48 }}
                >
                  View full report
                </PuffyButton>
              </div>
            </>
          ) : (
            <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginTop: 14 }}>
              Finish your first mock and your feedback summary will live here.
            </p>
          )}
        </section>
      </div>

      {/* full-screen feedback report, opened from the chat or the feedback card */}
      {interview && r && showReport && (
        <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: C.body }}>
          <style>{clayStyles}</style>
          <div className="mock-report-inner mx-auto max-w-5xl space-y-5 px-4 py-8" style={{ color: C.ink }}>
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
                      setShowReport(false);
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

      {/* past interviews strip */}
      {pastInterviews.length > 0 && (
        <section className="mock-past" style={{ ...clay(C.white, 32), padding: "24px 32px", marginTop: 24 }}>
          <div className="flex flex-wrap items-center" style={{ gap: 12 }}>
            <ClayHeading size={17}>Past interviews</ClayHeading>
            {counts && (
              <span className="ml-auto" style={{ fontSize: 13.5, fontWeight: 700, color: C.violetDeep }}>
                {counts.applied} applied · {counts.inRounds} in rounds · {counts.offers} offers
              </span>
            )}
          </div>
          <div className="flex flex-wrap" style={{ gap: 10, marginTop: 14 }}>
            {pastInterviews.map((h) => (
              <button
                key={h.id}
                type="button"
                className="clay-btn"
                onClick={() => openHistory(h.id)}
                style={{
                  ...claySmall(C.lavenderPale),
                  height: 38,
                  padding: "0 18px",
                  border: "none",
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: C.ink,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {`${typeLabel(h.roundType)} · ${h.totalQuestions}Q · ${h.status === "COMPLETED" && h.band ? BAND_LABEL[h.band] : "In progress"} · ${new Date(h.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
