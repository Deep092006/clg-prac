// applications: apply to a drive, track it, withdraw
import { Response } from "express";
import { eq, and, desc, inArray } from "drizzle-orm";
import db from "../../db/index.js";
import {
  users,
  companies,
  departments,
  batches,
  skills,
  drives,
  driveDepartments,
  driveBatches,
  driveSkills,
  studentProfiles,
  studentSkills,
  applications,
  applicationEvents,
  rounds,
  roundResults,
  roundAttendance,
  consents,
  consentTexts,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { checkEligibility } from "../../lib/eligibility.js";
import { formatIst, timeLeft } from "../../lib/time.js";
import { notify } from "../../lib/notify.js";
import { activeResume } from "./resumeController.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// profile snapshot: what the company will see, frozen at apply time
async function buildSnapshot(userId: string) {

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.id, userId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));

  const p = profileRows[0];

  let department = null;
  if (p.departmentId) {
    const rows = await db
      .select()
      .from(departments)
      .where(eq(departments.id, p.departmentId));
    if (rows.length > 0) {
      department = { code: rows[0].code, name: rows[0].name };
    }
  }

  let batch = null;
  if (p.batchId) {
    const rows = await db
      .select()
      .from(batches)
      .where(eq(batches.id, p.batchId));
    if (rows.length > 0) {
      batch = { name: rows[0].name, graduation_year: rows[0].graduationYear };
    }
  }

  const skillRows = await db
    .select()
    .from(studentSkills)
    .innerJoin(skills, eq(studentSkills.skillId, skills.id))
    .where(eq(studentSkills.studentId, userId));

  return {
    full_name: userRows[0].fullName,
    email: userRows[0].email,
    roll_number: p.rollNumber,
    phone: p.phone,
    department,
    batch,
    section: p.section,
    gender: p.gender,
    current_semester: p.currentSemester,
    cgpa: p.cgpa === null ? null : Number(p.cgpa),
    active_backlogs: p.activeBacklogs,
    tenth_percent: p.tenthPercent === null ? null : Number(p.tenthPercent),
    twelfth_percent: p.twelfthPercent === null ? null : Number(p.twelfthPercent),
    diploma_percent: p.diplomaPercent === null ? null : Number(p.diplomaPercent),
    gap_years: p.gapYears,
    github_url: p.githubUrl,
    linkedin_url: p.linkedinUrl,
    portfolio_url: p.portfolioUrl,
    skills: skillRows.map((r) => r.skills.name),
  };
}

// write one timeline event
async function addEvent(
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

// application answer shape
async function buildApplication(app: typeof applications.$inferSelect) {

  const driveRows = await db
    .select()
    .from(drives)
    .where(eq(drives.id, app.driveId));

  const drive = driveRows[0];

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.id, drive.companyId));

  // who should act next, in plain words
  let whoActsNext = "Department / Company";
  if (app.status === "OFFERED") {
    whoActsNext = "You";
  }
  if (
    app.status === "ACCEPTED" ||
    app.status === "DECLINED" ||
    app.status === "REJECTED" ||
    app.status === "WITHDRAWN"
  ) {
    whoActsNext = "Nobody";
  }

  // next round waiting for this student, if any
  let nextRound = null;
  if (app.status === "SHORTLISTED" || app.status === "IN_ROUNDS") {

    const roundRows = await db
      .select()
      .from(rounds)
      .where(eq(rounds.driveId, drive.id));

    const resultRows = await db
      .select()
      .from(roundResults)
      .where(eq(roundResults.applicationId, app.id));

    const doneRoundIds = new Set(resultRows.map((r) => r.roundId));

    // earliest scheduled first, unscheduled rounds after
    const upcoming = roundRows
      .filter((r) => !doneRoundIds.has(r.id))
      .sort((a, b) => {
        const at = a.scheduledAt ? a.scheduledAt.getTime() : Infinity;
        const bt = b.scheduledAt ? b.scheduledAt.getTime() : Infinity;
        if (at !== bt) return at - bt;
        return a.createdAt.getTime() - b.createdAt.getTime();
      });

    if (upcoming.length > 0) {

      const round = upcoming[0];

      const confirmRows = await db
        .select()
        .from(roundAttendance)
        .where(
          and(
            eq(roundAttendance.roundId, round.id),
            eq(roundAttendance.applicationId, app.id),
          ),
        );

      nextRound = {
        id: round.id,
        name: round.name,
        scheduled_at_ist: round.scheduledAt
          ? formatIst(round.scheduledAt)
          : null,
        attendance_confirmed: confirmRows.length > 0,
      };
    }
  }

  return {
    id: app.id,
    status: app.status,
    next_round: nextRound,
    drive: {
      id: drive.id,
      title: drive.title,
      role_title: drive.roleTitle,
      company: companyRows[0].name,
      deadline_ist: formatIst(drive.applyDeadline),
      time_left: timeLeft(drive.applyDeadline),
    },
    applied_at: app.appliedAt,
    who_acts_next: whoActsNext,
  };
}

// apply to a drive
export async function applyToDrive(req: AuthRequest, res: Response) {

  const userId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const driveId = req.params.id as string;

  if (!looksLikeUuid(driveId)) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const driveRows = await db
    .select()
    .from(drives)
    .where(and(eq(drives.id, driveId), eq(drives.collegeId, collegeId)));

  if (driveRows.length === 0 || driveRows[0].status === "DRAFT") {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const drive = driveRows[0];

  if (drive.status !== "PUBLISHED") {
    throw new AppError(400, "DRIVE_NOT_OPEN", "This drive is not open for applications");
  }

  if (drive.applyDeadline.getTime() < Date.now()) {
    throw new AppError(400, "DEADLINE_PASSED", "The application deadline has passed");
  }

  // already applied? return the same application (double-click safe)
  const existing = await db
    .select()
    .from(applications)
    .where(
      and(eq(applications.driveId, driveId), eq(applications.studentId, userId)),
    );

  if (existing.length > 0 && existing[0].status !== "WITHDRAWN") {
    res.json({ data: await buildApplication(existing[0]) });
    return;
  }

  // eligibility check with the engine
  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));
  const p = profileRows[0];

  const mySkillRows = await db
    .select()
    .from(studentSkills)
    .where(eq(studentSkills.studentId, userId));

  const deptRows = await db
    .select()
    .from(driveDepartments)
    .where(eq(driveDepartments.driveId, driveId));
  const batchRows = await db
    .select()
    .from(driveBatches)
    .where(eq(driveBatches.driveId, driveId));
  const driveSkillRows = await db
    .select()
    .from(driveSkills)
    .where(eq(driveSkills.driveId, driveId));

  const result = checkEligibility(
    {
      departmentId: p.departmentId,
      batchId: p.batchId,
      cgpa: p.cgpa === null ? null : Number(p.cgpa),
      activeBacklogs: p.activeBacklogs,
      tenthPercent: p.tenthPercent === null ? null : Number(p.tenthPercent),
      twelfthPercent: p.twelfthPercent === null ? null : Number(p.twelfthPercent),
      diplomaPercent: p.diplomaPercent === null ? null : Number(p.diplomaPercent),
      gapYears: p.gapYears,
      gender: p.gender,
      skillIds: mySkillRows.map((r) => r.skillId),
    },
    {
      minCgpa: drive.minCgpa === null ? null : Number(drive.minCgpa),
      maxBacklogs: drive.maxBacklogs,
      minTenthPercent: drive.minTenthPercent === null ? null : Number(drive.minTenthPercent),
      minTwelfthPercent: drive.minTwelfthPercent === null ? null : Number(drive.minTwelfthPercent),
      maxGapYears: drive.maxGapYears,
      genderCriterion: drive.genderCriterion,
      departmentIds: deptRows.map((r) => r.departmentId),
      batchIds: batchRows.map((r) => r.batchId),
      skillIds: driveSkillRows.map((r) => r.skillId),
    },
  );

  if (!result.eligible) {
    const failed = result.reasons
      .filter((r) => !r.passed)
      .map((r) => r.message)
      .join("; ");
    throw new AppError(403, "NOT_ELIGIBLE", `Not eligible: ${failed}`);
  }

  // resume needed?
  const resume = await activeResume(userId);

  if (drive.resumeRequired && !resume) {
    throw new AppError(400, "RESUME_REQUIRED", "Upload an active resume first");
  }

  // drive-share consent: company may see my profile for this drive
  const shareTexts = await db
    .select()
    .from(consentTexts)
    .where(
      and(
        eq(consentTexts.collegeId, collegeId),
        eq(consentTexts.type, "DRIVE_SHARE"),
        eq(consentTexts.isCurrent, true),
      ),
    );

  if (shareTexts.length > 0) {
    await db.insert(consents).values({
      collegeId,
      userId,
      consentTextId: shareTexts[0].id,
      type: "DRIVE_SHARE",
      driveId,
      status: "GIVEN",
    });
  }

  const snapshot = await buildSnapshot(userId);

  let application;

  if (existing.length > 0) {
    // re-applying after withdrawal: fresh snapshot, back to APPLIED
    const updated = await db
      .update(applications)
      .set({
        status: "APPLIED",
        profileSnapshot: snapshot,
        resumeFileId: resume?.fileId ?? null,
        appliedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(applications.id, existing[0].id))
      .returning();
    application = updated[0];
  } else {
    const inserted = await db
      .insert(applications)
      .values({
        collegeId,
        driveId,
        studentId: userId,
        status: "APPLIED",
        profileSnapshot: snapshot,
        resumeFileId: resume?.fileId ?? null,
      })
      .returning();
    application = inserted[0];
  }

  await addEvent(application.id, "APPLIED", null, userId);
  await notify(
    userId,
    "APPLICATION_SUBMITTED",
    "Application submitted",
    `You applied to ${drive.title}`,
  );

  res.status(201).json({ data: await buildApplication(application) });
}

// my applications: batch-load the join rows so the list stays one round of
// queries instead of a few per application (home loads this on every visit)
export async function listApplications(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(applications)
    .where(eq(applications.studentId, req.user!.sub))
    .orderBy(desc(applications.appliedAt));

  if (rows.length === 0) {
    res.json({ data: [] });
    return;
  }

  const driveIds = [...new Set(rows.map((a) => a.driveId))];
  const appIds = rows.map((a) => a.id);

  const driveRows = await db
    .select()
    .from(drives)
    .where(inArray(drives.id, driveIds));

  const companyRows = await db
    .select()
    .from(companies)
    .where(
      inArray(
        companies.id,
        [...new Set(driveRows.map((d) => d.companyId))],
      ),
    );

  const roundRows = await db
    .select()
    .from(rounds)
    .where(inArray(rounds.driveId, driveIds));

  const resultRows = await db
    .select()
    .from(roundResults)
    .where(inArray(roundResults.applicationId, appIds));

  const confirmRows = await db
    .select()
    .from(roundAttendance)
    .where(inArray(roundAttendance.applicationId, appIds));

  const list = rows.map((app) => {

    const drive = driveRows.find((d) => d.id === app.driveId)!;
    const company = companyRows.find((c) => c.id === drive.companyId)!;

    // who should act next, in plain words
    let whoActsNext = "Department / Company";
    if (app.status === "OFFERED") {
      whoActsNext = "You";
    }
    if (
      app.status === "ACCEPTED" ||
      app.status === "DECLINED" ||
      app.status === "REJECTED" ||
      app.status === "WITHDRAWN"
    ) {
      whoActsNext = "Nobody";
    }

    // next round waiting for this student, if any
    let nextRound = null;
    if (app.status === "SHORTLISTED" || app.status === "IN_ROUNDS") {

      const doneRoundIds = new Set(
        resultRows
          .filter((r) => r.applicationId === app.id)
          .map((r) => r.roundId),
      );

      // earliest scheduled first, unscheduled rounds after
      const upcoming = roundRows
        .filter((r) => r.driveId === drive.id && !doneRoundIds.has(r.id))
        .sort((a, b) => {
          const at = a.scheduledAt ? a.scheduledAt.getTime() : Infinity;
          const bt = b.scheduledAt ? b.scheduledAt.getTime() : Infinity;
          if (at !== bt) return at - bt;
          return a.createdAt.getTime() - b.createdAt.getTime();
        });

      if (upcoming.length > 0) {

        const round = upcoming[0];

        nextRound = {
          id: round.id,
          name: round.name,
          scheduled_at_ist: round.scheduledAt
            ? formatIst(round.scheduledAt)
            : null,
          attendance_confirmed: confirmRows.some(
            (c) => c.roundId === round.id && c.applicationId === app.id,
          ),
        };
      }
    }

    return {
      id: app.id,
      status: app.status,
      next_round: nextRound,
      drive: {
        id: drive.id,
        title: drive.title,
        role_title: drive.roleTitle,
        company: company.name,
        deadline_ist: formatIst(drive.applyDeadline),
        time_left: timeLeft(drive.applyDeadline),
      },
      applied_at: app.appliedAt,
      who_acts_next: whoActsNext,
    };
  });

  res.json({ data: list });
}

// one application with its timeline
export async function getApplication(req: AuthRequest, res: Response) {

  const id = req.params.id as string;

  if (!looksLikeUuid(id)) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const rows = await db
    .select()
    .from(applications)
    .where(
      and(eq(applications.id, id), eq(applications.studentId, req.user!.sub)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const events = await db
    .select()
    .from(applicationEvents)
    .where(eq(applicationEvents.applicationId, id))
    .orderBy(applicationEvents.createdAt);

  const data = await buildApplication(rows[0]);

  res.json({
    data: {
      ...data,
      timeline: events.map((e) => ({
        type: e.type,
        note: e.note,
        at: e.createdAt,
      })),
    },
  });
}

// withdraw my application
export async function withdrawApplication(req: AuthRequest, res: Response) {

  const id = req.params.id as string;

  if (!looksLikeUuid(id)) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const rows = await db
    .select()
    .from(applications)
    .where(
      and(eq(applications.id, id), eq(applications.studentId, req.user!.sub)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const app = rows[0];

  if (
    app.status === "ACCEPTED" ||
    app.status === "REJECTED" ||
    app.status === "WITHDRAWN"
  ) {
    throw new AppError(400, "INVALID_STATUS", "This application cannot be withdrawn");
  }

  const updated = await db
    .update(applications)
    .set({ status: "WITHDRAWN", updatedAt: new Date() })
    .where(eq(applications.id, id))
    .returning();

  // withdrawing also takes back the drive-share consent
  await db
    .update(consents)
    .set({ status: "WITHDRAWN", withdrawnAt: new Date() })
    .where(
      and(
        eq(consents.userId, req.user!.sub),
        eq(consents.driveId, app.driveId),
        eq(consents.type, "DRIVE_SHARE"),
        eq(consents.status, "GIVEN"),
      ),
    );

  await addEvent(id, "WITHDRAWN", null, req.user!.sub);

  res.json({ data: await buildApplication(updated[0]) });
}

// student home: readiness + upcoming deadlines + my counts
export async function studentHome(req: AuthRequest, res: Response) {

  const userId = req.user!.sub;

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));
  const p = profileRows[0];

  const resume = await activeResume(userId);

  const missing: string[] = [];
  if (!p.rollNumber) missing.push("roll_number");
  if (!p.phone) missing.push("phone");
  if (!p.departmentId) missing.push("department");
  if (!p.batchId) missing.push("batch");
  if (p.cgpa === null) missing.push("cgpa");
  if (p.activeBacklogs === null) missing.push("active_backlogs");
  if (p.tenthPercent === null) missing.push("tenth_percent");
  if (p.twelfthPercent === null && p.diplomaPercent === null) {
    missing.push("twelfth_percent");
  }
  if (!resume) missing.push("resume");

  const appRows = await db
    .select()
    .from(applications)
    .where(eq(applications.studentId, userId));

  const counts: Record<string, number> = {};
  for (const app of appRows) {
    counts[app.status] = (counts[app.status] ?? 0) + 1;
  }

  const driveRows = await db
    .select()
    .from(drives)
    .where(
      and(
        eq(drives.collegeId, req.user!.college_id!),
        eq(drives.status, "PUBLISHED"),
      ),
    );

  const upcoming = driveRows
    .filter((d) => d.applyDeadline.getTime() > Date.now())
    .sort((a, b) => a.applyDeadline.getTime() - b.applyDeadline.getTime())
    .slice(0, 5)
    .map((d) => ({
      id: d.id,
      title: d.title,
      role_title: d.roleTitle,
      deadline_ist: formatIst(d.applyDeadline),
      time_left: timeLeft(d.applyDeadline),
    }));

  res.json({
    data: {
      ready_to_apply: missing.length === 0,
      missing_fields: missing,
      has_active_resume: !!resume,
      application_counts: counts,
      upcoming_deadlines: upcoming,
    },
  });
}

// student confirms they will attend the next round
export async function confirmAttendance(req: AuthRequest, res: Response) {

  const appId = req.params.id as string;
  const roundId = req.body.round_id as string;

  if (!looksLikeUuid(appId) || !looksLikeUuid(roundId)) {
    throw new AppError(404, "NOT_FOUND", "Application not found");
  }

  const appRows = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.id, appId),
        eq(applications.studentId, req.user!.sub),
      ),
    );

  if (appRows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Application not found");
  }

  const app = appRows[0];

  if (app.status !== "SHORTLISTED" && app.status !== "IN_ROUNDS") {
    throw new AppError(
      400,
      "INVALID_STATE",
      "Attendance can be confirmed only for an active application",
    );
  }

  const roundRows = await db
    .select()
    .from(rounds)
    .where(
      and(eq(rounds.id, roundId), eq(rounds.driveId, app.driveId)),
    );

  if (roundRows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Round not found");
  }

  const round = roundRows[0];

  // confirming twice is fine, it stays confirmed
  const existing = await db
    .select()
    .from(roundAttendance)
    .where(
      and(
        eq(roundAttendance.roundId, round.id),
        eq(roundAttendance.applicationId, app.id),
      ),
    );

  if (existing.length === 0) {

    await db.insert(roundAttendance).values({
      roundId: round.id,
      applicationId: app.id,
    });

    await addEvent(
      app.id,
      "ATTENDANCE_CONFIRMED",
      `Attendance confirmed for ${round.name}`,
      req.user!.sub,
    );

    // tell the placement cell
    const deptRows = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.collegeId, app.collegeId),
          eq(users.role, "COLLEGE_DEPARTMENT"),
        ),
      );

    for (const dept of deptRows) {
      await notify(
        dept.id,
        "ATTENDANCE_CONFIRMED",
        `Attendance confirmed for ${round.name}`,
        "A student confirmed they will attend the round.",
      );
    }
  }

  res.json({
    data: {
      round_id: round.id,
      attendance_confirmed: true,
    },
  });
}
