// ai study plan: form generates the plan, chat refines it, tasks tick off
"use client";

import { useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { api, get, apiError } from "@/lib/api";
import { Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { DriveSummary } from "@/lib/types";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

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

  return (
    <div>
      <PageHeader
        title="AI Study Plan"
        subtitle="Your days, planned around your gaps and deadlines. Tell the chat what to change — like 'make Day 4 lighter'."
      />

      <div className="mb-6">
        <Card padding={4}>
          <Heading level={3}>
            {view ? "Naya plan banao (purana archive ho jayega)" : "Apna plan banao"}
          </Heading>

          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Selector
              label="Target"
              placeholder="General placement prep"
              value={driveId || undefined}
              onChange={(v) => setDriveId(v ?? "")}
              options={drives.map((d) => ({
                value: d.id,
                label: `${d.company.name} — ${d.role_title}`,
              }))}
            />

            <NumberInput
              label="Hours / day"
              value={hours}
              min={1}
              max={10}
              width={96}
              onChange={(v) => setHours(v)}
            />

            <NumberInput
              label="Days"
              value={days}
              min={3}
              max={60}
              width={96}
              onChange={(v) => setDays(v)}
            />

            <DateInput
              label="Start date"
              value={
                startDate as `${number}${number}${number}${number}-${number}${number}-${number}${number}`
              }
              onChange={(v) => {
                if (v) setStartDate(v);
              }}
            />

            <Button
              label={generating ? "Plan ban raha hai..." : "Generate plan"}
              variant="primary"
              isLoading={generating}
              onClick={generate}
            />
          </div>

          <Text type="supporting" color="secondary" display="block">
            Plan tumhari skill gaps, drive deadline aur Prepare library ke asli
            resources dekh kar banta hai. Thoda time lag sakta hai.
          </Text>
        </Card>
      </div>

      {view && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="mb-4">
              <Card padding={4}>
                <Text weight="semibold" display="block">
                  {view.plan.title}
                </Text>
                <Text type="supporting" color="secondary" display="block">
                  {doneTasks} of {totalTasks} tasks done
                </Text>
                <div className="mt-2">
                  <ProgressBar
                    label="Tasks done"
                    isLabelHidden
                    value={doneTasks}
                    max={totalTasks || 1}
                    variant="success"
                  />
                </div>
              </Card>
            </div>

            <div className="space-y-3">
              {view.days.map((d) => (
                <Card key={d.id} padding={4}>
                  <Text weight="semibold" display="block">
                    Day {d.dayNumber} · {d.date}
                  </Text>
                  <Text type="supporting" color="secondary" display="block">
                    {d.focus}
                  </Text>

                  <div className="mt-3 space-y-2">
                    {d.tasks.map((t) => (
                      <div key={t.id} className="flex items-start gap-2">
                        <CheckboxInput
                          label={t.title}
                          isLabelHidden
                          value={t.done}
                          onChange={() => toggleTask(t)}
                        />
                        <Text
                          color={t.done ? "secondary" : "primary"}
                          hasStrikethrough={t.done}
                        >
                          {t.title} · {t.minutes} min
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
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <div className="lg:sticky lg:top-4">
            <Card padding={0} height="70vh">
              <div className="flex h-full flex-col">
                <div className="border-b border-neutral-200 px-4 py-3">
                  <Text weight="semibold">Plan refine karo</Text>
                </div>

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
                  <div className="min-w-0 flex-1">
                    <TextInput
                      label="Refine message"
                      isLabelHidden
                      value={input}
                      onChange={(v) => setInput(v)}
                      onEnter={send}
                      placeholder="Jaise: Day 4 light kar do"
                    />
                  </div>
                  <Button
                    label="Send"
                    variant="primary"
                    isLoading={sending}
                    onClick={send}
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {!view && (
        <Text type="supporting" color="secondary" display="block">
          Abhi koi plan nahi hai. Upar form bharo aur Generate dabao — ya{" "}
          <Link href="/student/prepare" as={NextLink} weight="semibold">
            Prepare library
          </Link>{" "}
          se khud resources chun kar shuru karo.
        </Text>
      )}
    </div>
  );
}
