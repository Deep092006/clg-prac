// resume interview agent: langchain createagent core, ollama model, tools write the draft
import { createAgent, dynamicSystemPromptMiddleware, modelFallbackMiddleware } from "langchain";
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

// the interviewer rules, rebuilt every turn with live draft state
async function buildSystemPrompt(draftId: string, studentId: string) {

  const studentRows = await db
    .select()
    .from(users)
    .where(eq(users.id, studentId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId));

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
    "Ask ONE question at a time. Keep language simple; the student may reply in Hinglish.",
    "After the student shares facts, call save_bullets with polished bullets (action verb + result).",
    "Never invent facts, numbers, or experience. If a number is missing, ask for it.",
    "When a section has enough, call mark_section_done and move to the next open section.",
    "When all sections are done, call finish_resume and congratulate the student.",
    "",
    `Student name: ${studentRows[0]?.fullName ?? "unknown"}`,
    `CGPA: ${profileRows[0]?.cgpa ?? "not filled"}`,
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
