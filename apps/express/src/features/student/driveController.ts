// student drives: see drives with my eligibility and match
import { Response } from "express";
import { eq, and, inArray, desc } from "drizzle-orm";
import db from "../../db/index.js";
import {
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
  rounds,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { checkEligibility } from "../../lib/eligibility.js";
import { formatIst, timeLeft } from "../../lib/time.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// my profile in the shape the engine wants
async function myProfile(userId: string) {

  const rows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));

  const p = rows[0];

  const skillRows = await db
    .select()
    .from(studentSkills)
    .where(eq(studentSkills.studentId, userId));

  return {
    departmentId: p.departmentId,
    batchId: p.batchId,
    cgpa: p.cgpa === null ? null : Number(p.cgpa),
    activeBacklogs: p.activeBacklogs,
    tenthPercent: p.tenthPercent === null ? null : Number(p.tenthPercent),
    twelfthPercent: p.twelfthPercent === null ? null : Number(p.twelfthPercent),
    diplomaPercent: p.diplomaPercent === null ? null : Number(p.diplomaPercent),
    gapYears: p.gapYears,
    gender: p.gender,
    skillIds: skillRows.map((r) => r.skillId),
  };
}

// one drive with eligibility, match and can_apply
async function buildStudentDrive(
  drive: typeof drives.$inferSelect,
  profile: Awaited<ReturnType<typeof myProfile>>,
) {

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.id, drive.companyId));

  const deptRows = await db
    .select()
    .from(driveDepartments)
    .innerJoin(departments, eq(driveDepartments.departmentId, departments.id))
    .where(eq(driveDepartments.driveId, drive.id));

  const batchRows = await db
    .select()
    .from(driveBatches)
    .innerJoin(batches, eq(driveBatches.batchId, batches.id))
    .where(eq(driveBatches.driveId, drive.id));

  const skillRows = await db
    .select()
    .from(driveSkills)
    .innerJoin(skills, eq(driveSkills.skillId, skills.id))
    .where(eq(driveSkills.driveId, drive.id));

  const result = checkEligibility(profile, {
    minCgpa: drive.minCgpa === null ? null : Number(drive.minCgpa),
    maxBacklogs: drive.maxBacklogs,
    minTenthPercent:
      drive.minTenthPercent === null ? null : Number(drive.minTenthPercent),
    minTwelfthPercent:
      drive.minTwelfthPercent === null ? null : Number(drive.minTwelfthPercent),
    maxGapYears: drive.maxGapYears,
    genderCriterion: drive.genderCriterion,
    departmentIds: deptRows.map((r) => r.departments.id),
    batchIds: batchRows.map((r) => r.batches.id),
    skillIds: skillRows.map((r) => r.skills.id),
  });

  const roundRows = await db
    .select()
    .from(rounds)
    .where(eq(rounds.driveId, drive.id))
    .orderBy(rounds.createdAt);

  const deadlinePassed = drive.applyDeadline.getTime() < Date.now();
  const canApply =
    drive.status === "PUBLISHED" && result.eligible && !deadlinePassed;

  return {
    id: drive.id,
    company: { id: companyRows[0].id, name: companyRows[0].name },
    title: drive.title,
    role_title: drive.roleTitle,
    description: drive.description,
    location: drive.location,
    work_mode: drive.workMode,
    package_min_lpa:
      drive.packageMinLpa === null ? null : Number(drive.packageMinLpa),
    package_max_lpa:
      drive.packageMaxLpa === null ? null : Number(drive.packageMaxLpa),
    openings: drive.openings,
    status: drive.status,
    resume_required: drive.resumeRequired,
    apply_deadline: drive.applyDeadline,
    deadline_ist: formatIst(drive.applyDeadline),
    time_left: timeLeft(drive.applyDeadline),
    departments: deptRows.map((r) => ({
      id: r.departments.id,
      code: r.departments.code,
      name: r.departments.name,
    })),
    batches: batchRows.map((r) => ({ id: r.batches.id, name: r.batches.name })),
    skills: skillRows.map((r) => ({ id: r.skills.id, name: r.skills.name })),
    eligible: result.eligible,
    reasons: result.reasons,
    match: result.match,
    can_apply: canApply,
    rounds: roundRows.map((r) => ({
      id: r.id,
      name: r.name,
      scheduled_at_ist: r.scheduledAt ? formatIst(r.scheduledAt) : null,
    })),
  };
}

// published drives of my college with my eligibility
export async function listStudentDrives(req: AuthRequest, res: Response) {

  const profile = await myProfile(req.user!.sub);

  const rows = await db
    .select()
    .from(drives)
    .where(
      and(
        eq(drives.collegeId, req.user!.college_id!),
        inArray(drives.status, ["PUBLISHED", "CLOSED"]),
      ),
    )
    .orderBy(desc(drives.createdAt));

  if (rows.length === 0) {
    res.json({ data: [] });
    return;
  }

  // load everything for all drives in a few queries, not per drive
  const driveIds = rows.map((d) => d.id);

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.collegeId, req.user!.college_id!));

  const deptRows = await db
    .select()
    .from(driveDepartments)
    .innerJoin(departments, eq(driveDepartments.departmentId, departments.id))
    .where(inArray(driveDepartments.driveId, driveIds));

  const batchRows = await db
    .select()
    .from(driveBatches)
    .innerJoin(batches, eq(driveBatches.batchId, batches.id))
    .where(inArray(driveBatches.driveId, driveIds));

  const skillRows = await db
    .select()
    .from(driveSkills)
    .innerJoin(skills, eq(driveSkills.skillId, skills.id))
    .where(inArray(driveSkills.driveId, driveIds));

  const list = [];

  for (const drive of rows) {
    const company = companyRows.find((c) => c.id === drive.companyId);
    const myDepts = deptRows.filter((r) => r.drive_departments.driveId === drive.id);
    const myBatches = batchRows.filter((r) => r.drive_batches.driveId === drive.id);
    const mySkills = skillRows.filter((r) => r.drive_skills.driveId === drive.id);

    const result = checkEligibility(profile, {
      minCgpa: drive.minCgpa === null ? null : Number(drive.minCgpa),
      maxBacklogs: drive.maxBacklogs,
      minTenthPercent:
        drive.minTenthPercent === null ? null : Number(drive.minTenthPercent),
      minTwelfthPercent:
        drive.minTwelfthPercent === null ? null : Number(drive.minTwelfthPercent),
      maxGapYears: drive.maxGapYears,
      genderCriterion: drive.genderCriterion,
      departmentIds: myDepts.map((r) => r.departments.id),
      batchIds: myBatches.map((r) => r.batches.id),
      skillIds: mySkills.map((r) => r.skills.id),
    });

    const deadlinePassed = drive.applyDeadline.getTime() < Date.now();

    list.push({
      id: drive.id,
      company: { id: company!.id, name: company!.name },
      title: drive.title,
      role_title: drive.roleTitle,
      description: drive.description,
      location: drive.location,
      work_mode: drive.workMode,
      package_min_lpa:
        drive.packageMinLpa === null ? null : Number(drive.packageMinLpa),
      package_max_lpa:
        drive.packageMaxLpa === null ? null : Number(drive.packageMaxLpa),
      openings: drive.openings,
      status: drive.status,
      resume_required: drive.resumeRequired,
      apply_deadline: drive.applyDeadline,
      deadline_ist: formatIst(drive.applyDeadline),
      time_left: timeLeft(drive.applyDeadline),
      departments: myDepts.map((r) => ({
        id: r.departments.id,
        code: r.departments.code,
        name: r.departments.name,
      })),
      batches: myBatches.map((r) => ({ id: r.batches.id, name: r.batches.name })),
      skills: mySkills.map((r) => ({ id: r.skills.id, name: r.skills.name })),
      eligible: result.eligible,
      reasons: result.reasons,
      match: result.match,
      can_apply:
        drive.status === "PUBLISHED" && result.eligible && !deadlinePassed,
    });
  }

  res.json({ data: list });
}

// one drive in full
export async function getStudentDrive(req: AuthRequest, res: Response) {

  const id = req.params.id as string;

  if (!looksLikeUuid(id)) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const rows = await db
    .select()
    .from(drives)
    .where(
      and(eq(drives.id, id), eq(drives.collegeId, req.user!.college_id!)),
    );

  // drafts and cancelled drives are invisible to students
  if (
    rows.length === 0 ||
    rows[0].status === "DRAFT" ||
    rows[0].status === "CANCELLED"
  ) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const profile = await myProfile(req.user!.sub);
  res.json({ data: await buildStudentDrive(rows[0], profile) });
}
