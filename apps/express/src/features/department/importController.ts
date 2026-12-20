// bulk import: upload a file, preview every row, confirm later
// step 5.1 is preview only — nothing is created yet
import { Response } from "express";
import { eq, and } from "drizzle-orm";
import db from "../../db/index.js";
import {
  users,
  departments,
  batches,
  skills,
  studentProfiles,
  importJobs,
  importJobRows,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { parseStudentFile } from "../../lib/importParse.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// check one number field: blank is ok, bad value is an error message
function numberProblem(
  value: string | undefined,
  label: string,
  min: number,
  max: number,
) {
  if (!value) return null;
  const num = Number(value);
  if (Number.isNaN(num)) return `${label} is not a number`;
  if (num < min || num > max) return `${label} must be between ${min} and ${max}`;
  return null;
}

// upload a students file and preview every row
export async function previewStudentsImport(req: AuthRequest, res: Response) {

  if (!req.file) {
    throw new AppError(400, "VALIDATION_ERROR", "Upload a CSV or XLSX file");
  }

  const fileName = req.file.originalname.toLowerCase();
  if (!fileName.endsWith(".csv") && !fileName.endsWith(".xlsx")) {
    throw new AppError(400, "VALIDATION_ERROR", "Only CSV or XLSX files work");
  }

  const parsed = await parseStudentFile(req.file.buffer, fileName);

  if (parsed.missingColumns.length > 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      `Missing columns: ${parsed.missingColumns.join(", ")}`,
    );
  }

  if (parsed.rows.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "The file has no data rows");
  }

  const collegeId = req.user!.college_id!;

  // college data we match against
  const departmentRows = await db
    .select()
    .from(departments)
    .where(eq(departments.collegeId, collegeId));

  const batchRows = await db
    .select()
    .from(batches)
    .where(eq(batches.collegeId, collegeId));

  const skillRows = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, collegeId));

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.collegeId, collegeId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.collegeId, collegeId));

  const existingEmails = new Set(userRows.map((u) => u.email.toLowerCase()));
  const existingRolls = new Set(
    profileRows.map((p) => (p.rollNumber ?? "").toLowerCase()),
  );

  // save the job first
  const jobRows = await db
    .insert(importJobs)
    .values({
      collegeId,
      type: "STUDENTS",
      fileName: req.file.originalname,
      createdBy: req.user!.sub,
    })
    .returning();

  const job = jobRows[0];

  const seenEmails = new Set<string>();
  const seenRolls = new Set<string>();
  const resultRows: {
    row_number: number;
    status: string;
    message: string | null;
    data: Record<string, string>;
  }[] = [];

  let rowNumber = 1;

  for (const row of parsed.rows) {
    rowNumber += 1;

    const problems: string[] = [];
    let status = "VALID";

    const email = (row.email ?? "").toLowerCase();
    const roll = (row.roll_number ?? "").toLowerCase();

    if (!row.full_name) problems.push("Name is missing");

    if (!email) {
      problems.push("Email is missing");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      problems.push("Email looks wrong");
    }

    if (!roll) problems.push("Roll number is missing");

    // department must exist in this college (code or name)
    const department = departmentRows.find(
      (d) =>
        d.code.toLowerCase() === (row.department ?? "").toLowerCase() ||
        d.name.toLowerCase() === (row.department ?? "").toLowerCase(),
    );
    if (!department) problems.push(`Department not found: ${row.department}`);

    // batch must exist in this college (by name)
    const batch = batchRows.find(
      (b) => b.name.toLowerCase() === (row.batch ?? "").toLowerCase(),
    );
    if (!batch) problems.push(`Batch not found: ${row.batch}`);

    const cgpaProblem = numberProblem(row.cgpa, "CGPA", 0, 10);
    if (cgpaProblem) problems.push(cgpaProblem);

    const tenthProblem = numberProblem(row.tenth_percent, "10th percent", 0, 100);
    if (tenthProblem) problems.push(tenthProblem);

    const twelfthProblem = numberProblem(row.twelfth_percent, "12th percent", 0, 100);
    if (twelfthProblem) problems.push(twelfthProblem);

    const backlogProblem = numberProblem(row.backlogs, "Backlogs", 0, 50);
    if (backlogProblem) problems.push(backlogProblem);

    const gapProblem = numberProblem(row.gap_years, "Gap years", 0, 20);
    if (gapProblem) problems.push(gapProblem);

    // unknown skills are a warning, not an error
    let warning = "";
    if (row.skills) {
      const names = row.skills
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const unknown = names.filter(
        (name) =>
          !skillRows.some((s) => s.name.toLowerCase() === name.toLowerCase()),
      );
      if (unknown.length > 0) {
        warning = `Unknown skills will be skipped: ${unknown.join(", ")}`;
      }
    }

    // duplicates: same email or roll twice, in file or already in college
    if (problems.length === 0) {
      if (seenEmails.has(email) || existingEmails.has(email)) {
        status = "DUPLICATE";
        problems.push("Email already exists");
      } else if (seenRolls.has(roll) || existingRolls.has(roll)) {
        status = "DUPLICATE";
        problems.push("Roll number already exists");
      }
    }

    if (status === "VALID" && problems.length > 0) {
      status = "ERROR";
    }

    seenEmails.add(email);
    seenRolls.add(roll);

    const messageParts = [...problems];
    if (warning) messageParts.push(warning);

    resultRows.push({
      row_number: rowNumber,
      status,
      message: messageParts.length > 0 ? messageParts.join("; ") : null,
      data: row,
    });
  }

  // save every row result
  for (const r of resultRows) {
    await db.insert(importJobRows).values({
      jobId: job.id,
      rowNumber: r.row_number,
      data: r.data,
      status: r.status,
      message: r.message,
    });
  }

  res.status(201).json({
    data: {
      id: job.id,
      type: job.type,
      status: job.status,
      counts: {
        total: resultRows.length,
        valid: resultRows.filter((r) => r.status === "VALID").length,
        duplicate: resultRows.filter((r) => r.status === "DUPLICATE").length,
        error: resultRows.filter((r) => r.status === "ERROR").length,
      },
      rows: resultRows,
    },
  });
}

// one import job with its rows (own college only)
export async function getImportJob(req: AuthRequest, res: Response) {

  const jobId = req.params.id as string;

  if (!looksLikeUuid(jobId)) {
    throw new AppError(404, "NOT_FOUND", "Import job not found");
  }

  const jobRows = await db
    .select()
    .from(importJobs)
    .where(
      and(
        eq(importJobs.id, jobId),
        eq(importJobs.collegeId, req.user!.college_id!),
      ),
    );

  if (jobRows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Import job not found");
  }

  const job = jobRows[0];

  const rows = await db
    .select()
    .from(importJobRows)
    .where(eq(importJobRows.jobId, job.id));

  res.json({
    data: {
      id: job.id,
      type: job.type,
      status: job.status,
      file_name: job.fileName,
      counts: {
        total: rows.length,
        valid: rows.filter((r) => r.status === "VALID").length,
        duplicate: rows.filter((r) => r.status === "DUPLICATE").length,
        error: rows.filter((r) => r.status === "ERROR").length,
        imported: rows.filter((r) => r.status === "IMPORTED").length,
      },
      rows: rows.map((r) => ({
        row_number: r.rowNumber,
        status: r.status,
        message: r.message,
        data: r.data,
      })),
    },
  });
}
