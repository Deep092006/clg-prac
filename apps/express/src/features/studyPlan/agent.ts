// study plan agent: builds day plans from gaps, deadline and the resource library
import {
  createAgent,
  createMiddleware,
  dynamicSystemPromptMiddleware,
  modelFallbackMiddleware,
  modelRetryMiddleware,
} from "langchain";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { z } from "zod";
import { eq, and, asc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  studyPlans,
  studyPlanDays,
  studyPlanTasks,
  prepResources,
  prepProgress,
  drives,
  driveSkills,
  companies,
  skills,
  studentSkills,
} from "../../db/schema/index.js";
import { getChatModel } from "../../lib/llm.js";
import { getCheckpointer } from "../../lib/checkpointer.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { studyPlanTools } from "./tools.js";

const contextSchema = z.object({
  planId: z.string(),
  studentId: z.string(),
  collegeId: z.string(),
});

type AgentContext = z.infer<typeof contextSchema>;

// gaps, target drive, resources and progress: everything the planner needs
async function buildSystemPrompt(planId: string, studentId: string, collegeId: string) {

  const planRows = await db
    .select()
    .from(studyPlans)
    .where(eq(studyPlans.id, planId));

  const plan = planRows[0];

  let targetLine = "General placement preparation (no single company).";

  let gapNames: string[] = [];

  if (plan?.driveId) {

    const driveRows = await db
      .select()
      .from(drives)
      .where(eq(drives.id, plan.driveId));

    if (driveRows.length > 0) {

      const drive = driveRows[0];

      const companyRows = await db
        .select()
        .from(companies)
        .where(eq(companies.id, drive.companyId));

      targetLine = `Target drive: ${companyRows[0]?.name ?? ""} — ${drive.roleTitle}. Apply deadline: ${drive.applyDeadline.toISOString().slice(0, 10)}. Plan must finish before the deadline.`;

      const needed = await db
        .select()
        .from(driveSkills)
        .where(eq(driveSkills.driveId, drive.id));

      const mine = await db
        .select()
        .from(studentSkills)
        .where(eq(studentSkills.studentId, studentId));

      const myIds = new Set(mine.map((s) => s.skillId));

      const collegeSkills = await db
        .select()
        .from(skills)
        .where(eq(skills.collegeId, collegeId));

      const nameById = new Map(collegeSkills.map((s) => [s.id, s.name]));

      gapNames = needed
        .filter((n) => !myIds.has(n.skillId))
        .map((n) => nameById.get(n.skillId) ?? "")
        .filter(Boolean);
    }
  }

  const resources = await db
    .select()
    .from(prepResources)
    .where(
      and(
        eq(prepResources.collegeId, collegeId),
        eq(prepResources.isActive, true),
      ),
    )
    .orderBy(asc(prepResources.sortOrder));

  const collegeSkills = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, collegeId));

  const skillNameById = new Map(collegeSkills.map((s) => [s.id, s.name]));

  const progress = await db
    .select()
    .from(prepProgress)
    .where(eq(prepProgress.studentId, studentId));

  const doneIds = new Set(
    progress.filter((p) => p.status === "DONE").map((p) => p.resourceId),
  );

  const catalog = resources.map((r) => {

    const skill = r.skillId ? ` skill:${skillNameById.get(r.skillId) ?? ""}` : "";
    const done = doneIds.has(r.id) ? " [already done]" : "";
    return `- id:${r.id} [${r.category}/${r.difficulty}]${skill} ${r.title}${done}`;
  });

  const days = await db
    .select()
    .from(studyPlanDays)
    .where(eq(studyPlanDays.planId, planId))
    .orderBy(asc(studyPlanDays.dayNumber));

  const dayLines: string[] = [];

  for (const d of days) {

    const tasks = await db
      .select()
      .from(studyPlanTasks)
      .where(eq(studyPlanTasks.dayId, d.id))
      .orderBy(asc(studyPlanTasks.sortOrder));

    const taskText = tasks
      .map((t) => `${t.title} (${t.minutes}m${t.done ? ", done" : ""})`)
      .join("; ");

    dayLines.push(`- Day ${d.dayNumber} (${d.date}): ${d.focus} — ${taskText}`);
  }

  return [
    "You are a study planner for a college student preparing for campus placements in India.",
    "You build realistic day-by-day study plans and adjust them when the student asks.",
    "",
    targetLine,
    `Plan settings: ${plan?.hoursPerDay ?? 2} hours per day, starts ${plan?.startDate ?? ""}.`,
    gapNames.length > 0
      ? `Skill gaps for this drive (prioritise these first): ${gapNames.join(", ")}.`
      : "No specific skill gaps recorded; balance DSA, aptitude, core CS and HR prep.",
    "",
    "Rules:",
    "- Every day: tasks totalling about the daily hours. Each task 20-60 minutes.",
    "- Attach a library resource_id to a task whenever a catalog resource fits. Use only ids from the catalog below. Never invent a resource or a link.",
    "- Prefer resources marked with the gap skills first. Do not schedule resources marked [already done] again unless revision is needed.",
    "- Mix categories across the week: DSA practice most days, plus aptitude, core CS, SQL or web, and HR prep near the end.",
    "- Keep the last day light: revision + mock/interview prep.",
    "- When asked to build or rebuild the full plan, call save_plan with ALL days in one call, then summarise the plan in 3-4 short lines.",
    "- When the student asks to change one day, call replace_day for that day only. When they ask to add something, call add_task.",
    "- When replacing a day, keep tasks marked done with the same title and resource_id, unless the student asks to remove them. Finished work must not disappear.",
    "- The student may write in Hinglish. Reply in simple language, short lines.",
    "- Never change days the student did not ask about.",
    "- Never mention resource ids or any internal ids in your replies. Refer to resources by their title only.",
    "",
    "Resource catalog (use these ids):",
    catalog.join("\n"),
    "",
    "Current plan:",
    dayLines.length > 0 ? dayLines.join("\n") : "(no plan saved yet)",
  ].join("\n");
}

// build the agent; tests pass a fake model and memory checkpointer
export function buildStudyPlanAgent(model: BaseChatModel, checkpointer: any) {

  const middleware: any[] = [
    dynamicSystemPromptMiddleware<AgentContext>(async (_state, runtime) =>
      buildSystemPrompt(
        runtime.context.planId,
        runtime.context.studentId,
        runtime.context.collegeId,
      ),
    ),
    createMiddleware({
      name: "trim-history",
      beforeModel: async (state: any) => {

        if (state.messages.length <= 12) {
          return;
        }

        return { messages: state.messages.slice(-12) };
      },
    }),
    modelRetryMiddleware({
      maxRetries: 4,
      initialDelayMs: 6000,
      backoffFactor: 2,
      retryOn: () => true,
      onFailure: "error",
    }),
  ];

  // gemini fallback when a key is present, same as resume agent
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
    tools: studyPlanTools,
    checkpointer,
    contextSchema,
    middleware,
  });
}

let cachedAgent: any = null;

export async function getStudyPlanAgent() {

  if (cachedAgent) {
    return cachedAgent;
  }

  const checkpointer = await getCheckpointer();
  cachedAgent = buildStudyPlanAgent(getChatModel(), checkpointer);
  return cachedAgent;
}
