// ai mock interview: english-only interviewer, feedback report at the end
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";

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

const BAND_COLOR: Record<string, string> = {
  STRONG: "bg-green-100 text-green-700",
  OKAY: "bg-amber-100 text-amber-700",
  NEEDS_WORK: "bg-red-100 text-red-700",
};

export default function MockInterviewPage() {
  const toast = useToast();
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [interview, setInterview] = useState<Interview | null>(null);
  const [driveId, setDriveId] = useState("");
  const [roundType, setRoundType] = useState("MIXED");
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  function loadHistory() {
    get<HistoryItem[]>("/student/mock-interview")
      .then(setHistory)
      .catch(() => setHistory([]));
  }

  useEffect(() => {
    loadHistory();
    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrives([]));

    const saved = localStorage.getItem("mockInterviewId");

    if (saved) {
      get<Interview>(`/student/mock-interview/${saved}`)
        .then((iv) => {
          if (iv.status === "IN_PROGRESS") setInterview(iv);
        })
        .catch(() => localStorage.removeItem("mockInterviewId"));
    }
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
        if (!saved) setAnswer(text);
      } catch {
        setAnswer(text);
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

  if (!history) return <Loading />;

  const r = interview?.report;
  // answered 0 means question 1 is on screen
  const currentQuestion = interview
    ? Math.min(interview.answeredCount + 1, interview.totalQuestions)
    : 0;

  return (
    <div>
      <PageHeader
        title="AI Mock Interview"
        subtitle="A real interviewer asks one question at a time in English. You get a full feedback report at the end."
      />

      {!interview && (
        <div className="card mb-6">
          <p className="mb-3 font-bold">Set up your mock interview</p>

          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1 text-sm">
              Target drive
              <select
                className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                value={driveId}
                onChange={(e) => setDriveId(e.target.value)}
              >
                <option value="">General interview</option>
                {drives.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.company.name} — {d.role_title}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <p className="mb-1 text-sm">Round type</p>
              <div className="flex gap-2">
                {["TECHNICAL", "HR", "MIXED"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setRoundType(t)}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold ${roundType === t ? "bg-neutral-900 text-white" : "border border-neutral-300 bg-white"}`}
                  >
                    {t === "HR" ? "HR" : t.charAt(0) + t.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm">Questions</p>
              <div className="flex gap-2">
                {[5, 8].map((n) => (
                  <button
                    key={n}
                    onClick={() => setTotalQuestions(n)}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold ${totalQuestions === n ? "bg-neutral-900 text-white" : "border border-neutral-300 bg-white"}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={start} disabled={busy} className="btn btn-primary">
              {busy ? "Interviewer is joining..." : "Start interview"}
            </button>
          </div>

          <p className="mt-3 text-xs text-muted">
            Tip: answer in full sentences, like a real interview. Short answers
            get a follow-up question.
          </p>
        </div>
      )}

      {interview && (
        <div className="space-y-4">
          <div className="card flex h-[calc(100vh-230px)] min-h-[480px] flex-col">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <p className="font-bold">
                {interview.roundType === "HR" ? "HR" : interview.roundType.charAt(0) + interview.roundType.slice(1).toLowerCase()} round
              </p>

              {interview.status === "IN_PROGRESS" ? (
                <>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    Question {currentQuestion} of {interview.totalQuestions}
                  </span>
                  <div className="h-2 w-40 rounded-full bg-neutral-100">
                    <div
                      className="h-2 rounded-full bg-blue-700"
                      style={{
                        width: `${(currentQuestion / interview.totalQuestions) * 100}%`,
                        transition: "width 0.6s ease",
                      }}
                    />
                  </div>
                  <button onClick={end} disabled={busy} className="btn btn-ghost ml-auto">
                    End interview
                  </button>
                </>
              ) : (
                <>
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Completed
                  </span>
                  <button
                    onClick={() => setShowReport(true)}
                    className="btn btn-primary ml-auto"
                  >
                    View feedback report
                  </button>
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
                .map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "student" ? "ml-auto bg-neutral-900 text-white" : "bg-neutral-100"}`}
                >
                  <p className={`mb-0.5 text-xs font-semibold ${m.role === "student" ? "text-neutral-300" : "text-muted"}`}>
                    {m.role === "student" ? "You" : "Interviewer"}
                  </p>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              ))}

              {busy && interview.status === "IN_PROGRESS" && (
                <p className="text-sm text-muted">Interviewer is thinking...</p>
              )}
            </div>

            {interview.status === "IN_PROGRESS" && (
              <div className="mt-3 flex gap-2">
                <textarea
                  className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  rows={3}
                  placeholder="Type your answer in English..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                  }}
                />
                <button onClick={send} disabled={busy || !answer.trim()} className="btn btn-primary self-end">
                  Send answer
                </button>
              </div>
            )}
          </div>

          {r && showReport && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-white">
              <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
                <div className="flex items-center gap-3">
                  <p className="text-xl font-bold">Feedback report</p>
                  <button
                    onClick={() => setShowReport(false)}
                    className="btn btn-ghost ml-auto"
                  >
                    Back to chat
                  </button>
                </div>
              <div className="card flex flex-wrap items-center gap-4">
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${BAND_COLOR[r.overallBand]}`}>
                  {BAND_LABEL[r.overallBand]}
                </span>
                <p className="max-w-2xl text-sm">{r.summary}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="card">
                  <p className="mb-2 font-bold text-green-700">Strengths</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {r.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="card">
                  <p className="mb-2 font-bold text-red-700">Weak areas</p>
                  <div className="flex flex-wrap gap-1.5">
                    {r.weakAreas.map((w) => (
                      <span key={w} className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                        {w}
                      </span>
                    ))}
                  </div>

                  {interview.suggestedResources.length > 0 && (
                    <>
                      <p className="mb-2 mt-4 font-bold">Study these next</p>
                      <div className="space-y-2">
                        {interview.suggestedResources.map((res) => (
                          <a
                            key={res.id}
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block rounded-xl border border-neutral-200 px-3 py-2 text-sm hover:border-neutral-400"
                          >
                            <span className="font-semibold">{res.title}</span>
                            <span className="text-muted"> · for {res.forArea}</span>
                          </a>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <p className="mb-3 font-bold">Question by question</p>
                <div className="space-y-4">
                  {r.perQuestion.map((q, i) => (
                    <div key={i} className="rounded-xl border border-neutral-200 p-3">
                      <p className="text-sm font-bold">Q{i + 1}. {q.question}</p>
                      <p className="mt-1.5 text-sm"><span className="font-semibold">You said:</span> {q.yourAnswerSummary}</p>
                      <p className="mt-1 text-sm"><span className="font-semibold">Feedback:</span> {q.feedback}</p>
                      <div className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">
                        <span className="font-semibold">Better answer:</span> {q.betterAnswer}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="card">
                  <p className="mb-2 font-bold">Communication notes</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {r.communicationNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>

                <div className="card">
                  <p className="mb-2 font-bold">Next steps</p>
                  <ol className="list-decimal space-y-1 pl-5 text-sm">
                    {r.nextSteps.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ol>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => {
                        setInterview(null);
                        loadHistory();
                      }}
                      className="btn btn-primary"
                    >
                      New mock interview
                    </button>
                    <Link href="/student/study-plan" className="btn btn-ghost">
                      Make a study plan
                    </Link>
                  </div>
                </div>
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {history.length > 0 && (
        <div className="card mt-4">
          <p className="mb-2 font-bold">Past interviews</p>
          <div className="flex flex-wrap gap-2">
            {history.map((h) => (
              <button
                key={h.id}
                onClick={() => openHistory(h.id)}
                className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-sm"
              >
                {h.roundType} · {h.totalQuestions}Q ·{" "}
                {h.status === "COMPLETED" && h.band ? BAND_LABEL[h.band] : "In progress"} ·{" "}
                {new Date(h.createdAt).toLocaleDateString("en-IN")}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
