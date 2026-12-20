// ai mock interview: english-only interviewer, feedback report at the end
"use client";

import { useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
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

const BAND_VARIANT: Record<string, "success" | "warning" | "error"> = {
  STRONG: "success",
  OKAY: "warning",
  NEEDS_WORK: "error",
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
        <div className="mb-6">
          <Card padding={4}>
            <Heading level={3}>Set up your mock interview</Heading>

            <div className="mt-3 flex flex-wrap items-end gap-4">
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
                <div className="mt-1 flex gap-2">
                  {["TECHNICAL", "HR", "MIXED"].map((t) => (
                    <Button
                      key={t}
                      label={t === "HR" ? "HR" : t.charAt(0) + t.slice(1).toLowerCase()}
                      size="sm"
                      variant={roundType === t ? "primary" : "secondary"}
                      onClick={() => setRoundType(t)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <Text type="supporting" display="block">
                  Questions
                </Text>
                <div className="mt-1 flex gap-2">
                  {[5, 8].map((n) => (
                    <Button
                      key={n}
                      label={String(n)}
                      size="sm"
                      variant={totalQuestions === n ? "primary" : "secondary"}
                      onClick={() => setTotalQuestions(n)}
                    />
                  ))}
                </div>
              </div>

              <Button
                label={busy ? "Interviewer is joining..." : "Start interview"}
                variant="primary"
                isLoading={busy}
                onClick={start}
              />
            </div>

            <Text type="supporting" color="secondary" display="block">
              Tip: answer in full sentences, like a real interview. Short answers
              get a follow-up question.
            </Text>
          </Card>
        </div>
      )}

      {interview && (
        <div className="space-y-4">
          <Card padding={4} height="calc(100vh - 230px)" minHeight={480}>
            <div className="flex h-full flex-col">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Heading level={3}>
                  {interview.roundType === "HR" ? "HR" : interview.roundType.charAt(0) + interview.roundType.slice(1).toLowerCase()} round
                </Heading>

                {interview.status === "IN_PROGRESS" ? (
                  <>
                    <Badge
                      variant="info"
                      label={`Question ${currentQuestion} of ${interview.totalQuestions}`}
                    />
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
                      <Button
                        label="End interview"
                        variant="ghost"
                        isDisabled={busy}
                        onClick={end}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <Badge variant="success" label="Completed" />
                    <div className="ml-auto">
                      <Button
                        label="View feedback report"
                        variant="primary"
                        onClick={() => setShowReport(true)}
                      />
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
                  .map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${m.role === "student" ? "ml-auto bg-neutral-900 text-white" : "bg-neutral-100"}`}
                  >
                    <Text
                      type="supporting"
                      weight="semibold"
                      color="inherit"
                      display="block"
                    >
                      {m.role === "student" ? "You" : "Interviewer"}
                    </Text>
                    <div className="whitespace-pre-wrap">
                      <Text color="inherit">{m.text}</Text>
                    </div>
                  </div>
                ))}

                {busy && interview.status === "IN_PROGRESS" && (
                  <Text type="supporting" color="secondary" display="block">
                    Interviewer is thinking...
                  </Text>
                )}
              </div>

              {interview.status === "IN_PROGRESS" && (
                <div className="mt-3 flex gap-2">
                  {/* native textarea kept: astryx TextArea has no ctrl+enter key handler */}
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
                  <div className="self-end">
                    <Button
                      label="Send answer"
                      variant="primary"
                      isLoading={busy}
                      isDisabled={!answer.trim()}
                      onClick={send}
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>

          {r && showReport && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-white">
              <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
                <div className="flex items-center gap-3">
                  <Heading level={2}>Feedback report</Heading>
                  <div className="ml-auto">
                    <Button
                      label="Back to chat"
                      variant="ghost"
                      onClick={() => setShowReport(false)}
                    />
                  </div>
                </div>
              <Card padding={4}>
                <div className="flex flex-wrap items-center gap-4">
                  <Badge
                    variant={BAND_VARIANT[r.overallBand] ?? "neutral"}
                    label={BAND_LABEL[r.overallBand]}
                  />
                  <div className="max-w-2xl">
                    <Text display="block">{r.summary}</Text>
                  </div>
                </div>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card padding={4}>
                  <Heading level={3}>Strengths</Heading>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {r.strengths.map((s, i) => (
                      <li key={i}>
                        <Text>{s}</Text>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card padding={4}>
                  <Heading level={3}>Weak areas</Heading>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.weakAreas.map((w) => (
                      <Badge key={w} variant="error" label={w} />
                    ))}
                  </div>

                  {interview.suggestedResources.length > 0 && (
                    <>
                      <div className="mt-4">
                        <Heading level={3}>Study these next</Heading>
                      </div>
                      <div className="mt-2 space-y-2">
                        {interview.suggestedResources.map((res) => (
                          <a
                            key={res.id}
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block"
                          >
                            <Card padding={3}>
                              <Text weight="semibold">{res.title}</Text>
                              <Text type="supporting" color="secondary">
                                {" "}· for {res.forArea}
                              </Text>
                            </Card>
                          </a>
                        ))}
                      </div>
                    </>
                  )}
                </Card>
              </div>

              <Card padding={4}>
                <Heading level={3}>Question by question</Heading>
                <div className="mt-3 space-y-4">
                  {r.perQuestion.map((q, i) => (
                    <Card key={i} padding={3} variant="muted">
                      <Text weight="semibold" display="block">
                        Q{i + 1}. {q.question}
                      </Text>
                      <Text display="block">
                        <Text weight="semibold">You said:</Text> {q.yourAnswerSummary}
                      </Text>
                      <Text display="block">
                        <Text weight="semibold">Feedback:</Text> {q.feedback}
                      </Text>
                      <div className="mt-2">
                        <Card padding={3} variant="green">
                          <Text display="block">
                            <Text weight="semibold">Better answer:</Text> {q.betterAnswer}
                          </Text>
                        </Card>
                      </div>
                    </Card>
                  ))}
                </div>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card padding={4}>
                  <Heading level={3}>Communication notes</Heading>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {r.communicationNotes.map((n, i) => (
                      <li key={i}>
                        <Text>{n}</Text>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card padding={4}>
                  <Heading level={3}>Next steps</Heading>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    {r.nextSteps.map((n, i) => (
                      <li key={i}>
                        <Text>{n}</Text>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-4 flex gap-2">
                    <Button
                      label="New mock interview"
                      variant="primary"
                      onClick={() => {
                        setInterview(null);
                        loadHistory();
                      }}
                    />
                    <Button
                      label="Make a study plan"
                      variant="ghost"
                      href="/student/study-plan"
                      as={NextLink}
                    />
                  </div>
                </Card>
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-4">
          <Card padding={4}>
            <Heading level={3}>Past interviews</Heading>
            <div className="mt-2 flex flex-wrap gap-2">
              {history.map((h) => (
                <Button
                  key={h.id}
                  label={`${h.roundType} · ${h.totalQuestions}Q · ${h.status === "COMPLETED" && h.band ? BAND_LABEL[h.band] : "In progress"} · ${new Date(h.createdAt).toLocaleDateString("en-IN")}`}
                  size="sm"
                  variant="secondary"
                  onClick={() => openHistory(h.id)}
                />
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
