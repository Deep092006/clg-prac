// operations: applicants, shortlist, reject, rounds (company = own drive + consent)
import { Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  users,
  drives,
  applications,
  applicationEvents,
  rounds,
  roundResults,
  skills,
  driveSkills,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { notify } from "../../lib/notify.js";
import { assertOwnDrive, assertCanSeeApplication } from "../../lib/scope.js";
import { consentedStudentIds } from "../../lib/consents.js";
import {
  addEvent,
  shortlistApplication,
  rejectApplication,
  applyRoundResult,
} from "../../lib/applicationFlow.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// drive in scope or 404 (company: own drives only)
async function myDrive(req: AuthRequest, driveId: string) {

  if (!looksLikeUuid(driveId)) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const rows = await db
    .select()
    .from(drives)
    .where(
      and(eq(drives.id, driveId), eq(drives.collegeId, req.user!.college_id!)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  assertOwnDrive(req, rows[0]);
  return rows[0];
}

// applicants of a drive
export async function listApplicants(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);

  const driveSkillRows = await db
    .select()
    .from(driveSkills)
    .innerJoin(skills, eq(driveSkills.skillId, skills.id))
    .where(eq(driveSkills.driveId, drive.id));
  const driveSkillNames = driveSkillRows.map((r) => r.skills.name);

  const rows = await db
    .select()
    .from(applications)
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.driveId, drive.id))
    .orderBy(desc(applications.appliedAt));

  // company sees only students who still consent to sharing
  let visible = rows;

  if (req.user!.role === "COMPANY") {
    const consented = await consentedStudentIds(drive.id, drive.collegeId);
    visible = rows.filter(
      (r) =>
        r.applications.status !== "WITHDRAWN" &&
        (consented === null || consented.has(r.applications.studentId)),
    );
  }

  res.json({
    data: visible.map((r) => {
      const snapshot = r.applications.profileSnapshot as {
        cgpa: number | null;
        department: { code: string } | null;
        batch: { name: string } | null;
        skills: string[];
      };

      let matched = 0;
      for (const name of driveSkillNames) {
        if (snapshot.skills.includes(name)) {
          matched++;
        }
      }

      return {
        id: r.applications.id,
        student: { id: r.users.id, name: r.users.fullName, email: r.users.email },
        status: r.applications.status,
        flag: r.applications.flag,
        cgpa: snapshot.cgpa,
        department: snapshot.department?.code ?? null,
        batch: snapshot.batch?.name ?? null,
        match:
          driveSkillNames.length === 0
            ? "Drive lists no skills"
            : `${matched} of ${driveSkillNames.length} listed skills`,
        snapshot: r.applications.profileSnapshot,
        resume_file_id:
          r.applications.frozenResumeFileId ?? r.applications.resumeFileId,
        applied_at: r.applications.appliedAt,
      };
    }),
  });
}

// one application in full, with snapshot and timeline
export async function getApplicationDept(req: AuthRequest, res: Response) {

  const id = req.params.id as string;

  if (!looksLikeUuid(id)) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const rows = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.id, id),
        eq(applications.collegeId, req.user!.college_id!),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const app = rows[0];

  // company: only applications on its own drive, only with consent
  if (req.user!.role === "COMPANY") {
    const driveRows = await db
      .select()
      .from(drives)
      .where(eq(drives.id, app.driveId));

    if (
      driveRows.length === 0 ||
      driveRows[0].companyId !== req.user!.company_id
    ) {
      throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
    }

    await assertCanSeeApplication(req, app);
  }

  const events = await db
    .select()
    .from(applicationEvents)
    .where(eq(applicationEvents.applicationId, id))
    .orderBy(applicationEvents.createdAt);

  res.json({
    data: {
      id: app.id,
      status: app.status,
      flag: app.flag,
      snapshot: app.profileSnapshot,
      resume_file_id: app.frozenResumeFileId ?? app.resumeFileId,
      applied_at: app.appliedAt,
      timeline: events.map((e) => ({
        type: e.type,
        note: e.note,
        at: e.createdAt,
      })),
    },
  });
}

// bulk shortlist
export async function shortlistApplications(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);
  const ids = req.body.application_ids as string[];

  let shortlisted = 0;
  let skipped = 0;

  for (const id of ids) {
    const rows = await db
      .select()
      .from(applications)
      .where(
        and(eq(applications.id, id), eq(applications.driveId, drive.id)),
      );

    if (rows.length === 0 || rows[0].status !== "APPLIED") {
      skipped++;
      continue;
    }

    // company cannot act on a student who took consent back
    try {
      await assertCanSeeApplication(req, rows[0]);
    } catch {
      skipped++;
      continue;
    }

    await shortlistApplication(rows[0], req.user!.sub);
    shortlisted++;
  }

  await audit(
    req.user!.college_id!,
    req.user!.sub,
    "SHORTLIST",
    "DRIVE",
    drive.id,
    { shortlisted, skipped },
  );

  res.json({ data: { shortlisted, skipped } });
}

// bulk reject
export async function rejectApplications(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);
  const ids = req.body.application_ids as string[];
  const reason = (req.body.reason as string | undefined) ?? null;

  let rejected = 0;
  let skipped = 0;

  for (const id of ids) {
    const rows = await db
      .select()
      .from(applications)
      .where(
        and(eq(applications.id, id), eq(applications.driveId, drive.id)),
      );

    const status = rows[0]?.status;

    if (
      rows.length === 0 ||
      (status !== "APPLIED" && status !== "SHORTLISTED" && status !== "IN_ROUNDS")
    ) {
      skipped++;
      continue;
    }

    try {
      await assertCanSeeApplication(req, rows[0]);
    } catch {
      skipped++;
      continue;
    }

    await rejectApplication(rows[0], req.user!.sub, reason);
    rejected++;
  }

  await audit(
    req.user!.college_id!,
    req.user!.sub,
    "REJECT",
    "DRIVE",
    drive.id,
    { rejected, skipped },
  );

  res.json({ data: { rejected, skipped } });
}

// create a round
export async function createRound(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);

  const rows = await db
    .insert(rounds)
    .values({
      driveId: drive.id,
      name: req.body.name,
      scheduledAt: req.body.scheduled_at ? new Date(req.body.scheduled_at) : null,
    })
    .returning();

  res.status(201).json({
    data: {
      id: rows[0].id,
      name: rows[0].name,
      scheduled_at: rows[0].scheduledAt,
    },
  });
}

// rounds of a drive with result counts
export async function listRounds(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);

  const roundRows = await db
    .select()
    .from(rounds)
    .where(eq(rounds.driveId, drive.id))
    .orderBy(rounds.createdAt);

  const list = [];

  for (const round of roundRows) {
    const results = await db
      .select()
      .from(roundResults)
      .where(eq(roundResults.roundId, round.id));

    let pass = 0;
    let fail = 0;
    let absent = 0;

    for (const r of results) {
      if (r.result === "PASS") pass++;
      if (r.result === "FAIL") fail++;
      if (r.result === "ABSENT") absent++;
    }

    list.push({
      id: round.id,
      name: round.name,
      scheduled_at: round.scheduledAt,
      results: { pass, fail, absent },
    });
  }

  res.json({ data: list });
}

// edit a round: rename and/or set or clear its date-time
export async function updateRound(req: AuthRequest, res: Response) {

  const roundId = req.params.id as string;

  if (!looksLikeUuid(roundId)) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  const roundRows = await db
    .select()
    .from(rounds)
    .innerJoin(drives, eq(rounds.driveId, drives.id))
    .where(
      and(eq(rounds.id, roundId), eq(drives.collegeId, req.user!.college_id!)),
    );

  if (roundRows.length === 0) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  assertOwnDrive(req, roundRows[0].drives);

  const patch: { name?: string; scheduledAt?: Date | null } = {};
  if (req.body.name !== undefined) patch.name = req.body.name;
  if (req.body.scheduled_at !== undefined) {
    patch.scheduledAt = req.body.scheduled_at
      ? new Date(req.body.scheduled_at)
      : null;
  }

  const rows = await db
    .update(rounds)
    .set(patch)
    .where(eq(rounds.id, roundId))
    .returning();

  res.json({
    data: {
      id: rows[0].id,
      name: rows[0].name,
      scheduled_at: rows[0].scheduledAt,
    },
  });
}

// mark a round result
export async function markRoundResult(req: AuthRequest, res: Response) {

  const roundId = req.params.id as string;

  if (!looksLikeUuid(roundId)) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  const roundRows = await db
    .select()
    .from(rounds)
    .innerJoin(drives, eq(rounds.driveId, drives.id))
    .where(
      and(eq(rounds.id, roundId), eq(drives.collegeId, req.user!.college_id!)),
    );

  if (roundRows.length === 0) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  const round = roundRows[0].rounds;
  assertOwnDrive(req, roundRows[0].drives);

  const appRows = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.id, req.body.application_id),
        eq(applications.driveId, round.driveId),
      ),
    );

  if (appRows.length === 0) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const app = appRows[0];
  await assertCanSeeApplication(req, app);

  if (app.status !== "SHORTLISTED" && app.status !== "IN_ROUNDS") {
    throw new AppError(
      400,
      "INVALID_STATUS",
      "Only shortlisted students can get round results",
    );
  }

  const resultValue = req.body.result as string;
  const scoreValue =
    req.body.score === undefined ? null : String(req.body.score);

  await applyRoundResult(
    round,
    app,
    resultValue,
    scoreValue,
    req.body.note ?? null,
    req.user!.sub,
    req.user!.college_id!,
  );

  res.json({ data: { marked: true, result: resultValue } });
}
