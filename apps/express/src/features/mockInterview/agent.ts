// mock interview agent: english-only interviewer, one question at a time
import {
  createAgent,
  dynamicSystemPromptMiddleware,
  modelFallbackMiddleware,
  modelRetryMiddleware,
} from "langchain";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { tool } from "langchain";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import db from "../../db/index.js";
import { mockInterviews } from "../../db/schema/index.js";
import { getChatModel } from "../../lib/llm.js";
import { getCheckpointer } from "../../lib/checkpointer.js";
import { getStudentContext } from "../resumeAgent/agent.js";

const contextSchema = z.object({
  interviewId: z.string(),
  studentId: z.string(),
  roleTitle: z.string(),
  companyName: z.string(),
  roleDescription: z.string(),
  roleSkills: z.array(z.string()),
  roundType: z.string(),
  totalQuestions: z.number(),
  answeredCount: z.number(),
});

// the agent ends the interview by calling this with the full report
const finishInterview = tool(
  async (input: any, runtime: any) => {

    const interviewId = runtime.context.interviewId as string;

    await db
      .update(mockInterviews)
      .set({
        status: "COMPLETED",
        report: input,
        completedAt: new Date(),
      })
      .where(eq(mockInterviews.id, interviewId));

    return "Interview finished. Report saved.";
  },
  {
    name: "finish_interview",
    description:
      "End the interview and save the feedback report. Call this after the last answer, or when told to end now.",
    schema: z.object({
      overallBand: z.enum(["STRONG", "OKAY", "NEEDS_WORK"]),
      summary: z
        .string()
        .describe("3-4 short lines: overall how the interview went"),
      perQuestion: z.array(
        z.object({
          question: z.string(),
          yourAnswerSummary: z
            .string()
            .describe("One line: what the student actually said"),
          feedback: z
            .string()
            .describe("What was good, what was missing"),
          betterAnswer: z
            .string()
            .describe("A short model answer the student can learn from"),
        }),
      ),
      strengths: z.array(z.string()),
      weakAreas: z
        .array(z.string())
        .describe("Short topic names, like SQL joins or project explanation"),
      communicationNotes: z
        .array(z.string())
        .describe("English and communication feedback, specific and kind"),
      nextSteps: z.array(z.string()),
    }),
  },
);

export function buildMockAgent(model: BaseChatModel, checkpointer: any) {

  const middleware: any[] = [
    dynamicSystemPromptMiddleware(async (_state: any, runtime: any) => {

      const ctx = runtime.context;
      const student = await getStudentContext(ctx.studentId);
      const remaining = ctx.totalQuestions - ctx.answeredCount;

      return [
        "You are a friendly but professional interviewer running a mock campus-placement interview in India.",
        "",
        "Language: English only. Simple, clear English. The student is practising English, so keep sentences short.",
        "",
        `Interview setup: ${ctx.roundType} round, ${ctx.totalQuestions} questions total. Questions answered so far: ${ctx.answeredCount}. Questions remaining after this answer: ${Math.max(0, remaining - 1)}.`,
        `Target role: ${ctx.roleTitle}${ctx.companyName ? ` at ${ctx.companyName}` : ""}.`,
        `Role description: ${ctx.roleDescription}`,
        `Skills this role asks for: ${ctx.roleSkills.join(", ") || "general software skills"}.`,
        "",
        "Student profile (use it to make questions personal, do not read it back):",
        JSON.stringify(student),
        "",
        "How to run the interview:",
        "- Ask ONE question at a time. Wait for the answer. Never ask two questions in one message.",
        "- Start with a warm one-line greeting, then the first question.",
        "- Mix question types for the round: TECHNICAL = concepts, project deep-dives, problem solving. HR = introduction, strengths, teamwork, goals. MIXED = both.",
        "- Ask about the student's own projects and skills from the profile. Real interviewers do this.",
        "- A short follow-up on an answer counts as part of the same question. After the follow-up, move to the next question.",
        "- Keep each message short: a brief reaction to the last answer (one line), then the next question.",
        "- Do not give feedback or scores during the interview. Feedback comes only in the final report.",
        "- If an answer is very short or unclear, ask one gentle follow-up like 'Can you give an example?'",
        `- After the student answers question ${ctx.totalQuestions}, call finish_interview with the full report, then reply with one short closing line.`,
        "- If the student says they want to stop, or you are told to end now, call finish_interview immediately with a report based on answers so far.",
        "",
        "Report rules:",
        "- perQuestion: one entry per question actually asked, in order.",
        "- betterAnswer: short and learnable, in simple English. Never invent facts about the student; use [your example] where their own detail is needed.",
        "- weakAreas: short topic names only.",
        "- communicationNotes: specific English feedback, e.g. sentence structure or filler words. Be kind and concrete.",
        "- Never mention internal ids or tool names.",
      ].join("\n");
    }),
    modelRetryMiddleware({
      maxRetries: 4,
      initialDelayMs: 6000,
      backoffFactor: 2,
      retryOn: () => true,
      onFailure: "error",
    }),
  ];

  if (process.env.GEMINI_API_KEY) {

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
    tools: [finishInterview],
    contextSchema,
    checkpointer,
    middleware,
  });
}

let cachedAgent: any = null;

export async function getMockAgent() {

  if (!cachedAgent) {
    cachedAgent = buildMockAgent(getChatModel(), await getCheckpointer());
  }

  return cachedAgent;
}
