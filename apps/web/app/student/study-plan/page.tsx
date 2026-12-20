// ai study plan: form generates the plan, chat refines it, tasks tick off
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";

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

// agent writes **bold** sometimes; show it as bold, not raw stars
function renderChatText(text: string) {

  return text.split("**").map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part,
  );
}

export default function StudyPlanPage() {
  const toast = useToast();
  const [view, setView] = useState<PlanView | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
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

  useEffect(() => {
    get<PlanView | null>("/student/study-plan")
      .then(setView)
      .catch(() => setView(null))
      .finally(() => setLoading(false));

    get<DriveSummary[]>("/student/drives")
      .then((d) => setDrives(d.filter((x) => x.eligible)))
      .catch(() => setDrives([]));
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
    } catch (err) {
      toast(apiError(err), "error");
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

  const totalTasks = view?.days.reduce((n, d) => n + d.tasks.length, 0) ?? 0;
  const doneTasks =
    view?.days.reduce((n, d) => n + d.tasks.filter((t) => t.done).length, 0) ?? 0;

  const inputCls = "rounded-xl border border-neutral-300 px-3 py-2 text-sm";

  return (
    <div>
      <PageHeader
        title="AI Study Plan"
        subtitle="Form se plan banao, phir chat me bolo kya change karna hai — 'Day 4 light kar do' jaisa."
      />

      <div className="card mb-6">
        <p className="mb-3 font-bold">
          {view ? "Naya plan banao (purana archive ho jayega)" : "Apna plan banao"}
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Target
            <select
              className={inputCls}
              value={driveId}
              onChange={(e) => setDriveId(e.target.value)}
            >
              <option value="">General placement prep</option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company.name} — {d.role_title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Hours / day
            <input
              type="number"
              min={1}
              max={10}
              className={`${inputCls} w-24`}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Days
            <input
              type="number"
              min={3}
              max={60}
              className={`${inputCls} w-24`}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Start date
            <input
              type="date"
              className={inputCls}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>

          <button
            onClick={generate}
            disabled={generating}
            className="btn btn-primary"
          >
            {generating ? "Plan ban raha hai..." : "Generate plan"}
          </button>
        </div>

        <p className="mt-2 text-sm text-muted">
          Plan tumhari skill gaps, drive deadline aur Prepare library ke asli
          resources dekh kar banta hai. Thoda time lag sakta hai.
        </p>
      </div>

      {view && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="card mb-4">
              <p className="font-bold">{view.plan.title}</p>
              <p className="mt-1 text-sm text-muted">
                {doneTasks} of {totalTasks} tasks done
              </p>
              <div className="mt-2 h-2.5 rounded-full bg-neutral-100">
                <div
                  className="h-2.5 rounded-full bg-green-600"
                  style={{
                    width: `${totalTasks ? (doneTasks / totalTasks) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-3">
              {view.days.map((d) => (
                <div key={d.id} className="card">
                  <p className="font-bold">
                    Day {d.dayNumber} · {d.date}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{d.focus}</p>

                  <div className="mt-3 space-y-2">
                    {d.tasks.map((t) => (
                      <label key={t.id} className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() => toggleTask(t)}
                          className="mt-0.5 h-4 w-4"
                        />
                        <span className={t.done ? "text-muted line-through" : ""}>
                          {t.title} · {t.minutes} min
                          {t.resource && (
                            <>
                              {" — "}
                              <a
                                href={t.resource.url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-accent"
                              >
                                {t.resource.title} ↗
                              </a>
                            </>
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex h-[70vh] flex-col rounded-2xl border border-neutral-200 bg-white lg:sticky lg:top-4">
            <p className="border-b border-neutral-200 px-4 py-3 font-bold">
              Plan refine karo
            </p>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {view.messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === "student"
                      ? "ml-auto bg-neutral-900 text-white"
                      : "bg-neutral-100 text-neutral-800"
                  }`}
                >
                  {renderChatText(m.text)}
                </div>
              ))}

              {sending && (
                <div className="max-w-[90%] rounded-2xl bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-500">
                  Agent plan adjust kar raha hai...
                </div>
              )}

              <div ref={chatEnd} />
            </div>

            <div className="flex gap-2 border-t border-neutral-200 p-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Jaise: Day 4 light kar do"
                className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
              <button
                onClick={send}
                disabled={sending}
                className="rounded-xl bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {!view && (
        <p className="text-sm text-muted">
          Abhi koi plan nahi hai. Upar form bharo aur Generate dabao — ya{" "}
          <Link href="/student/prepare" className="font-semibold text-accent">
            Prepare library
          </Link>{" "}
          se khud resources chun kar shuru karo.
        </p>
      )}
    </div>
  );
}
