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

      // append keeps old bullets, replace rewrites the whole section
      let nextBullets = input.bullets;

      if (input.mode === "APPEND") {

        const old = existing[0].bullets as string[];
        nextBullets = [...old];

        for (const b of input.bullets) {

          if (!nextBullets.includes(b)) {
            nextBullets.push(b);
          }
        }
      }

      await db
        .update(resumeSections)
        .set({
          title: input.title,
          bullets: nextBullets,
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

    return `Saved bullets to ${input.section_type} (${input.mode}).`;
  },
  {
    name: "save_bullets",
    description:
      "Save polished resume bullets for one section. Use APPEND for new facts (keeps existing bullets), REPLACE only when rewriting the whole section.",
    schema: z.object({
      section_type: sectionType,
      title: z.string().describe("Section heading, e.g. Projects"),
      bullets: z.array(z.string()).describe("Resume bullet lines, action verb first"),
      mode: z.enum(["APPEND", "REPLACE"]).default("APPEND"),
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
