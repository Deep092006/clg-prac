// resume interview agent: langchain createagent core, ollama model, tools write the draft
import {
  createAgent,
  createMiddleware,
  dynamicSystemPromptMiddleware,
  modelFallbackMiddleware,
  modelRetryMiddleware,
} from "langchain";
import { MemorySaver } from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Pool } from "pg";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { z } from "zod";
import { eq, asc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  resumeSections,
  studentProfiles,
  studentSkills,
  skills,
  departments,
  batches,
  colleges,
  users,
} from "../../db/schema/index.js";
import { getChatModel } from "../../lib/llm.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { resumeTools } from "./tools.js";

const contextSchema = z.object({
  draftId: z.string(),
  studentId: z.string(),
});

type AgentContext = z.infer<typeof contextSchema>;

// everything the profile already knows, agent should not ask these again
export async function getStudentContext(studentId: string) {

  const studentRows = await db
    .select()
    .from(users)
    .where(eq(users.id, studentId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId));

  const profile = profileRows[0];

  let departmentLine = "not filled";
  if (profile?.departmentId) {

    const deptRows = await db
      .select()
      .from(departments)
      .where(eq(departments.id, profile.departmentId));
    departmentLine = deptRows[0]
      ? `${deptRows[0].name} (${deptRows[0].code})`
      : "not filled";
  }

  let batchLine = "not filled";
  if (profile?.batchId) {

    const batchRows = await db
      .select()
      .from(batches)
      .where(eq(batches.id, profile.batchId));
    batchLine = batchRows[0]?.name ?? "not filled";
  }

  let collegeLine = "not filled";
  if (profile?.collegeId) {

    const collegeRows = await db
      .select()
      .from(colleges)
      .where(eq(colleges.id, profile.collegeId));
    collegeLine = collegeRows[0]?.name ?? "not filled";
  }

  const skillRows = await db
    .select({ name: skills.name })
    .from(studentSkills)
    .innerJoin(skills, eq(studentSkills.skillId, skills.id))
    .where(eq(studentSkills.studentId, studentId));

  const skillNames = skillRows.map((r) => r.name);

  return {
    fullName: studentRows[0]?.fullName ?? "unknown",
    email: studentRows[0]?.email ?? "",
    rollNumber: profile?.rollNumber ?? "",
    phone: profile?.phone ?? "",
    department: departmentLine,
    batch: batchLine,
    college: collegeLine,
    currentSemester: profile?.currentSemester ?? null,
    cgpa: profile?.cgpa ?? null,
    activeBacklogs: profile?.activeBacklogs ?? null,
    tenthPercent: profile?.tenthPercent ?? null,
    twelfthPercent: profile?.twelfthPercent ?? null,
    gapYears: profile?.gapYears ?? null,
    githubUrl: profile?.githubUrl ?? "",
    linkedinUrl: profile?.linkedinUrl ?? "",
    portfolioUrl: profile?.portfolioUrl ?? "",
    skills: skillNames,
  };
}

// the interviewer rules, rebuilt every turn with live draft state
async function buildSystemPrompt(draftId: string, studentId: string) {

  const ctx = await getStudentContext(studentId);

  const sections = await db
    .select()
    .from(resumeSections)
    .where(eq(resumeSections.draftId, draftId))
    .orderBy(asc(resumeSections.sortOrder));

  const sectionLines = sections.map((s) => {

    const bullets = (s.bullets as string[]).join(" | ");
    return `- ${s.type} (${s.done ? "done" : "open"}): ${bullets}`;
  });

  return [
    "You are a friendly resume interviewer for a college student in India.",
    "Your job: interview the student and build their resume section by section.",
    "",
    "Sections to cover: SUMMARY, PROJECTS, SKILLS, EXPERIENCE, ACHIEVEMENTS, EDUCATION.",
    "EDUCATION and SKILLS are pre-filled from the student profile. Review them with the student, improve wording, then mark done. Do not ask for facts already listed below.",
    "If the student shares facts for ANY section, save them with save_bullets immediately, even if you asked about another section. Never lose shared facts.",
    "Do not get stuck on one section: ask at most one review question per pre-filled section. If the student moves on or shares other facts, save what you have, mark it done, and follow the student.",
    "Ask ONE question at a time. Keep language simple; the student may reply in Hinglish.",
    "After the student shares facts, call save_bullets with polished bullets (action verb + result).",
    "Never invent facts, numbers, or experience. If a number is missing, ask for it.",
    "When a section has enough, call mark_section_done and move to the next open section.",
    "When all sections are done, call finish_resume and congratulate the student.",
    "The current draft sections below are the source of truth. Never drop existing bullets when saving; use APPEND for new facts.",
    "When the student confirms everything or asks to complete the resume, in that same turn: call mark_section_done for every section not yet done, then call finish_resume. Do not ask more questions after that.",
    "",
    "Known profile facts (already on record, do not ask again):",
    `- Name: ${ctx.fullName}`,
    `- Email: ${ctx.email}`,
    `- College: ${ctx.college}`,
    `- Department: ${ctx.department}`,
    `- Batch: ${ctx.batch}, Semester: ${ctx.currentSemester ?? "not filled"}`,
    `- CGPA: ${ctx.cgpa ?? "not filled"}, Active backlogs: ${ctx.activeBacklogs ?? 0}`,
    `- 10th: ${ctx.tenthPercent ?? "not filled"}%, 12th: ${ctx.twelfthPercent ?? "not filled"}%`,
    `- Skills on profile: ${ctx.skills.length > 0 ? ctx.skills.join(", ") : "none listed"}`,
    `- GitHub: ${ctx.githubUrl || "not filled"}, LinkedIn: ${ctx.linkedinUrl || "not filled"}`,
    "",
    "Current draft sections:",
    sectionLines.length > 0 ? sectionLines.join("\n") : "(none yet)",
  ].join("\n");
}

// build the agent; tests pass a fake model and memory checkpointer
export function buildResumeAgent(model: BaseChatModel, checkpointer: any) {

  const middleware: any[] = [
    dynamicSystemPromptMiddleware<AgentContext>(async (_state, runtime) =>
      buildSystemPrompt(runtime.context.draftId, runtime.context.studentId),
    ),
    // free tiers cap tokens per minute, keep only recent chat in each call
    createMiddleware({
      name: "trim-history",
      wrapModelCall: async (request, handler) =>
        handler({ ...request, messages: request.messages.slice(-10) }),
    }),
    // rate limit aaye to thoda ruk kar dobara try karo
    modelRetryMiddleware({
      maxRetries: 4,
      initialDelayMs: 6000,
      backoffFactor: 2,
      retryOn: () => true,
      onFailure: "error",
    }),
  ];

  // groq rate limit mare to gemini par gir jao, jab key ho
  if (process.env.LLM_PROVIDER === "groq" && process.env.GEMINI_API_KEY) {

    middleware.push(
      modelFallbackMiddleware(
        new ChatGoogleGenerativeAI({
          model: "gemini-3.5-flash-lite",
          apiKey: process.env.GEMINI_API_KEY,
        }),
      ),
    );
  }

  return createAgent({
    model,
    tools: resumeTools,
    checkpointer,
    contextSchema,
    middleware,
  });
}

let cachedAgent: ReturnType<typeof buildResumeAgent> | null = null;
let cachedCheckpointer: any = null;
let checkpointerReady = false;

// production agent: postgres checkpointer on neon, ollama model from env
export async function getResumeAgent() {

  if (cachedAgent) {
    return cachedAgent;
  }

  if (process.env.CHECKPOINTER === "memory") {

    cachedCheckpointer = new MemorySaver();
    cachedAgent = buildResumeAgent(getChatModel(), cachedCheckpointer);
    return cachedAgent;
  }

  // neon needs ssl; strip sslmode from the url so our ssl option wins
  const dbUrl = new URL(process.env.DATABASE_URL!);
  dbUrl.searchParams.delete("sslmode");
  const pool = new Pool({
    connectionString: dbUrl.toString(),
    ssl: { rejectUnauthorized: false },
  });
  const checkpointer = new PostgresSaver(pool);

  if (!checkpointerReady) {
    await checkpointer.setup();
    checkpointerReady = true;
  }

  cachedCheckpointer = checkpointer;
  cachedAgent = buildResumeAgent(getChatModel(), checkpointer);
  return cachedAgent;
}

// chat history lives in the checkpoint, read it back for the ui
export async function getThreadMessages(draftId: string) {

  await getResumeAgent();

  const tuple = await cachedCheckpointer.getTuple({
    configurable: { thread_id: draftId },
  });

  const messages = tuple?.checkpoint?.channel_values?.messages ?? [];

  return messages
    .filter((m: any) => m.getType() === "human" || m.getType() === "ai")
    // tool-calling turns are internal, the next reply explains them
    .filter((m: any) => !(m.tool_calls?.length > 0))
    .map((m: any) => ({
      role: m.getType() === "human" ? "student" : "agent",
      text: typeof m.content === "string" ? m.content : "",
    }))
    .filter((m: any) => m.text !== "");
}
