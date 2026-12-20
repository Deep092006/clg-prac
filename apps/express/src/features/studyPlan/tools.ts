// study plan tools: the agent writes the plan through these, never raw sql
import { tool } from "langchain";
import { z } from "zod";
import { eq, and, asc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  studyPlans,
  studyPlanDays,
  studyPlanTasks,
  prepResources,
} from "../../db/schema/index.js";

const taskSchema = z.object({
  title: z.string().describe("Short task text, like 'SQL joins practice'"),
  resource_id: z
    .string()
    .nullable()
    .describe("Library resource id from the catalog, or null"),
  minutes: z.number().describe("Minutes for this task"),
});

const daySchema = z.object({
  day_number: z.number(),
  focus: z.string().describe("One line focus for the day"),
  tasks: z.array(taskSchema),
});

// keep only resource ids that really exist in this college library
async function cleanTasks(collegeId: string, tasks: any[]) {

  const resources = await db
    .select()
    .from(prepResources)
    .where(eq(prepResources.collegeId, collegeId));

  const validIds = new Set(resources.map((r) => r.id));

  return tasks.map((t) => ({
    title: t.title,
    resourceId: t.resource_id && validIds.has(t.resource_id) ? t.resource_id : null,
    minutes: t.minutes > 0 ? t.minutes : 30,
  }));
}

async function writeDay(
  plan: any,
  day: any,
  collegeId: string,
  doneKeys: Set<string> = new Set(),
) {

  const start = new Date(plan.startDate);
  const date = new Date(start);
  date.setDate(start.getDate() + (day.day_number - 1));

  const dayRows = await db
    .insert(studyPlanDays)
    .values({
      planId: plan.id,
      dayNumber: day.day_number,
      date: date.toISOString().slice(0, 10),
      focus: day.focus,
    })
    .returning();

  const tasks = await cleanTasks(collegeId, day.tasks);

  let sortOrder = 0;

  for (const t of tasks) {

    sortOrder++;

    // a task the student already finished stays finished after a change
    const wasDone =
      doneKeys.has(t.resourceId ?? "") || doneKeys.has(t.title);

    await db.insert(studyPlanTasks).values({
      dayId: dayRows[0].id,
      title: t.title,
      resourceId: t.resourceId,
      minutes: t.minutes,
      done: wasDone,
      sortOrder,
    });
  }

  return dayRows[0];
}

export const savePlan = tool(
  async (input: any, runtime: any) => {

    const { planId, studentId, collegeId } = runtime.context;

    const planRows = await db
      .select()
      .from(studyPlans)
      .where(
        and(eq(studyPlans.id, planId), eq(studyPlans.studentId, studentId)),
      );

    if (planRows.length === 0) {
      return "Plan not found.";
    }

    const plan = planRows[0];

    // wipe old days so regenerate starts clean
    const oldDays = await db
      .select()
      .from(studyPlanDays)
      .where(eq(studyPlanDays.planId, planId));

    for (const d of oldDays) {

      await db
        .delete(studyPlanTasks)
        .where(eq(studyPlanTasks.dayId, d.id));
    }

    await db
      .delete(studyPlanDays)
      .where(eq(studyPlanDays.planId, planId));

    for (const day of input.days) {
      await writeDay(plan, day, collegeId);
    }

    await db
      .update(studyPlans)
      .set({ title: input.title, updatedAt: new Date() })
      .where(eq(studyPlans.id, planId));

    return `Plan saved with ${input.days.length} days.`;
  },
  {
    name: "save_plan",
    description:
      "Save the full study plan. Use for the first plan and for full regenerations.",
    schema: z.object({
      title: z.string().describe("Plan title, like 'TechNova 10-day plan'"),
      days: z.array(daySchema),
    }),
  },
);

export const replaceDay = tool(
  async (input: any, runtime: any) => {

    const { planId, studentId, collegeId } = runtime.context;

    const planRows = await db
      .select()
      .from(studyPlans)
      .where(
        and(eq(studyPlans.id, planId), eq(studyPlans.studentId, studentId)),
      );

    if (planRows.length === 0) {
      return "Plan not found.";
    }

    const dayRows = await db
      .select()
      .from(studyPlanDays)
      .where(
        and(
          eq(studyPlanDays.planId, planId),
          eq(studyPlanDays.dayNumber, input.day_number),
        ),
      );

    if (dayRows.length === 0) {
      return `Day ${input.day_number} does not exist in this plan.`;
    }

    const oldTasks = await db
      .select()
      .from(studyPlanTasks)
      .where(eq(studyPlanTasks.dayId, dayRows[0].id));

    const doneKeys = new Set<string>();

    for (const t of oldTasks) {

      if (t.done) {

        doneKeys.add(t.title);

        if (t.resourceId) {
          doneKeys.add(t.resourceId);
        }
      }
    }

    await db
      .delete(studyPlanTasks)
      .where(eq(studyPlanTasks.dayId, dayRows[0].id));

    await db
      .delete(studyPlanDays)
      .where(eq(studyPlanDays.id, dayRows[0].id));

    await writeDay(planRows[0], input, collegeId, doneKeys);

    return `Day ${input.day_number} replaced.`;
  },
  {
    name: "replace_day",
    description:
      "Replace one day of the plan with new focus and tasks. Use when the student asks to change a specific day.",
    schema: daySchema,
  },
);

export const addTask = tool(
  async (input: any, runtime: any) => {

    const { planId, collegeId } = runtime.context;

    const dayRows = await db
      .select()
      .from(studyPlanDays)
      .where(
        and(
          eq(studyPlanDays.planId, planId),
          eq(studyPlanDays.dayNumber, input.day_number),
        ),
      );

    if (dayRows.length === 0) {
      return `Day ${input.day_number} does not exist in this plan.`;
    }

    const tasks = await cleanTasks(collegeId, [input.task]);

    const existingTasks = await db
      .select()
      .from(studyPlanTasks)
      .where(eq(studyPlanTasks.dayId, dayRows[0].id));

    await db.insert(studyPlanTasks).values({
      dayId: dayRows[0].id,
      title: tasks[0].title,
      resourceId: tasks[0].resourceId,
      minutes: tasks[0].minutes,
      sortOrder: existingTasks.length + 1,
    });

    return `Task added to day ${input.day_number}.`;
  },
  {
    name: "add_task",
    description: "Add one task to an existing day.",
    schema: z.object({
      day_number: z.number(),
      task: taskSchema,
    }),
  },
);

export const studyPlanTools = [savePlan, replaceDay, addTask];
