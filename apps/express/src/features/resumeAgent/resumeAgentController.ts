// resume agent api: start a draft, chat with the agent, read and edit sections
import { HumanMessage } from "@langchain/core/messages";
import { eq, and, asc } from "drizzle-orm";
import db from "../../db/index.js";
import { resumeDrafts, resumeSections } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import type { AuthRequest } from "../../middleware/auth.js";
import { getResumeAgent, getThreadMessages, getStudentContext } from "./agent.js";

// draft must exist and belong to this student, else 404
async function getOwnDraft(studentId: string, draftId: string) {

  const rows = await db
    .select()
    .from(resumeDrafts)
    .where(
      and(eq(resumeDrafts.id, draftId), eq(resumeDrafts.studentId, studentId)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "DRAFT_NOT_FOUND", "Resume draft not found");
  }

  return rows[0];
}

// full draft view: sections from db, chat from graph state
async function draftView(studentId: string, draftId: string) {

  const draft = await getOwnDraft(studentId, draftId);

  const sections = await db
    .select()
    .from(resumeSections)
    .where(eq(resumeSections.draftId, draftId))
    .orderBy(asc(resumeSections.sortOrder));

  const messages = await getThreadMessages(draftId);

  return { draft, sections, messages };
}

// run one agent turn for this draft
async function runTurn(studentId: string, draftId: string, text: string) {

  const agent = await getResumeAgent();

  await agent.invoke(
    { messages: [new HumanMessage(text)] },
    {
      configurable: { thread_id: draftId },
      context: { draftId, studentId },
    },
  );

  // all six sections done means the resume is ready, agent or not
  const sections = await db
    .select()
    .from(resumeSections)
    .where(eq(resumeSections.draftId, draftId));

  const doneTypes = new Set(
    sections.filter((s) => s.done).map((s) => s.type),
  );

  const allTypes = [
    "SUMMARY",
    "PROJECTS",
    "SKILLS",
    "EXPERIENCE",
    "ACHIEVEMENTS",
    "EDUCATION",
  ];

  if (allTypes.every((t) => doneTypes.has(t))) {

    await db
      .update(resumeDrafts)
      .set({ status: "READY", updatedAt: new Date() })
      .where(eq(resumeDrafts.id, draftId));
  }
}

// start a new draft and let the agent greet first
export async function startDraft(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;

  const inserted = await db
    .insert(resumeDrafts)
    .values({ studentId })
    .returning();

  const draft = inserted[0];

  // pre-fill education and skills from the profile, agent reviews them later
  const ctx = await getStudentContext(studentId);

  const educationBullets: string[] = [];

  if (ctx.college !== "not filled") {
    educationBullets.push(
      `${ctx.college} — ${ctx.department}, Batch ${ctx.batch}`,
    );
  }

  if (ctx.cgpa) {
    educationBullets.push(`CGPA: ${ctx.cgpa}`);
  }

  if (ctx.tenthPercent && ctx.twelfthPercent) {
    educationBullets.push(
      `Class 10: ${ctx.tenthPercent}%, Class 12: ${ctx.twelfthPercent}%`,
    );
  }

  if (educationBullets.length > 0) {

    await db.insert(resumeSections).values({
      draftId: draft.id,
      type: "EDUCATION",
      title: "Education",
      bullets: educationBullets,
      sortOrder: 5,
    });
  }

  if (ctx.skills.length > 0) {

    await db.insert(resumeSections).values({
      draftId: draft.id,
      type: "SKILLS",
      title: "Skills",
      bullets: [ctx.skills.join(", ")],
      sortOrder: 2,
    });
  }

  await runTurn(studentId, draft.id, "Hi, I want to build my resume.");

  res.status(201).json({ data: await draftView(studentId, draft.id) });
}

// student sends a chat message, agent replies (and may save bullets)
export async function sendMessage(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const draftId = req.params.draftId as string;
  const text = req.body?.text;

  if (!text || typeof text !== "string" || text.trim() === "") {
    throw new AppError(400, "TEXT_REQUIRED", "Message text is required");
  }

  await getOwnDraft(studentId, draftId);
  await runTurn(studentId, draftId, text);

  res.json({ data: await draftView(studentId, draftId) });
}

// read the draft: sections plus chat history
export async function getDraft(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;

  res.json({ data: await draftView(studentId, req.params.draftId as string) });
}

// student edits a section directly, no agent involved
export async function updateSection(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const draftId = req.params.draftId as string;
  const sectionId = req.params.sectionId as string;

  await getOwnDraft(studentId, draftId);

  const title = req.body?.title;
  const bullets = req.body?.bullets;

  if (!Array.isArray(bullets) || bullets.some((b) => typeof b !== "string")) {
    throw new AppError(400, "BULLETS_INVALID", "Bullets must be text lines");
  }

  const updated = await db
    .update(resumeSections)
    .set({
      title: typeof title === "string" && title !== "" ? title : undefined,
      bullets,
      updatedAt: new Date(),
    })
    .where(
      and(eq(resumeSections.id, sectionId), eq(resumeSections.draftId, draftId)),
    )
    .returning();

  if (updated.length === 0) {
    throw new AppError(404, "SECTION_NOT_FOUND", "Section not found");
  }

  res.json({ data: await draftView(studentId, draftId) });
}
