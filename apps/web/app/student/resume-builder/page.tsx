"use client";

// ai resume builder: chat left, live editable resume right
import { useEffect, useRef, useState } from "react";
import { api, get, apiError } from "@/lib/api";
import { PageHeader, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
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

export default function ResumeBuilderPage() {
  const toast = useToast();
  const [view, setView] = useState<DraftView | null>(null);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [template, setTemplate] = useState<Template>("classic");
  const [generating, setGenerating] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  // reopen the same draft after refresh
  useEffect(() => {
    const saved = localStorage.getItem("resumeDraftId");

    if (!saved) {
      setLoading(false);
      return;
    }

    get<DraftView>(`/student/resume-agent/${saved}`)
      .then(setView)
      .catch(() => localStorage.removeItem("resumeDraftId"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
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
    } catch (err) {
      toast(apiError(err), "error");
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

  if (!view) {
    return (
      <div>
        <PageHeader
          title="AI Resume Builder"
          subtitle="Chat with the agent, watch your resume build live, edit anything directly."
        />
        <Card padding={8}>
          <div className="text-center">
            <Text color="secondary">
              The agent will interview you in simple language — Hinglish bhi
              chalega — and write polished resume bullets for you. Your profile
              details are already filled in.
            </Text>
            <div className="mt-5">
              <Button
                label={sending ? "Starting..." : "Start building my resume"}
                variant="primary"
                isLoading={sending}
                onClick={start}
              />
            </div>
          </div>
        </Card>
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

  return (
    <div>
      <PageHeader
        title="AI Resume Builder"
        subtitle="Left: chat with the agent. Right: your live resume — click any line to edit it yourself."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TEMPLATES.map((t) => (
          <Button
            key={t.id}
            label={t.label}
            size="sm"
            variant={template === t.id ? "primary" : "secondary"}
            onClick={() => setTemplate(t.id)}
          />
        ))}

        <Badge variant="neutral" label={`Status: ${view.draft.status}`} />

        <div className="ml-auto">
          <Button
            label={generating ? "Making PDF..." : "Download PDF"}
            variant="primary"
            isLoading={generating}
            onClick={downloadPdf}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card padding={0} height="70vh">
          <div className="flex h-full flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {view.messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === "student"
                      ? "ml-auto bg-neutral-900 text-white"
                      : "bg-neutral-100 text-neutral-800"
                  }`}
                >
                  {m.text}
                </div>
              ))}

              {sending && (
                <div className="max-w-[85%] rounded-2xl bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-500">
                  Agent soch raha hai...
                </div>
              )}

              <div ref={chatEnd} />
            </div>

            <div className="flex gap-2 border-t border-neutral-200 p-3">
              <div className="min-w-0 flex-1">
                <TextInput
                  label="Your answer"
                  isLabelHidden
                  value={input}
                  onChange={(v) => setInput(v)}
                  onEnter={send}
                  placeholder="Apne words me jawab do — Hinglish bhi chalega"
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

        <Card padding={0} height="70vh">
          <div className="h-full overflow-y-auto p-6">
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

                  {section.done && <Badge variant="success" label="done" />}

                  <div className="ml-auto">
                    <Button
                      label="+ add line"
                      variant="ghost"
                      size="sm"
                      onClick={() => addBullet(section)}
                    />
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
                        className="flex-1 rounded px-1 outline-none hover:bg-yellow-50 focus:bg-yellow-50"
                      >
                        {b}
                      </span>

                      <span className="hidden group-hover:block">
                        <Button
                          label="Remove line"
                          variant="destructive"
                          size="sm"
                          isIconOnly
                          icon={<span aria-hidden>×</span>}
                          onClick={() => removeBullet(section, i)}
                        />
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
        </Card>
      </div>
    </div>
  );
}
