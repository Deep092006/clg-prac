// study plan endpoints: generate from form, refine by chat, tick tasks
import { eq, and, asc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  studyPlans,
  studyPlanDays,
  studyPlanTasks,
  prepResources,
  prepProgress,
  drives,
  companies,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { getStudyPlanAgent } from "./agent.js";
import { getThreadMessages } from "../../lib/checkpointer.js";
import type { AuthRequest } from "../../middleware/auth.js";

// agent replies must never show internal ids to the student
export function cleanAgentText(text: string) {

  return text
    .replace(/\(resource [0-9a-f-]{36}\)/gi, "")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

async function getOwnPlan(studentId: string, planId: string) {

  const rows = await db
    .select()
    .from(studyPlans)
    .where(
      and(eq(studyPlans.id, planId), eq(studyPlans.studentId, studentId)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "PLAN_NOT_FOUND", "Study plan not found");
  }

  return rows[0];
}

// full plan view: days, tasks with resource links, chat history
async function planView(plan: any) {

  const days = await db
    .select()
    .from(studyPlanDays)
    .where(eq(studyPlanDays.planId, plan.id))
    .orderBy(asc(studyPlanDays.dayNumber));

  const resources = await db
    .select()
    .from(prepResources)
    .where(eq(prepResources.collegeId, plan.collegeId ?? ""));

  const resourceById = new Map(resources.map((r) => [r.id, r]));

  const dayViews = [];

  for (const d of days) {

    const tasks = await db
      .select()
      .from(studyPlanTasks)
      .where(eq(studyPlanTasks.dayId, d.id))
      .orderBy(asc(studyPlanTasks.sortOrder));

    dayViews.push({
      id: d.id,
      dayNumber: d.dayNumber,
      date: d.date,
      focus: d.focus,
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        minutes: t.minutes,
        done: t.done,
        resource: t.resourceId
          ? {
              id: t.resourceId,
              title: resourceById.get(t.resourceId)?.title ?? "",
              url: resourceById.get(t.resourceId)?.url ?? "",
            }
          : null,
      })),
    });
  }

  const rawMessages = await getThreadMessages(`plan-${plan.id}`);

  const messages = rawMessages.map((m: any) => ({
    ...m,
    text: m.role === "agent" ? cleanAgentText(m.text) : m.text,
  }));

  return { plan, days: dayViews, messages };
}

async function countPlanDays(planId: string) {

  const days = await db
    .select()
    .from(studyPlanDays)
    .where(eq(studyPlanDays.planId, planId));

  return days.length;
}

async function runAgentTurn(
  plan: any,
  studentId: string,
  collegeId: string,
  text: string,
) {

  const agent = await getStudyPlanAgent();

  try {

    const result: any = await agent.invoke(
      { messages: [{ role: "user", content: text }] },
      {
        configurable: { thread_id: `plan-${plan.id}` },
        context: { planId: plan.id, studentId, collegeId },
      },
    );

    // some failures come back as a message instead of throwing
    const last = result?.messages?.[result.messages.length - 1];
    const lastText = typeof last?.content === "string" ? last.content : "";

    if (lastText.startsWith("Model call failed")) {
      throw new Error("model failed");
    }
  } catch {

    // free-tier rate limits land here; keep raw model errors away from students
    throw new AppError(
      503,
      "AI_BUSY",
      "AI is busy right now (free-tier limit). Ek minute me dobara try karo.",
    );
  }
}

// form in, full plan out: agent builds it in one turn
export async function generateStudyPlan(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const body = req.body ?? {};

  const hoursPerDay = Number(body.hoursPerDay ?? 2);

  if (!hoursPerDay || hoursPerDay < 1 || hoursPerDay > 10) {
    throw new AppError(400, "HOURS_INVALID", "Hours per day must be 1 to 10");
  }

  const startDate = body.startDate ?? new Date().toISOString().slice(0, 10);
  const totalDays = Number(body.totalDays ?? 14);

  if (totalDays < 3 || totalDays > 60) {
    throw new AppError(400, "DAYS_INVALID", "Plan length must be 3 to 60 days");
  }

  let title = "Placement study plan";

  if (body.driveId) {

    const driveRows = await db
      .select()
      .from(drives)
      .where(
        and(eq(drives.id, body.driveId), eq(drives.collegeId, collegeId)),
      );

    if (driveRows.length === 0) {
      throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
    }

    const companyRows = await db
      .select()
      .from(companies)
      .where(eq(companies.id, driveRows[0].companyId));

    title = `${companyRows[0]?.name ?? "Company"} ${totalDays}-day plan`;
  }

  // remember the current plan so a failed build can bring it back
  const previousRows = await db
    .select()
    .from(studyPlans)
    .where(
      and(
        eq(studyPlans.studentId, studentId),
        eq(studyPlans.status, "ACTIVE"),
      ),
    );

  const previousPlanId = previousRows[0]?.id ?? null;

  // old active plans step aside, the new one takes over
  const previousActive = await db
    .select()
    .from(studyPlans)
    .where(
      and(
        eq(studyPlans.studentId, studentId),
        eq(studyPlans.status, "ACTIVE"),
      ),
    );

  await db
    .update(studyPlans)
    .set({ status: "ARCHIVED", updatedAt: new Date() })
    .where(
      and(
        eq(studyPlans.studentId, studentId),
        eq(studyPlans.status, "ACTIVE"),
      ),
    );

  const planRows = await db
    .insert(studyPlans)
    .values({
      studentId,
      driveId: body.driveId ?? null,
      title,
      hoursPerDay,
      startDate,
    })
    .returning();

  const plan = { ...planRows[0], collegeId };

  const buildText = `Build my full study plan now. Total ${totalDays} days, ${hoursPerDay} hours per day, starting ${startDate}. Call save_plan with all ${totalDays} days, then summarise the plan in a few short lines.`;

  let built = false;

  try {

    await runAgentTurn(plan, studentId, collegeId, buildText);

    built = (await countPlanDays(plan.id)) > 0;

    // model sometimes replies without saving; ask once more, plainly
    if (!built) {

      await runAgentTurn(
        plan,
        studentId,
        collegeId,
        "You did not save the plan yet. Call save_plan now with the full plan, then summarise it in a few short lines.",
      );

      built = (await countPlanDays(plan.id)) > 0;
    }
  } catch {

    built = (await countPlanDays(plan.id)) > 0;
  }

  if (!built) {

    // give the student their old plan back instead of an empty one
    await db
      .update(studyPlans)
      .set({ status: "ARCHIVED", updatedAt: new Date() })
      .where(eq(studyPlans.id, plan.id));

    if (previousPlanId) {

      await db
        .update(studyPlans)
        .set({ status: "ACTIVE", updatedAt: new Date() })
        .where(eq(studyPlans.id, previousPlanId));
    }

    throw new AppError(
      502,
      "PLAN_EMPTY",
      "Plan could not be built. Please try again in a minute.",
    );
  }

  res.status(201).json({ data: await planView(plan) });
}

// the active plan, or null when none exists yet
export async function getStudyPlan(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;

  const rows = await db
    .select()
    .from(studyPlans)
    .where(
      and(
        eq(studyPlans.studentId, studentId),
        eq(studyPlans.status, "ACTIVE"),
      ),
    );

  if (rows.length === 0) {
    res.json({ data: null });
    return;
  }

  res.json({ data: await planView({ ...rows[0], collegeId }) });
}

// chat refine: change days, add tasks, shift things around
export async function studyPlanMessage(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const text = String(req.body?.text ?? "").trim();

  if (text === "") {
    throw new AppError(400, "TEXT_REQUIRED", "Message is required");
  }

  const plan = await getOwnPlan(studentId, req.params.id as string);

  await runAgentTurn({ ...plan, collegeId }, studentId, collegeId, text);

  res.json({ data: await planView({ ...plan, collegeId }) });
}

// tick a task done or not done
export async function setTaskDone(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const taskId = req.params.taskId as string;
  const done = req.body?.done === true;

  const taskRows = await db
    .select()
    .from(studyPlanTasks)
    .where(eq(studyPlanTasks.id, taskId));

  if (taskRows.length === 0) {
    throw new AppError(404, "TASK_NOT_FOUND", "Task not found");
  }

  const dayRows = await db
    .select()
    .from(studyPlanDays)
    .where(eq(studyPlanDays.id, taskRows[0].dayId));

  // only the plan owner can tick tasks
  await getOwnPlan(studentId, dayRows[0].planId);

  await db
    .update(studyPlanTasks)
    .set({ done })
    .where(eq(studyPlanTasks.id, taskId));

  // a ticked plan task also counts in the prepare library progress
  const resourceId = taskRows[0].resourceId;

  if (resourceId) {

    const status = done ? "DONE" : "TODO";

    const existing = await db
      .select()
      .from(prepProgress)
      .where(
        and(
          eq(prepProgress.studentId, studentId),
          eq(prepProgress.resourceId, resourceId),
        ),
      );

    if (existing.length > 0) {

      await db
        .update(prepProgress)
        .set({ status, updatedAt: new Date() })
        .where(eq(prepProgress.id, existing[0].id));
    } else {

      await db.insert(prepProgress).values({ studentId, resourceId, status });
    }
  }

  res.json({ data: { taskId, done } });
}
