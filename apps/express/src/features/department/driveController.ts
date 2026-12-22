// drives: dept runs all drives, company only its own, admin the college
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
  driveChangeLog,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { reevaluateDrive } from "../../lib/reevaluate.js";
import { AuthRequest } from "../../middleware/auth.js";
import { assertOwnDrive } from "../../lib/scope.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// find a drive in scope, or 404 (company: own drives only)
async function findDrive(req: AuthRequest, id: string) {

  const collegeId = req.user!.college_id!;

  if (!looksLikeUuid(id)) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const rows = await db
    .select()
    .from(drives)
    .where(and(eq(drives.id, id), eq(drives.collegeId, collegeId)));

  if (rows.length === 0) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  assertOwnDrive(req, rows[0]);
  return rows[0];
}

// check every id belongs to my college
async function checkIds(
  table: typeof departments | typeof batches | typeof skills,
  ids: string[],
  collegeId: string,
  code: string,
) {

  if (ids.length === 0) {
    return;
  }

  const rows = await db
    .select()
    .from(table)
    .where(and(eq(table.collegeId, collegeId), inArray(table.id, ids)));

  if (rows.length !== ids.length) {
    throw new AppError(404, code, "One or more ids not found");
  }
}

// full drive answers for many drives in 4 queries total (no per-drive loop)
async function buildDrives(rows: (typeof drives.$inferSelect)[]) {

  if (rows.length === 0) {
    return [];
  }

  const driveIds = rows.map((d) => d.id);
  const companyIds = [...new Set(rows.map((d) => d.companyId))];

  const [companyRows, deptRows, batchRows, skillRows] = await Promise.all([
    db.select().from(companies).where(inArray(companies.id, companyIds)),
    db
      .select()
      .from(driveDepartments)
      .innerJoin(departments, eq(driveDepartments.departmentId, departments.id))
      .where(inArray(driveDepartments.driveId, driveIds)),
    db
      .select()
      .from(driveBatches)
      .innerJoin(batches, eq(driveBatches.batchId, batches.id))
      .where(inArray(driveBatches.driveId, driveIds)),
    db
      .select()
      .from(driveSkills)
      .innerJoin(skills, eq(driveSkills.skillId, skills.id))
      .where(inArray(driveSkills.driveId, driveIds)),
  ]);

  const companyById = new Map(companyRows.map((c) => [c.id, c]));

  return rows.map((d) => driveAnswer(d, companyById.get(d.companyId)!, deptRows, batchRows, skillRows));
}

// one drive answer from already-fetched rows
function driveAnswer(
  d: typeof drives.$inferSelect,
  company: typeof companies.$inferSelect,
  deptRows: { drive_departments: typeof driveDepartments.$inferSelect; departments: typeof departments.$inferSelect }[],
  batchRows: { drive_batches: typeof driveBatches.$inferSelect; batches: typeof batches.$inferSelect }[],
  skillRows: { drive_skills: typeof driveSkills.$inferSelect; skills: typeof skills.$inferSelect }[],
) {

  return {
    id: d.id,
    company: { id: company.id, name: company.name },
    title: d.title,
    role_title: d.roleTitle,
    description: d.description,
    location: d.location,
    work_mode: d.workMode,
    package_min_lpa: d.packageMinLpa === null ? null : Number(d.packageMinLpa),
    package_max_lpa: d.packageMaxLpa === null ? null : Number(d.packageMaxLpa),
    openings: d.openings,
    apply_deadline: d.applyDeadline,
    status: d.status,
    resume_required: d.resumeRequired,
    min_cgpa: d.minCgpa === null ? null : Number(d.minCgpa),
    max_backlogs: d.maxBacklogs,
    min_tenth_percent:
      d.minTenthPercent === null ? null : Number(d.minTenthPercent),
    min_twelfth_percent:
      d.minTwelfthPercent === null ? null : Number(d.minTwelfthPercent),
    max_gap_years: d.maxGapYears,
    gender_criterion: d.genderCriterion,
    departments: deptRows
      .filter((r) => r.drive_departments.driveId === d.id)
      .map((r) => ({
        id: r.departments.id,
        code: r.departments.code,
        name: r.departments.name,
      })),
    batches: batchRows
      .filter((r) => r.drive_batches.driveId === d.id)
      .map((r) => ({
        id: r.batches.id,
        name: r.batches.name,
      })),
    skills: skillRows
      .filter((r) => r.drive_skills.driveId === d.id)
      .map((r) => ({ id: r.skills.id, name: r.skills.name })),
    published_at: d.publishedAt,
    created_at: d.createdAt,
  };
}

// full drive answer with departments, batches, skills
async function buildDrive(driveId: string) {

  const rows = await db
    .select()
    .from(drives)
    .where(eq(drives.id, driveId));

  const list = await buildDrives(rows);
  return list[0];
}

// write one change log row
async function logChange(
  driveId: string,
  changedBy: string,
  field: string,
  oldValue: string | null,
  newValue: string | null,
  reason: string | null,
) {

  await db.insert(driveChangeLog).values({
    driveId,
    changedBy,
    field,
    oldValue,
    newValue,
    reason,
  });
}

// create a drive in DRAFT
export async function createDrive(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const body = req.body;

  // company users always create for their own company, body cannot change it
  const companyId =
    req.user!.role === "COMPANY" ? req.user!.company_id! : body.company_id;

  const companyRows = await db
    .select()
    .from(companies)
    .where(
      and(eq(companies.id, companyId), eq(companies.collegeId, collegeId)),
    );

  if (companyRows.length === 0) {
    throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
  }

  await checkIds(departments, body.department_ids, collegeId, "DEPARTMENT_NOT_FOUND");
  await checkIds(batches, body.batch_ids, collegeId, "BATCH_NOT_FOUND");
  await checkIds(skills, body.skill_ids ?? [], collegeId, "SKILL_NOT_FOUND");

  const rows = await db
    .insert(drives)
    .values({
      collegeId,
      companyId,
      title: body.title,
      roleTitle: body.role_title,
      description: body.description ?? null,
      location: body.location ?? null,
      workMode: body.work_mode ?? "ONSITE",
      packageMinLpa: body.package_min_lpa?.toString() ?? null,
      packageMaxLpa: body.package_max_lpa?.toString() ?? null,
      openings: body.openings ?? null,
      applyDeadline: new Date(body.apply_deadline),
      resumeRequired: body.resume_required ?? true,
      minCgpa: body.min_cgpa?.toString() ?? null,
      maxBacklogs: body.max_backlogs ?? null,
      minTenthPercent: body.min_tenth_percent?.toString() ?? null,
      minTwelfthPercent: body.min_twelfth_percent?.toString() ?? null,
      maxGapYears: body.max_gap_years ?? null,
      genderCriterion: body.gender_criterion ?? null,
      createdBy: req.user!.sub,
    })
    .returning();

  const drive = rows[0];

  for (const departmentId of body.department_ids) {
    await db.insert(driveDepartments).values({ driveId: drive.id, departmentId });
  }

  for (const batchId of body.batch_ids) {
    await db.insert(driveBatches).values({ driveId: drive.id, batchId });
  }

  for (const skillId of body.skill_ids ?? []) {
    await db.insert(driveSkills).values({ driveId: drive.id, skillId });
  }

  res.status(201).json({ data: await buildDrive(drive.id) });
}

// list drives in scope (company sees only its own)
export async function listDrives(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(drives)
    .where(
      req.user!.role === "COMPANY"
        ? and(
            eq(drives.collegeId, req.user!.college_id!),
            eq(drives.companyId, req.user!.company_id!),
          )
        : eq(drives.collegeId, req.user!.college_id!),
    )
    .orderBy(desc(drives.createdAt));

  res.json({ data: await buildDrives(rows) });
}

// one drive in full
export async function getDrive(req: AuthRequest, res: Response) {

  const drive = await findDrive(req, req.params.id as string);
  res.json({ data: await buildDrive(drive.id) });
}

// edit a drive: deadline only extends, eligibility edits need a reason
export async function updateDrive(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const drive = await findDrive(req, req.params.id as string);
  const body = req.body;

  if (drive.status === "CLOSED" || drive.status === "CANCELLED") {
    throw new AppError(400, "DRIVE_NOT_EDITABLE", "This drive cannot be edited");
  }

  const changes: Record<string, unknown> = {};
  const logs: [string, string | null, string | null][] = [];

  // deadline can only move forward
  if (body.apply_deadline !== undefined) {
    const newDeadline = new Date(body.apply_deadline);

    if (newDeadline.getTime() < drive.applyDeadline.getTime()) {
      throw new AppError(
        400,
        "DEADLINE_CANNOT_SHRINK",
        "Deadline can only be extended",
      );
    }

    if (newDeadline.getTime() !== drive.applyDeadline.getTime()) {
      changes.applyDeadline = newDeadline;
      logs.push([
        "apply_deadline",
        drive.applyDeadline.toISOString(),
        newDeadline.toISOString(),
      ]);
    }
  }

  // eligibility fields: change on a published drive needs a reason
  const eligibility: [string, unknown, unknown, string][] = [
    ["min_cgpa", body.min_cgpa, drive.minCgpa, "minCgpa"],
    ["max_backlogs", body.max_backlogs, drive.maxBacklogs, "maxBacklogs"],
    ["min_tenth_percent", body.min_tenth_percent, drive.minTenthPercent, "minTenthPercent"],
    ["min_twelfth_percent", body.min_twelfth_percent, drive.minTwelfthPercent, "minTwelfthPercent"],
    ["max_gap_years", body.max_gap_years, drive.maxGapYears, "maxGapYears"],
    ["gender_criterion", body.gender_criterion, drive.genderCriterion, "genderCriterion"],
  ];

  let eligibilityChanged = false;

  for (const [field, newValue, oldValue, column] of eligibility) {
    if (newValue === undefined) {
      continue;
    }
    if (String(newValue) === String(oldValue)) {
      continue;
    }

    eligibilityChanged = true;
    changes[column] =
      typeof newValue === "number" && field.includes("percent") || field === "min_cgpa"
        ? String(newValue)
        : newValue;
    logs.push([field, oldValue === null ? null : String(oldValue), String(newValue)]);
  }

  if (body.department_ids !== undefined) {
    await checkIds(departments, body.department_ids, collegeId, "DEPARTMENT_NOT_FOUND");
    eligibilityChanged = true;
    logs.push(["department_ids", null, body.department_ids.join(",")]);
  }

  if (body.batch_ids !== undefined) {
    await checkIds(batches, body.batch_ids, collegeId, "BATCH_NOT_FOUND");
    eligibilityChanged = true;
    logs.push(["batch_ids", null, body.batch_ids.join(",")]);
  }

  if (body.skill_ids !== undefined) {
    await checkIds(skills, body.skill_ids, collegeId, "SKILL_NOT_FOUND");
    eligibilityChanged = true;
    logs.push(["skill_ids", null, body.skill_ids.join(",")]);
  }

  if (eligibilityChanged && drive.status === "PUBLISHED" && !body.reason) {
    throw new AppError(
      400,
      "REASON_REQUIRED",
      "Eligibility changes on a published drive need a reason",
    );
  }

  // plain fields
  if (body.title !== undefined) changes.title = body.title;
  if (body.role_title !== undefined) changes.roleTitle = body.role_title;
  if (body.description !== undefined) changes.description = body.description;
  if (body.location !== undefined) changes.location = body.location;
  if (body.work_mode !== undefined) changes.workMode = body.work_mode;
  if (body.package_min_lpa !== undefined) changes.packageMinLpa = String(body.package_min_lpa);
  if (body.package_max_lpa !== undefined) changes.packageMaxLpa = String(body.package_max_lpa);
  if (body.openings !== undefined) changes.openings = body.openings;
  if (body.resume_required !== undefined) changes.resumeRequired = body.resume_required;

  changes.updatedAt = new Date();

  await db
    .update(drives)
    .set(changes)
    .where(eq(drives.id, drive.id));

  // replace join rows when new lists came in
  if (body.department_ids !== undefined) {
    await db
      .delete(driveDepartments)
      .where(eq(driveDepartments.driveId, drive.id));
    for (const departmentId of body.department_ids) {
      await db.insert(driveDepartments).values({ driveId: drive.id, departmentId });
    }
  }

  if (body.batch_ids !== undefined) {
    await db.delete(driveBatches).where(eq(driveBatches.driveId, drive.id));
    for (const batchId of body.batch_ids) {
      await db.insert(driveBatches).values({ driveId: drive.id, batchId });
    }
  }

  if (body.skill_ids !== undefined) {
    await db.delete(driveSkills).where(eq(driveSkills.driveId, drive.id));
    for (const skillId of body.skill_ids) {
      await db.insert(driveSkills).values({ driveId: drive.id, skillId });
    }
  }

  // log deadline and eligibility changes
  for (const [field, oldValue, newValue] of logs) {
    await logChange(drive.id, req.user!.sub, field, oldValue, newValue, body.reason ?? null);
  }

  // eligibility changed: re-check existing applications, flag only
  if (eligibilityChanged && drive.status === "PUBLISHED") {
    const freshRows = await db
      .select()
      .from(drives)
      .where(eq(drives.id, drive.id));
    await reevaluateDrive(freshRows[0]);
  }

  res.json({ data: await buildDrive(drive.id) });
}

// publish a draft drive
export async function publishDrive(req: AuthRequest, res: Response) {

  const drive = await findDrive(req, req.params.id as string);

  if (drive.status !== "DRAFT") {
    throw new AppError(400, "INVALID_STATUS", "Only a draft drive can be published");
  }

  if (drive.applyDeadline.getTime() < Date.now()) {
    throw new AppError(400, "DEADLINE_PASSED", "Deadline already passed, extend it first");
  }

  await db
    .update(drives)
    .set({ status: "PUBLISHED", publishedAt: new Date(), updatedAt: new Date() })
    .where(eq(drives.id, drive.id));

  await logChange(drive.id, req.user!.sub, "status", "DRAFT", "PUBLISHED", null);

  res.json({ data: await buildDrive(drive.id) });
}

// close a published drive early
export async function closeDrive(req: AuthRequest, res: Response) {

  const drive = await findDrive(req, req.params.id as string);

  if (drive.status !== "PUBLISHED") {
    throw new AppError(400, "INVALID_STATUS", "Only a published drive can be closed");
  }

  await db
    .update(drives)
    .set({ status: "CLOSED", updatedAt: new Date() })
    .where(eq(drives.id, drive.id));

  await logChange(drive.id, req.user!.sub, "status", "PUBLISHED", "CLOSED", null);

  res.json({ data: await buildDrive(drive.id) });
}

// cancel a drive with a reason
export async function cancelDrive(req: AuthRequest, res: Response) {

  const drive = await findDrive(req, req.params.id as string);

  if (drive.status === "CANCELLED" || drive.status === "CLOSED") {
    throw new AppError(400, "INVALID_STATUS", "This drive is already finished");
  }

  await db
    .update(drives)
    .set({ status: "CANCELLED", updatedAt: new Date() })
    .where(eq(drives.id, drive.id));

  await logChange(drive.id, req.user!.sub, "status", drive.status, "CANCELLED", req.body.reason);

  res.json({ data: await buildDrive(drive.id) });
}

// clone a drive as a fresh draft
export async function cloneDrive(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const drive = await findDrive(req, req.params.id as string);

  const rows = await db
    .insert(drives)
    .values({
      collegeId,
      companyId: drive.companyId,
      title: `${drive.title} (copy)`,
      roleTitle: drive.roleTitle,
      description: drive.description,
      location: drive.location,
      workMode: drive.workMode,
      packageMinLpa: drive.packageMinLpa,
      packageMaxLpa: drive.packageMaxLpa,
      openings: drive.openings,
      applyDeadline: drive.applyDeadline,
      resumeRequired: drive.resumeRequired,
      minCgpa: drive.minCgpa,
      maxBacklogs: drive.maxBacklogs,
      minTenthPercent: drive.minTenthPercent,
      minTwelfthPercent: drive.minTwelfthPercent,
      maxGapYears: drive.maxGapYears,
      genderCriterion: drive.genderCriterion,
      createdBy: req.user!.sub,
    })
    .returning();

  const copy = rows[0];

  const deptRows = await db
    .select()
    .from(driveDepartments)
    .where(eq(driveDepartments.driveId, drive.id));
  for (const r of deptRows) {
    await db.insert(driveDepartments).values({ driveId: copy.id, departmentId: r.departmentId });
  }

  const batchRows = await db
    .select()
    .from(driveBatches)
    .where(eq(driveBatches.driveId, drive.id));
  for (const r of batchRows) {
    await db.insert(driveBatches).values({ driveId: copy.id, batchId: r.batchId });
  }

  const skillRows = await db
    .select()
    .from(driveSkills)
    .where(eq(driveSkills.driveId, drive.id));
  for (const r of skillRows) {
    await db.insert(driveSkills).values({ driveId: copy.id, skillId: r.skillId });
  }

  res.status(201).json({ data: await buildDrive(copy.id) });
}
