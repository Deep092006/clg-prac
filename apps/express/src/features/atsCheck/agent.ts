// ats analysis agent: reads resume + role, writes the deep report through a tool
import {
  createAgent,
  modelFallbackMiddleware,
  modelRetryMiddleware,
} from "langchain";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { tool } from "langchain";
import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { getChatModel } from "../../lib/llm.js";

// the agent saves its analysis here, the controller reads it back
export const reportBox: { current: any } = { current: null };

const saveReport = tool(
  async (input: any) => {

    reportBox.current = input;
    return "Report saved.";
  },
  {
    name: "save_report",
    description: "Save the full ATS analysis report.",
    schema: z.object({
      verdict: z
        .string()
        .describe("2-3 short lines: how well this resume fits the role"),
      topFixes: z
        .array(z.string())
        .describe("The 3 highest-impact fixes, in order"),
      weakBullets: z.array(
        z.object({
          original: z.string().describe("The weak bullet, copied exactly"),
          better: z
            .string()
            .describe(
              "Stronger rewrite. Never invent numbers: use [add number] where a metric is missing",
            ),
          why: z.string().describe("One short line: why the rewrite is better"),
        }),
      ),
      missingKeywords: z
        .array(z.string())
        .describe("Role keywords missing from the resume"),
      roleFitNotes: z
        .array(z.string())
        .describe("Short notes comparing the resume to this job role"),
    }),
  },
);

export function buildAtsAgent(model: BaseChatModel) {

  const middleware: any[] = [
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
    tools: [saveReport],
    systemPrompt: [
      "You are an ATS resume analyst for campus placements in India.",
      "You compare a student's resume against a target job role and give a deep, honest analysis.",
      "",
      "Rules:",
      "- Call save_report exactly once with the full analysis, then reply with one short line.",
      "- Compare against THIS role: its skills, its description, its level (fresher/intern).",
      "- Pick up to 5 weak bullets. Copy each original exactly from the resume text.",
      "- Rewrites: action verb + what was built + result. NEVER invent numbers, users, or results. Where a metric would help, write [add number] so the student fills the real one.",
      "- Missing keywords: only words the role actually asks for or strongly implies.",
      "- Be direct and specific. No generic praise. Simple language.",
      "- Do not mention internal ids or tool names in the report.",
    ].join("\n"),
    middleware,
  });
}

let cachedAgent: any = null;

export function getAtsAgent() {

  if (!cachedAgent) {
    cachedAgent = buildAtsAgent(getChatModel());
  }

  return cachedAgent;
}
