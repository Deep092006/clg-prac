// bulk import: upload a file, preview every row, confirm later
// step 5.1 is preview only — nothing is created yet
import { Response } from "express";
import bcrypt from "bcryptjs";
import { eq, and } from "drizzle-orm";
import db from "../../db/index.js";
import {
  users,
  departments,
  batches,
  skills,
  studentProfiles,
  studentSkills,
  profileFieldVerifications,
  importJobs,
  importJobRows,
  drives,
  applications,
  rounds,
  roundResults,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import {
  parseFileRaw,
  suggestMapping,
  suggestRoundMapping,
  applyMapping,
  requiredStudentColumns,
} from "../../lib/importParse.js";
import { applyRoundResult } from "../../lib/applicationFlow.js";
import { audit } from "../../lib/audit.js";
import { saveFile, readFile, deleteFile } from "../../lib/storage.js";
import { sendWelcomeEmail } from "../../lib/mailer.js";
import { assertOwnDrive, assertCanSeeApplication } from "../../lib/scope.js";
import { consentedStudentIds } from "../../lib/consents.js";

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

  const raw = await parseFileRaw(req.file.buffer, fileName);

  // dept can send a manual column mapping; otherwise we guess from aliases
  let mapping: Record<string, string>;
  if (req.body.mapping) {
    try {
      mapping = JSON.parse(req.body.mapping);
    } catch {
      throw new AppError(400, "VALIDATION_ERROR", "Column mapping looks wrong");
    }
  } else {
    mapping = suggestMapping(raw.headers).mapping;
  }

  const missing = requiredStudentColumns.filter((f) => !mapping[f]);
  if (missing.length > 0) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      `Missing columns: ${missing.join(", ")}`,
    );
  }

  const parsedRows = applyMapping(raw, mapping);

  if (parsedRows.length === 0) {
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

  for (const row of parsedRows) {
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
  await assertCompanyJob(req, job);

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

// temp password: readable random, 10 chars
function makeTempPassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let password = "";
  for (let i = 0; i < 10; i++) {
    password += chars[Math.floor(Math.random() * chars.length)];
  }
  return password;
}

// text -> number or null (blank stays null)
function toNumber(value: string | undefined) {
  if (!value) return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}

// load a job of this college or 404
async function findJob(jobId: string, collegeId: string) {

  if (!looksLikeUuid(jobId)) {
    throw new AppError(404, "NOT_FOUND", "Import job not found");
  }

  const jobRows = await db
    .select()
    .from(importJobs)
    .where(
      and(eq(importJobs.id, jobId), eq(importJobs.collegeId, collegeId)),
    );

  if (jobRows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Import job not found");
  }

  return jobRows[0];
}

// confirm: create students from the VALID rows
export async function confirmStudentsImport(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const job = await findJob(req.params.id as string, collegeId);
  await assertCompanyJob(req, job);

  if (job.type === "ROUND_RESULTS") {
    return confirmRoundResults(req, res, job);
  }

  if (job.status === "CONFIRMED") {
    throw new AppError(400, "ALREADY_CONFIRMED", "This import is already confirmed");
  }

  const rows = await db
    .select()
    .from(importJobRows)
    .where(eq(importJobRows.jobId, job.id));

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

  const credentials: { roll: string; email: string; password: string }[] = [];
  let imported = 0;
  let failed = 0;

  for (const row of rows) {
    if (row.status !== "VALID") continue;

    const data = row.data as Record<string, string>;

    try {

      const department = departmentRows.find(
        (d) =>
          d.code.toLowerCase() === (data.department ?? "").toLowerCase() ||
          d.name.toLowerCase() === (data.department ?? "").toLowerCase(),
      );

      const batch = batchRows.find(
        (b) => b.name.toLowerCase() === (data.batch ?? "").toLowerCase(),
      );

      const tempPassword = makeTempPassword();
      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);

      // the student account (email counts as verified: dept imported it)
      const userRows = await db
        .insert(users)
        .values({
          collegeId,
          email: data.email.toLowerCase(),
          passwordHash: await bcrypt.hash(tempPassword, 10),
          fullName: data.full_name,
          role: "STUDENT",
          status: "ACTIVE",
          emailVerifiedAt: new Date(),
          mustChangePassword: true,
          tempPasswordExpiresAt: expiresAt,
        })
        .returning();

      const user = userRows[0];

      // profile with the imported values
      await db.insert(studentProfiles).values({
        userId: user.id,
        collegeId,
        rollNumber: data.roll_number,
        phone: data.phone || null,
        departmentId: department ? department.id : null,
        batchId: batch ? batch.id : null,
        cgpa: toNumber(data.cgpa)?.toString() ?? null,
        activeBacklogs: toNumber(data.backlogs),
        gapYears: toNumber(data.gap_years),
      });

      // academics from dept import count as verified
      const academicFields: { key: string; value: string | undefined }[] = [
        { key: "CGPA", value: data.cgpa },
        { key: "ACTIVE_BACKLOGS", value: data.backlogs },
        { key: "GAP_YEARS", value: data.gap_years },
      ];

      for (const field of academicFields) {
        if (!field.value) continue;
        await db.insert(profileFieldVerifications).values({
          collegeId,
          studentId: user.id,
          fieldKey: field.key,
          status: "VERIFIED",
          reviewedBy: req.user!.sub,
          reviewedAt: new Date(),
        });
      }

      // skills by name, unknown ones were already warned in preview
      if (data.skills) {
        const names = data.skills
          .split(/[;,]/)
          .map((s) => s.trim())
          .filter(Boolean);

        for (const name of names) {
          const skill = skillRows.find(
            (s) => s.name.toLowerCase() === name.toLowerCase(),
          );
          if (skill) {
            await db.insert(studentSkills).values({
              collegeId,
              studentId: user.id,
              skillId: skill.id,
            });
          }
        }
      }

      await db
        .update(importJobRows)
        .set({ status: "IMPORTED", createdUserId: user.id })
        .where(eq(importJobRows.id, row.id));

      credentials.push({
        roll: data.roll_number,
        email: data.email.toLowerCase(),
        password: tempPassword,
      });

      // mail is best effort here, the credentials csv is the backup
      try {
        await sendWelcomeEmail(data.email.toLowerCase(), tempPassword);
      } catch {
        console.error(`[mail] welcome failed for ${data.email.toLowerCase()}`);
      }

      imported += 1;

    } catch (err) {

      // one bad row should not stop the rest
      failed += 1;
      await db
        .update(importJobRows)
        .set({
          status: "ERROR",
          message: "Could not import this row (maybe a duplicate)",
        })
        .where(eq(importJobRows.id, row.id));
    }
  }

  // credentials csv: saved once, downloaded once, then deleted
  let credentialsFile: string | null = null;
  if (credentials.length > 0) {
    const csvLines = ["roll_number,email,temp_password"];
    for (const c of credentials) {
      csvLines.push(`${c.roll},${c.email},${c.password}`);
    }
    credentialsFile = await saveFile(
      Buffer.from(csvLines.join("\n"), "utf8"),
      "import-credentials.csv",
    );
  }

  await db
    .update(importJobs)
    .set({
      status: "CONFIRMED",
      confirmedAt: new Date(),
      credentialsFile,
    })
    .where(eq(importJobs.id, job.id));

  await audit(collegeId, req.user!.sub, "IMPORT_CONFIRMED", "import_job", job.id, {
    imported,
    failed,
  });

  res.json({
    data: {
      id: job.id,
      status: "CONFIRMED",
      imported,
      failed,
      credentials_available: credentialsFile !== null,
    },
  });
}

// one-time credentials csv download (dept only, audit logged)
export async function downloadCredentials(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const job = await findJob(req.params.id as string, collegeId);

  if (job.status !== "CONFIRMED" || !job.credentialsFile) {
    throw new AppError(400, "VALIDATION_ERROR", "No credentials for this import");
  }

  if (job.credentialsDownloadedAt) {
    throw new AppError(
      410,
      "ALREADY_DOWNLOADED",
      "Credentials were already downloaded once",
    );
  }

  let csv: Buffer;
  try {
    csv = await readFile(job.credentialsFile);
  } catch {
    throw new AppError(410, "ALREADY_DOWNLOADED", "Credentials file is gone");
  }

  await db
    .update(importJobs)
    .set({ credentialsDownloadedAt: new Date() })
    .where(eq(importJobs.id, job.id));

  await deleteFile(job.credentialsFile);

  await audit(
    collegeId,
    req.user!.sub,
    "IMPORT_CREDENTIALS_DOWNLOADED",
    "import_job",
    job.id,
  );

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="import-credentials.csv"',
  );
  res.send(csv);
}

// read a file's headers so the dept can map columns by hand
export async function parseStudentsFile(req: AuthRequest, res: Response) {

  if (!req.file) {
    throw new AppError(400, "VALIDATION_ERROR", "Upload a CSV or XLSX file");
  }

  const fileName = req.file.originalname.toLowerCase();
  if (!fileName.endsWith(".csv") && !fileName.endsWith(".xlsx")) {
    throw new AppError(400, "VALIDATION_ERROR", "Only CSV or XLSX files work");
  }

  const raw = await parseFileRaw(req.file.buffer, fileName);
  const suggested = suggestMapping(raw.headers);

  // first data row, so the mapping screen can show example values
  const sample: Record<string, string> = {};
  raw.headers.forEach((header, index) => {
    sample[header] = raw.rows[0]?.[index] ?? "";
  });

  res.json({
    data: {
      headers: raw.headers.filter(Boolean),
      suggested_mapping: suggested.mapping,
      missing_required: suggested.missing,
      total_rows: raw.rows.length,
      sample,
    },
  });
}

// load a round in scope or 404 (company: own drives only)
async function findRound(req: AuthRequest, roundId: string) {

  const collegeId = req.user!.college_id!;

  if (!looksLikeUuid(roundId)) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  const roundRows = await db
    .select()
    .from(rounds)
    .innerJoin(drives, eq(rounds.driveId, drives.id))
    .where(and(eq(rounds.id, roundId), eq(drives.collegeId, collegeId)));

  if (roundRows.length === 0) {
    throw new AppError(404, "ROUND_NOT_FOUND", "Round not found");
  }

  assertOwnDrive(req, roundRows[0].drives);
  return roundRows[0].rounds;
}

// company may only touch round-result jobs of its own drives
async function assertCompanyJob(
  req: AuthRequest,
  job: typeof importJobs.$inferSelect,
) {

  if (req.user!.role !== "COMPANY") {
    return;
  }

  if (job.type !== "ROUND_RESULTS" || !job.roundId) {
    throw new AppError(404, "NOT_FOUND", "Import job not found");
  }

  await findRound(req, job.roundId);
}

// PASS / Passed / cleared -> PASS, FAIL / failed -> FAIL, ABSENT stays
function normaliseResult(value: string | undefined) {
  const text = (value ?? "").trim().toUpperCase();
  if (text === "PASS" || text === "PASSED" || text === "CLEARED") return "PASS";
  if (text === "FAIL" || text === "FAILED") return "FAIL";
  if (text === "ABSENT") return "ABSENT";
  return null;
}

// read a round results file's headers for the mapping screen
export async function parseRoundResultsFile(req: AuthRequest, res: Response) {

  await findRound(req, req.params.roundId as string);

  if (!req.file) {
    throw new AppError(400, "VALIDATION_ERROR", "Upload a CSV or XLSX file");
  }

  const fileName = req.file.originalname.toLowerCase();
  if (!fileName.endsWith(".csv") && !fileName.endsWith(".xlsx")) {
    throw new AppError(400, "VALIDATION_ERROR", "Only CSV or XLSX files work");
  }

  const raw = await parseFileRaw(req.file.buffer, fileName);
  const suggested = suggestRoundMapping(raw.headers);

  const sample: Record<string, string> = {};
  raw.headers.forEach((header, index) => {
    sample[header] = raw.rows[0]?.[index] ?? "";
  });

  res.json({
    data: {
      headers: raw.headers.filter(Boolean),
      suggested_mapping: suggested.mapping,
      missing_required: suggested.missing,
      total_rows: raw.rows.length,
      sample,
    },
  });
}

// upload round results and preview every row
export async function previewRoundResults(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const round = await findRound(req, req.params.roundId as string);

  if (!req.file) {
    throw new AppError(400, "VALIDATION_ERROR", "Upload a CSV or XLSX file");
  }

  const fileName = req.file.originalname.toLowerCase();
  if (!fileName.endsWith(".csv") && !fileName.endsWith(".xlsx")) {
    throw new AppError(400, "VALIDATION_ERROR", "Only CSV or XLSX files work");
  }

  const raw = await parseFileRaw(req.file.buffer, fileName);

  let mapping: Record<string, string>;
  if (req.body.mapping) {
    try {
      mapping = JSON.parse(req.body.mapping);
    } catch {
      throw new AppError(400, "VALIDATION_ERROR", "Column mapping looks wrong");
    }
  } else {
    mapping = suggestRoundMapping(raw.headers).mapping;
  }

  if (!mapping.result || (!mapping.roll_number && !mapping.email)) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Missing columns: result and roll_number (or email)",
    );
  }

  const parsedRows = applyMapping(raw, mapping);

  if (parsedRows.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "The file has no data rows");
  }

  // drive applications with student roll + email for matching
  const appRows = await db
    .select()
    .from(applications)
    .where(eq(applications.driveId, round.driveId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.collegeId, collegeId));

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.collegeId, collegeId));

  const existingResults = await db
    .select()
    .from(roundResults)
    .where(eq(roundResults.roundId, round.id));

  const rollToUser = new Map<string, string>();
  for (const p of profileRows) {
    if (p.rollNumber) rollToUser.set(p.rollNumber.toLowerCase(), p.userId);
  }
  const emailToUser = new Map<string, string>();
  for (const u of userRows) {
    emailToUser.set(u.email.toLowerCase(), u.id);
  }
  // company import matches only consented, non-withdrawn applications
  let matchableApps = appRows;

  if (req.user!.role === "COMPANY") {
    const consented = await consentedStudentIds(round.driveId, collegeId);
    matchableApps = appRows.filter(
      (a) =>
        a.status !== "WITHDRAWN" &&
        (consented === null || consented.has(a.studentId)),
    );
  }

  const appByStudent = new Map<string, (typeof appRows)[0]>();
  for (const a of matchableApps) {
    appByStudent.set(a.studentId, a);
  }
  const resultByApp = new Map<string, string>();
  for (const r of existingResults) {
    resultByApp.set(r.applicationId, r.result);
  }

  const jobRows = await db
    .insert(importJobs)
    .values({
      collegeId,
      type: "ROUND_RESULTS",
      roundId: round.id,
      fileName: req.file.originalname,
      createdBy: req.user!.sub,
    })
    .returning();

  const job = jobRows[0];

  const seenStudents = new Set<string>();
  const resultRows: {
    row_number: number;
    status: string;
    message: string | null;
    data: Record<string, string>;
  }[] = [];

  let rowNumber = 1;

  for (const row of parsedRows) {
    rowNumber += 1;

    const problems: string[] = [];
    let status = "VALID";
    let message = "";

    const roll = (row.roll_number ?? "").toLowerCase();
    const email = (row.email ?? "").toLowerCase();

    let studentId: string | undefined;
    if (roll) studentId = rollToUser.get(roll);
    if (!studentId && email) studentId = emailToUser.get(email);

    if (!roll && !email) {
      problems.push("Roll number or email is missing");
    } else if (!studentId) {
      problems.push("Student not found");
    }

    const app = studentId ? appByStudent.get(studentId) : undefined;
    if (studentId && !app) {
      problems.push("No application for this drive");
    }

    const result = normaliseResult(row.result);
    if (!result) {
      problems.push("Result must be PASS, FAIL or ABSENT");
    }

    const scoreProblem = numberProblem(row.score, "Score", 0, 1000);
    if (scoreProblem) problems.push(scoreProblem);

    if (problems.length === 0 && app && result) {

      const existing = resultByApp.get(app.id);

      if (seenStudents.has(app.id)) {
        status = "DUPLICATE";
        problems.push("Student appears twice in the file");
      } else if (existing === result) {
        status = "DUPLICATE";
        problems.push("Result already marked");
      } else if (app.status !== "SHORTLISTED" && app.status !== "IN_ROUNDS") {
        problems.push(
          `Application is ${app.status} — only shortlisted students get results`,
        );
      } else if (existing) {
        message = `Will change ${existing} to ${result}`;
      }
    }

    if (status === "VALID" && problems.length > 0) {
      status = "ERROR";
    }

    if (app) seenStudents.add(app.id);

    const messageParts = [...problems];
    if (message) messageParts.push(message);

    resultRows.push({
      row_number: rowNumber,
      status,
      message: messageParts.length > 0 ? messageParts.join("; ") : null,
      data: {
        ...row,
        result: result ?? row.result ?? "",
        application_id: app ? app.id : "",
      },
    });
  }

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

// confirm: apply the valid round results
async function confirmRoundResults(
  req: AuthRequest,
  res: Response,
  job: typeof importJobs.$inferSelect,
) {

  const collegeId = req.user!.college_id!;

  if (job.status === "CONFIRMED") {
    throw new AppError(400, "ALREADY_CONFIRMED", "This import is already confirmed");
  }

  const round = await findRound(req, job.roundId!);

  const rows = await db
    .select()
    .from(importJobRows)
    .where(eq(importJobRows.jobId, job.id));

  let imported = 0;
  let failed = 0;

  for (const row of rows) {
    if (row.status !== "VALID") continue;

    const data = row.data as Record<string, string>;

    try {

      const appRows = await db
        .select()
        .from(applications)
        .where(eq(applications.id, data.application_id));

      const app = appRows[0];

      if (!app || (app.status !== "SHORTLISTED" && app.status !== "IN_ROUNDS")) {
        throw new Error("status changed");
      }

      await assertCanSeeApplication(req, app);

      await applyRoundResult(
        round,
        app,
        data.result,
        data.score ? String(Number(data.score)) : null,
        data.note || null,
        req.user!.sub,
        collegeId,
      );

      await db
        .update(importJobRows)
        .set({ status: "IMPORTED" })
        .where(eq(importJobRows.id, row.id));

      imported += 1;

    } catch (err) {

      failed += 1;
      await db
        .update(importJobRows)
        .set({
          status: "ERROR",
          message: "Could not apply this result (application status changed)",
        })
        .where(eq(importJobRows.id, row.id));
    }
  }

  await db
    .update(importJobs)
    .set({ status: "CONFIRMED", confirmedAt: new Date() })
    .where(eq(importJobs.id, job.id));

  await audit(collegeId, req.user!.sub, "IMPORT_CONFIRMED", "import_job", job.id, {
    imported,
    failed,
    round: round.name,
  });

  res.json({
    data: {
      id: job.id,
      status: "CONFIRMED",
      imported,
      failed,
      credentials_available: false,
    },
  });
}
