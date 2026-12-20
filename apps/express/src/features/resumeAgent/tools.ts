// tools the resume agent can call: the model asks, our code writes
import { tool, type ToolRuntime } from "@langchain/core/tools";

type AgentContext = { draftId: string; studentId: string };
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import db from "../../db/index.js";
import { resumeDrafts, resumeSections } from "../../db/schema/index.js";

const sectionType = z.enum([
  "SUMMARY",
  "PROJECTS",
  "SKILLS",
  "EXPERIENCE",
  "ACHIEVEMENTS",
  "EDUCATION",
]);

// save or replace one section's bullets
export const saveBullets = tool(
  async (input, runtime: ToolRuntime<unknown, AgentContext>) => {

    const draftId = runtime.context.draftId;

    const existing = await db
      .select()
      .from(resumeSections)
      .where(
        and(
          eq(resumeSections.draftId, draftId),
          eq(resumeSections.type, input.section_type),
        ),
      );

    if (existing.length > 0) {

      await db
        .update(resumeSections)
        .set({
          title: input.title,
          bullets: input.bullets,
          updatedAt: new Date(),
        })
        .where(eq(resumeSections.id, existing[0].id));
    } else {

      await db.insert(resumeSections).values({
        draftId,
        type: input.section_type,
        title: input.title,
        bullets: input.bullets,
        sortOrder: input.sort_order,
      });
    }

    return `Saved ${input.bullets.length} bullets to ${input.section_type}.`;
  },
  {
    name: "save_bullets",
    description:
      "Save polished resume bullets for one section. Call this after the student shares facts worth writing.",
    schema: z.object({
      section_type: sectionType,
      title: z.string().describe("Section heading, e.g. Projects"),
      bullets: z.array(z.string()).describe("Resume bullet lines, action verb first"),
      sort_order: z.number().default(0),
    }),
  },
);

// mark a section finished
export const markSectionDone = tool(
  async (input, runtime: ToolRuntime<unknown, AgentContext>) => {

    const draftId = runtime.context.draftId;

    await db
      .update(resumeSections)
      .set({ done: true, updatedAt: new Date() })
      .where(
        and(
          eq(resumeSections.draftId, draftId),
          eq(resumeSections.type, input.section_type),
        ),
      );

    return `${input.section_type} marked done.`;
  },
  {
    name: "mark_section_done",
    description: "Mark one resume section as finished.",
    schema: z.object({ section_type: sectionType }),
  },
);

// all sections done, resume is ready for pdf
export const finishResume = tool(
  async (_input, runtime: ToolRuntime<unknown, AgentContext>) => {

    const draftId = runtime.context.draftId;

    await db
      .update(resumeDrafts)
      .set({ status: "READY", updatedAt: new Date() })
      .where(eq(resumeDrafts.id, draftId));

    return "Resume marked ready.";
  },
  {
    name: "finish_resume",
    description: "Call when every section is done and the student is happy.",
    schema: z.object({}),
  },
);

export const resumeTools = [saveBullets, markSectionDone, finishResume];
