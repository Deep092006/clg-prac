// ai study plan: form generates the plan, chat refines it, tasks tick off
"use client";

import { CSSProperties, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Link } from "@astryxdesign/core/Link";
import { ClaySelect } from "@/components/clay-select";
import { ClayInput } from "@/components/clay-input";
import { Text } from "@astryxdesign/core/Text";

interface Task {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
  resource: { id: string; title: string; url: string } | null;
}

interface Day {
  id: string;
  dayNumber: number;
  date: string;
  focus: string;
  tasks: Task[];
}

interface PlanView {
  plan: {
    id: string;
    title: string;
    driveId: string | null;
    hoursPerDay: number;
    startDate: string;
    status: string;
  };
  days: Day[];
  messages: { role: "student" | "agent"; text: string }[];
}

// clay palette, same as home and drives
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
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

// agent writes **bold** sometimes; show it as bold, not raw stars
function renderChatText(text: string) {

  return text.split("**").map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part,
  );
}

const INPUT_DRAFT_KEY = "study-plan-input";

export default function StudyPlanPage() {
  const toast = useToast();
  const [view, setView] = useState<PlanView | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [drivesError, setDrivesError] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [driveId, setDriveId] = useState("");
  const [hours, setHours] = useState(2);
  const [days, setDays] = useState(14);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const chatEnd = useRef<HTMLDivElement>(null);

  function load() {
    setLoading(true);
    setLoadError(null);
    setDrivesError(false);

    get<PlanView | null>("/student/study-plan")
      .then(setView)
      .catch((err) => setLoadError(apiError(err)))
      .finally(() => setLoading(false));

    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrivesError(true));
  }

  useEffect(load, []);

  // bring back a refine message that never got sent
  useEffect(() => {
    const saved = loadDraft<string>(INPUT_DRAFT_KEY);
    if (saved) setInput(saved);
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [view?.messages.length, sending]);

  async function generate() {
    setGenerating(true);
    try {
      const res = await api.post("/student/study-plan/generate", {
        driveId: driveId || undefined,
        hoursPerDay: hours,
        totalDays: days,
        startDate,
      });
      setView(res.data.data);
      toast("Study plan ready");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setGenerating(false);
    }
  }

  async function send() {
    if (!view || input.trim() === "" || sending) return;

    const text = input.trim();
    setInput("");
    setSending(true);

    setView({
      ...view,
      messages: [...view.messages, { role: "student", text }],
    });

    try {
      const res = await api.post(`/student/study-plan/${view.plan.id}/message`, {
        text,
      });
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

  async function toggleTask(task: Task) {
    try {
      await api.patch(`/student/study-plan/tasks/${task.id}`, {
        done: !task.done,
      });

      const res = await get<PlanView | null>("/student/study-plan");
      setView(res);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  if (loading) return <Loading />;

  // a failed load must never look like "no plan yet"
  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your study plan"
        message="This is on us, not you — your plan is safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  const totalTasks = view?.days.reduce((n, d) => n + d.tasks.length, 0) ?? 0;
  // first open task is the "next" one, highlighted on mobile like figma
  const nextTaskId =
    view?.days.flatMap((d) => d.tasks).find((t) => !t.done)?.id ?? null;
  const doneTasks =
    view?.days.reduce((n, d) => n + d.tasks.filter((t) => t.done).length, 0) ?? 0;

  return (
    <div className="pp-study" style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.96) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .clay-row { transition: transform .2s ${SPRING}; }
        .clay-row:hover { transform: translateY(-2px); }
        .clay-fill { transition: width .8s ${SPRING}; }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-row, .clay-fill { transition: none !important; }
        }
        /* mobile below lg: today first, generate form after the plan */
        @media (max-width: 1023px) {
          .pp-study { display: flex; flex-direction: column; }
          .pp-study > header { order: 0; margin-bottom: 16px !important; }
          .pp-study .pp-title { font-size: 24px !important; }
          .pp-study .pp-sub { font-size: 13.5px !important; margin-top: 4px !important; }
          .pp-study .pp-plan-grid { order: 1; }
          .pp-study .pp-generate { order: 2; padding: 20px !important; border-radius: 32px !important; margin-bottom: 0 !important; }
          .pp-study .pp-empty { order: 1; padding: 20px !important; border-radius: 32px !important; }
          .pp-study .pp-generate-form { flex-direction: column; align-items: stretch !important; }
          .pp-study .pp-generate-form > * { width: 100% !important; }
          .pp-study .pp-generate-form button { min-height: 52px; width: 100%; }
          .pp-study .pp-plan-summary { padding: 20px !important; border-radius: 32px !important; }
          .pp-study .pp-day { padding: 20px !important; border-radius: 32px !important; }
          .pp-study .pp-task { padding: 13px 14px !important; border-radius: 22px !important; }
          .pp-study .pp-next-task { background: #FFF6DE !important; }
          .pp-study .pp-chat { height: clamp(340px, 55dvh, 560px) !important; border-radius: 32px !important; }
          .pp-study .pp-chat input { font-size: 16px; }
          .pp-study .pp-chat button { min-height: 48px; flex: 0 0 auto; }
          .pp-study input, .pp-study select { font-size: 16px; }
        }
      `}</style>

      {/* page header in clay type */}
      <header className="clay-pop" style={{ marginBottom: 24 }}>
        <h1 className="pp-title" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 28, lineHeight: 1.15 }}>
          AI Study Plan
        </h1>
        <p className="pp-sub" style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
          Your days, planned around your gaps and deadlines. Tell the chat what to change — like &apos;make Day 4 lighter&apos;.
        </p>
      </header>

      {/* generate form on a white clay panel */}
      <section className="clay-pop clay-pop-1 pp-generate" style={{ ...clay(C.white, 32), padding: "26px 28px", marginBottom: 24, position: "relative", zIndex: 40 }}>
        <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 21 }}>
          {view ? "Build a new plan (the old one gets archived)" : "Build your plan"}
        </h2>

        <div className="pp-generate-form grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ marginTop: 16 }}>
          <ClaySelect
            label="Target"
            placeholder="General placement prep"
            value={driveId || undefined}
            onChange={setDriveId}
            options={[{ value: "", label: "General placement prep" }, ...drives.map((d) => ({
              value: d.id,
              label: `${d.company.name} — ${d.role_title}`,
            }))]}
          />

          <ClayInput
            label="Hours / day"
            type="text"
            inputMode="numeric"
            value={String(hours)}
            onChange={(v) => setHours(Math.min(10, Math.max(1, Number(v.replace(/[^0-9]/g, "")) || 1)))}
          />

          <ClayInput
            label="Days"
            type="text"
            inputMode="numeric"
            value={String(days)}
            onChange={(v) => setDays(Math.min(60, Math.max(3, Number(v.replace(/[^0-9]/g, "")) || 3)))}
          />

          <ClayInput
            label="Start date"
            type="date"
            value={startDate}
            onChange={(v) => { if (v) setStartDate(v); }}
          />
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={generating}
          style={{
            ...clay(C.violet, 999, true),
            width: "100%",
            minHeight: 56,
            marginTop: 16,
            border: "none",
            cursor: generating ? "wait" : "pointer",
            opacity: generating ? 0.75 : 1,
            color: "#FFFFFF",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 17,
            padding: "14px 24px",
          }}
        >
          {generating ? "Building your plan..." : "✦ Generate plan"}
        </button>

        <p style={{ fontSize: 13.5, color: C.muted, marginTop: 14, lineHeight: 1.55 }}>
          Your plan is built from your skill gaps, the drive deadline and real
          resources from the Prepare library. It can take a little time.
        </p>

        {drivesError && (
          <p role="status" style={{ fontSize: 13.5, color: C.muted, marginTop: 10, lineHeight: 1.55 }}>
            We couldn&apos;t load your drives, so the Target list is empty for now. A general plan still works —{" "}
            <button
              type="button"
              onClick={load}
              style={{ color: C.violetDeep, fontWeight: 700, background: "none", border: "none", cursor: "pointer", padding: 0, fontSize: 13.5 }}
            >
              try loading drives again
            </button>
            .
          </p>
        )}
      </section>

      {view && (
        <div className="pp-plan-grid grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {/* plan summary: mint clay panel with puffy progress */}
            <section className="clay-pop clay-pop-2 pp-plan-summary" style={{ ...clay(C.mintTint, 32), padding: "24px 28px", marginBottom: 20 }}>
              <div className="flex flex-wrap items-center gap-3">
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
                  {view.plan.title}
                </p>
                <span
                  className="ml-auto"
                  style={{
                    ...claySmall(C.mint),
                    padding: "6px 14px",
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#14532D",
                    whiteSpace: "nowrap",
                  }}
                >
                  {doneTasks} of {totalTasks} tasks done
                </span>
              </div>
              <div style={{ marginTop: 14 }}>
                <PuffyProgress value={doneTasks} max={totalTasks || 1} label="Tasks done" />
              </div>
            </section>

            {/* day tiles: puffy blob number, soft task rows */}
            <div className="space-y-5">
              {view.days.map((d) => {
                const dayDone = d.tasks.filter((t) => t.done).length;
                const allDone = d.tasks.length > 0 && dayDone === d.tasks.length;
                return (
                  <section key={d.id} className="clay-pop pp-day" style={{ ...clay(C.white, 32), padding: "24px 28px" }}>
                    <div className="flex items-start gap-4">
                      <span
                        className="flex shrink-0 items-center justify-center"
                        style={{
                          width: 54,
                          height: 54,
                          borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                          background: allDone
                            ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)"
                            : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 60%, #5F3FE0)",
                          boxShadow:
                            "inset 6px 6px 10px rgba(255,255,255,0.4), inset -6px -6px 10px rgba(0,0,0,0.18), 8px 11px 16px rgba(90,70,180,0.3)",
                          color: "#FFFFFF",
                          fontFamily: fredoka,
                          fontWeight: 600,
                          fontSize: 20,
                        }}
                      >
                        {allDone ? "✓" : d.dayNumber}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>
                          Day {d.dayNumber} · {d.date}
                        </p>
                        <p style={{ fontSize: 14, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>
                          {d.focus}
                        </p>
                      </div>
                      <span
                        style={{
                          ...claySmall(allDone ? C.mint : C.butter),
                          padding: "6px 13px",
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: allDone ? "#14532D" : "#6B4E00",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {dayDone}/{d.tasks.length}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {d.tasks.map((t) => (
                        <div
                          key={t.id}
                          className={`clay-row pp-task flex items-start gap-3${t.id === nextTaskId ? " pp-next-task" : ""}`}
                          style={{
                            ...clay(t.done ? C.mintTint : C.lavenderPale, 20),
                            padding: "13px 16px",
                          }}
                        >
                          <CheckboxInput
                            label={t.title}
                            isLabelHidden
                            value={t.done}
                            onChange={() => toggleTask(t)}
                          />
                          <div className="min-w-0 flex-1">
                            <Text
                              color={t.done ? "secondary" : "primary"}
                              hasStrikethrough={t.done}
                            >
                              {t.title}
                              {t.resource && (
                                <>
                                  {" — "}
                                  <Link
                                    href={t.resource.url}
                                    isExternalLink
                                    weight="semibold"
                                  >
                                    {t.resource.title} ↗
                                  </Link>
                                </>
                              )}
                            </Text>
                          </div>
                          <span
                            style={{
                              ...claySmall(C.butter),
                              padding: "4px 11px",
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#6B4E00",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {t.minutes} min
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>

          {/* refine chat: clay panel, puffy bubbles */}
          <div className="lg:sticky lg:top-4">
            <section
              className="clay-pop clay-pop-2 pp-chat"
              style={{ ...clay(C.white, 32), height: "70vh", overflow: "hidden" }}
            >
              <div className="flex h-full flex-col">
                <div style={{ padding: "18px 20px 12px" }}>
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>
                    Refine your plan
                  </p>
                  <p style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>
                    Tell the agent what to change and the plan will adjust.
                  </p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto" style={{ padding: "6px 18px 14px" }}>
                  {view.messages.map((m, i) => (
                    <div
                      key={i}
                      style={
                        m.role === "student"
                          ? {
                              ...clay(C.violet, 24, true),
                              maxWidth: "90%",
                              marginLeft: "auto",
                              padding: "11px 15px",
                              fontSize: 14,
                              lineHeight: 1.5,
                              color: "#FFFFFF",
                              whiteSpace: "pre-wrap",
                            }
                          : {
                              ...clay(C.lavenderPale, 24),
                              maxWidth: "90%",
                              padding: "11px 15px",
                              fontSize: 14,
                              lineHeight: 1.5,
                              color: C.ink,
                              whiteSpace: "pre-wrap",
                            }
                      }
                    >
                      {renderChatText(m.text)}
                    </div>
                  ))}

                  {sending && (
                    <div
                      style={{
                        ...clay(C.butterTint, 24),
                        maxWidth: "90%",
                        padding: "11px 15px",
                        fontSize: 14,
                        color: C.muted,
                      }}
                    >
                      The agent is adjusting your plan...
                    </div>
                  )}

                  <div ref={chatEnd} />
                </div>

                <div className="flex gap-2" style={{ padding: "12px 14px 16px" }}>
                  <div className="min-w-0 flex-1">
                    <ClayInput
                      label="Refine message"
                      value={input}
                      onChange={(v) => {
                        setInput(v);
                        saveDraft(INPUT_DRAFT_KEY, v);
                      }}
                      placeholder="Like: make Day 4 lighter"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={send}
                    disabled={sending}
                    style={{
                      ...clay(C.violet, 999, true),
                      alignSelf: "flex-end",
                      minHeight: 52,
                      border: "none",
                      cursor: sending ? "wait" : "pointer",
                      opacity: sending ? 0.75 : 1,
                      color: "#FFFFFF",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 15,
                      padding: "12px 22px",
                    }}
                  >
                    {sending ? "..." : "Send"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {!view && (
        <section className="clay-pop pp-empty" style={{ ...clay(C.lavenderPale, 28), padding: "20px 24px", textAlign: "center" }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>No plan yet</p>
          <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginTop: 6 }}>
            Set your hours and days above, tap Generate plan — or start yourself from the{" "}
            <Link href="/student/prepare" as={NextLink} weight="semibold">
              Prepare library
            </Link>
            .
          </p>
        </section>
      )}
    </div>
  );
}
