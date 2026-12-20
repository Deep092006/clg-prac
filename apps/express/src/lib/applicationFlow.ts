// application status moves shared by department and company
import { eq, and } from "drizzle-orm";
import db from "../db/index.js";
import {
  applications,
  applicationEvents,
  resumes,
  roundResults,
} from "../db/schema/index.js";
import { audit } from "./audit.js";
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

// mark one round result and move the application (manual marking and import share this)
export async function applyRoundResult(
  round: { id: string; name: string },
  app: Application,
  resultValue: string,
  scoreValue: string | null,
  noteValue: string | null,
  actorId: string,
  collegeId: string,
) {

  // upsert the result, absent can be corrected later
  const existing = await db
    .select()
    .from(roundResults)
    .where(
      and(
        eq(roundResults.roundId, round.id),
        eq(roundResults.applicationId, app.id),
      ),
    );

  if (existing.length > 0) {
    await db
      .update(roundResults)
      .set({
        result: resultValue,
        score: scoreValue,
        note: noteValue,
        markedBy: actorId,
      })
      .where(eq(roundResults.id, existing[0].id));
  } else {
    await db.insert(roundResults).values({
      roundId: round.id,
      applicationId: app.id,
      result: resultValue,
      score: scoreValue,
      note: noteValue,
      markedBy: actorId,
    });
  }

  // move the application
  if (resultValue === "PASS") {
    await db
      .update(applications)
      .set({ status: "IN_ROUNDS", updatedAt: new Date() })
      .where(eq(applications.id, app.id));
    await addEvent(app.id, "ROUND_PASSED", round.name, actorId);
    await notify(
      app.studentId,
      "ROUND_PASSED",
      "Round cleared",
      `You cleared ${round.name}`,
    );
  }

  if (resultValue === "FAIL") {
    await rejectApplication(app, actorId, `Did not clear ${round.name}`);
    await addEvent(app.id, "ROUND_FAILED", round.name, actorId);
  }

  if (resultValue === "ABSENT") {
    await addEvent(app.id, "ROUND_ABSENT", round.name, actorId);
  }

  await audit(collegeId, actorId, "ROUND_RESULT", "APPLICATION", app.id, {
    round: round.name,
    result: resultValue,
  });
}
