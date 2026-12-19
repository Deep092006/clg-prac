// application status moves shared by department and company
import { eq, and } from "drizzle-orm";
import db from "../db/index.js";
import {
  applications,
  applicationEvents,
  resumes,
} from "../db/schema/index.js";
import { notify } from "./notify.js";

type Application = typeof applications.$inferSelect;

// write one timeline event
export async function addEvent(
  applicationId: string,
  type: string,
  note: string | null,
  actorId: string,
) {

  await db.insert(applicationEvents).values({
    applicationId,
    type,
    note,
    actorId,
  });
}

// shortlist: freeze the resume the company will see
export async function shortlistApplication(app: Application, actorId: string) {

  // freeze the student's current active resume
  const activeRows = await db
    .select()
    .from(resumes)
    .where(
      and(eq(resumes.studentId, app.studentId), eq(resumes.isActive, true)),
    );

  const frozenFileId = activeRows[0]?.fileId ?? app.resumeFileId;

  const updated = await db
    .update(applications)
    .set({
      status: "SHORTLISTED",
      frozenResumeFileId: frozenFileId,
      updatedAt: new Date(),
    })
    .where(eq(applications.id, app.id))
    .returning();

  await addEvent(app.id, "SHORTLISTED", null, actorId);
  await notify(
    app.studentId,
    "SHORTLISTED",
    "You are shortlisted",
    "Your application moved to the next stage",
  );

  return updated[0];
}

// reject an application
export async function rejectApplication(
  app: Application,
  actorId: string,
  reason: string | null,
) {

  const updated = await db
    .update(applications)
    .set({ status: "REJECTED", updatedAt: new Date() })
    .where(eq(applications.id, app.id))
    .returning();

  await addEvent(app.id, "REJECTED", reason, actorId);
  await notify(
    app.studentId,
    "REJECTED",
    "Application update",
    "Your application was not selected this time",
  );

  return updated[0];
}
