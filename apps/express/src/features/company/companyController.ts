// company portal: my drives, candidates, shortlist, scoring
// admin here sees every company of the college (company_id null)
import { Response } from "express";
import { eq, and, desc, inArray } from "drizzle-orm";
import db from "../../db/index.js";
import {
  users,
  companies,
  drives,
  applications,
  rounds,
  roundResults,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { notify } from "../../lib/notify.js";
import {
  addEvent,
  shortlistApplication,
  rejectApplication,
} from "../../lib/applicationFlow.js";
import { formatIst, timeLeft } from "../../lib/time.js";
import {
  hasDriveShareConsent,
  consentedStudentIds,
} from "../../lib/consents.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// my drive or 404
async function myDrive(req: AuthRequest, driveId: string) {

  if (!looksLikeUuid(driveId)) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const rows = await db
    .select()
    .from(drives)
    .where(
      req.user!.company_id
        ? and(
            eq(drives.id, driveId),
            eq(drives.companyId, req.user!.company_id),
          )
        : and(
            eq(drives.id, driveId),
            eq(drives.collegeId, req.user!.college_id!),
          ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  return rows[0];
}

// application on my drive or 404
async function myApplication(req: AuthRequest, applicationId: string) {

  if (!looksLikeUuid(applicationId)) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const rows = await db
    .select()
    .from(applications)
    .innerJoin(drives, eq(applications.driveId, drives.id))
    .where(
      req.user!.company_id
        ? and(
            eq(applications.id, applicationId),
            eq(drives.companyId, req.user!.company_id),
          )
        : and(
            eq(applications.id, applicationId),
            eq(drives.collegeId, req.user!.college_id!),
          ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const app = rows[0].applications;

  // withdrawn or consent taken back: the company sees nothing
  // (admin has dept power too, so admin still sees it)
  const consented = await hasDriveShareConsent(
    app.studentId,
    app.driveId,
    app.collegeId,
  );

  if (req.user!.role === "COMPANY" && (app.status === "WITHDRAWN" || !consented)) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  return app;
}

// company dashboard
export async function companyDashboard(req: AuthRequest, res: Response) {

  const driveRows = await db
    .select()
    .from(drives)
    .where(
      req.user!.company_id
        ? eq(drives.companyId, req.user!.company_id)
        : eq(drives.collegeId, req.user!.college_id!),
    );

  let totalApplications = 0;
  let shortlisted = 0;
  let offered = 0;
  let accepted = 0;

  // one query for all my drives, not one query per drive
  const driveIds = driveRows.map((d) => d.id);

  const appRows =
    driveIds.length === 0
      ? []
      : await db
          .select()
          .from(applications)
          .where(inArray(applications.driveId, driveIds));

  for (const app of appRows) {
    if (app.status !== "WITHDRAWN") totalApplications++;
    if (app.status === "SHORTLISTED" || app.status === "IN_ROUNDS") shortlisted++;
    if (app.status === "OFFERED") offered++;
    if (app.status === "ACCEPTED") accepted++;
  }

  res.json({
    data: {
      drives: driveRows.length,
      applications: totalApplications,
      shortlisted,
      offered,
      accepted,
    },
  });
}

// my drives
export async function listCompanyDrives(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(drives)
    .innerJoin(companies, eq(drives.companyId, companies.id))
    .where(
      req.user!.company_id
        ? eq(drives.companyId, req.user!.company_id)
        : eq(drives.collegeId, req.user!.college_id!),
    )
    .orderBy(desc(drives.createdAt));

  res.json({
    data: rows.map((r) => ({
      id: r.drives.id,
      title: r.drives.title,
      role_title: r.drives.roleTitle,
      status: r.drives.status,
      company: { id: r.companies.id, name: r.companies.name },
      deadline_ist: formatIst(r.drives.applyDeadline),
      time_left: timeLeft(r.drives.applyDeadline),
    })),
  });
}

// candidates of my drive, withdrawn students stay hidden
export async function listCandidates(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);

  const rows = await db
    .select()
    .from(applications)
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.driveId, drive.id))
    .orderBy(desc(applications.appliedAt));

  // only students who still consent to sharing with this company
  const consented = await consentedStudentIds(drive.id, drive.collegeId);

  const visible =
    req.user!.role === "COMPANY"
      ? rows.filter(
          (r) =>
            r.applications.status !== "WITHDRAWN" &&
            (consented === null || consented.has(r.applications.studentId)),
        )
      : rows;

  res.json({
    data: visible.map((r) => ({
      id: r.applications.id,
      student: { id: r.users.id, name: r.users.fullName },
      status: r.applications.status,
      snapshot: r.applications.profileSnapshot,
      resume_file_id:
        r.applications.frozenResumeFileId ?? r.applications.resumeFileId,
      applied_at: r.applications.appliedAt,
    })),
  });
}

// shortlist one candidate
export async function companyShortlist(req: AuthRequest, res: Response) {

  const app = await myApplication(req, req.params.id as string);

  if (app.status !== "APPLIED") {
    throw new AppError(400, "INVALID_STATUS", "Only applied candidates can be shortlisted");
  }

  const updated = await shortlistApplication(app, req.user!.sub);
  await audit(req.user!.college_id!, req.user!.sub, "SHORTLIST", "APPLICATION", app.id);

  res.json({ data: { id: updated.id, status: updated.status } });
}

// reject one candidate
export async function companyReject(req: AuthRequest, res: Response) {

  const app = await myApplication(req, req.params.id as string);

  if (
    app.status !== "APPLIED" &&
    app.status !== "SHORTLISTED" &&
    app.status !== "IN_ROUNDS"
  ) {
    throw new AppError(400, "INVALID_STATUS", "This candidate cannot be rejected now");
  }

  const updated = await rejectApplication(app, req.user!.sub, null);
  await audit(req.user!.college_id!, req.user!.sub, "REJECT", "APPLICATION", app.id);

  res.json({ data: { id: updated.id, status: updated.status } });
}

// score a candidate in a round
export async function companyRoundResult(req: AuthRequest, res: Response) {

  const roundId = req.params.id as string;

  if (!looksLikeUuid(roundId)) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  const roundRows = await db
    .select()
    .from(rounds)
    .innerJoin(drives, eq(rounds.driveId, drives.id))
    .where(
      req.user!.company_id
        ? and(eq(rounds.id, roundId), eq(drives.companyId, req.user!.company_id))
        : and(
            eq(rounds.id, roundId),
            eq(drives.collegeId, req.user!.college_id!),
          ),
    );

  if (roundRows.length === 0) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  const round = roundRows[0].rounds;
  const app = await myApplication(req, req.body.application_id as string);

  if (app.driveId !== round.driveId) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  if (app.status !== "SHORTLISTED" && app.status !== "IN_ROUNDS") {
    throw new AppError(400, "INVALID_STATUS", "Only shortlisted candidates can be scored");
  }

  const existing = await db
    .select()
    .from(roundResults)
    .where(
      and(
        eq(roundResults.roundId, roundId),
        eq(roundResults.applicationId, app.id),
      ),
    );

  const resultValue = req.body.result as string;
  const scoreValue =
    req.body.score === undefined ? null : String(req.body.score);

  if (existing.length > 0) {
    await db
      .update(roundResults)
      .set({
        result: resultValue,
        score: scoreValue,
        note: req.body.note ?? null,
        markedBy: req.user!.sub,
      })
      .where(eq(roundResults.id, existing[0].id));
  } else {
    await db.insert(roundResults).values({
      roundId,
      applicationId: app.id,
      result: resultValue,
      score: scoreValue,
      note: req.body.note ?? null,
      markedBy: req.user!.sub,
    });
  }

  if (resultValue === "PASS") {
    await db
      .update(applications)
      .set({ status: "IN_ROUNDS", updatedAt: new Date() })
      .where(eq(applications.id, app.id));
    await addEvent(app.id, "ROUND_PASSED", round.name, req.user!.sub);
    await notify(app.studentId, "ROUND_PASSED", "Round cleared", `You cleared ${round.name}`);
  }

  if (resultValue === "FAIL") {
    await rejectApplication(app, req.user!.sub, `Did not clear ${round.name}`);
    await addEvent(app.id, "ROUND_FAILED", round.name, req.user!.sub);
  }

  if (resultValue === "ABSENT") {
    await addEvent(app.id, "ROUND_ABSENT", round.name, req.user!.sub);
  }

  await audit(req.user!.college_id!, req.user!.sub, "ROUND_RESULT", "APPLICATION", app.id, {
    round: round.name,
    result: resultValue,
  });

  res.json({ data: { marked: true, result: resultValue } });
}
