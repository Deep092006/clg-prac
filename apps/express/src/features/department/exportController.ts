// exports and department dashboard
import { Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import ExcelJS from "exceljs";
import { ZipArchive } from "archiver";
import db from "../../db/index.js";
import {
  users,
  drives,
  companies,
  applications,
  files,
  rounds,
  offers,
  auditLogs,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { readFile } from "../../lib/storage.js";
import { formatIst } from "../../lib/time.js";
import { consentedStudentIds } from "../../lib/consents.js";
import { assertOwnDrive } from "../../lib/scope.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// drive of my college or 404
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

// applicants as an excel sheet, withdrawn students excluded
export async function exportApplicants(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);

  const rows = await db
    .select()
    .from(applications)
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.driveId, drive.id))
    .orderBy(applications.appliedAt);

  // exports leave the college, so consent gates them like company views
  const consented = await consentedStudentIds(drive.id, drive.collegeId);

  const visible = rows.filter(
    (r) =>
      r.applications.status !== "WITHDRAWN" &&
      (consented === null || consented.has(r.applications.studentId)),
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Applicants");

  sheet.columns = [
    { header: "Name", width: 25 },
    { header: "Email", width: 30 },
    { header: "Roll", width: 15 },
    { header: "Department", width: 15 },
    { header: "Batch", width: 12 },
    { header: "CGPA", width: 10 },
    { header: "Backlogs", width: 10 },
    { header: "10th %", width: 10 },
    { header: "12th %", width: 10 },
    { header: "Skills", width: 40 },
    { header: "Status", width: 15 },
    { header: "Applied At", width: 22 },
  ];

  for (const r of visible) {
    const s = r.applications.profileSnapshot as {
      roll_number: string | null;
      department: { code: string } | null;
      batch: { name: string } | null;
      cgpa: number | null;
      active_backlogs: number | null;
      tenth_percent: number | null;
      twelfth_percent: number | null;
      skills: string[];
    };

    sheet.addRow([
      r.users.fullName,
      r.users.email,
      s.roll_number,
      s.department?.code ?? "",
      s.batch?.name ?? "",
      s.cgpa,
      s.active_backlogs,
      s.tenth_percent,
      s.twelfth_percent,
      s.skills.join(", "),
      r.applications.status,
      formatIst(r.applications.appliedAt),
    ]);
  }

  await audit(req.user!.college_id!, req.user!.sub, "EXPORT_APPLICANTS", "DRIVE", drive.id, {
    rows: visible.length,
  });

  const buffer = await workbook.xlsx.writeBuffer();

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="applicants-${drive.id}.xlsx"`,
  );
  res.send(Buffer.from(buffer));
}

// resumes as a zip, frozen resume first choice
export async function exportResumes(req: AuthRequest, res: Response) {

  const drive = await myDrive(req, req.params.id as string);

  const rows = await db
    .select()
    .from(applications)
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.driveId, drive.id));

  // exports leave the college, so consent gates them like company views
  const consented = await consentedStudentIds(drive.id, drive.collegeId);

  const visible = rows.filter(
    (r) =>
      r.applications.status !== "WITHDRAWN" &&
      (consented === null || consented.has(r.applications.studentId)),
  );

  await audit(req.user!.college_id!, req.user!.sub, "EXPORT_RESUMES", "DRIVE", drive.id, {
    rows: visible.length,
  });

  res.setHeader("Content-Type", "application/zip");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="resumes-${drive.id}.zip"`,
  );

  const zip = new ZipArchive();
  zip.pipe(res);

  for (const r of visible) {
    const fileId =
      r.applications.frozenResumeFileId ?? r.applications.resumeFileId;

    if (!fileId) {
      continue;
    }

    const fileRows = await db
      .select()
      .from(files)
      .where(eq(files.id, fileId));

    if (fileRows.length === 0) {
      continue;
    }

    try {
      const buffer = await readFile(fileRows[0].storedName);
      const snapshot = r.applications.profileSnapshot as {
        roll_number: string | null;
      };
      const name = `${snapshot.roll_number ?? r.users.id}-${fileRows[0].originalName}`;
      zip.append(buffer, { name });
    } catch {
      // missing bytes should not break the whole zip
    }
  }

  await zip.finalize();
}

// department dashboard
export async function deptDashboard(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;

  const driveRows = await db
    .select()
    .from(drives)
    .where(eq(drives.collegeId, collegeId));

  const drivesByStatus: Record<string, number> = {};
  for (const d of driveRows) {
    drivesByStatus[d.status] = (drivesByStatus[d.status] ?? 0) + 1;
  }

  const appRows = await db
    .select()
    .from(applications)
    .where(eq(applications.collegeId, collegeId));

  const applicationsByStatus: Record<string, number> = {};
  for (const a of appRows) {
    applicationsByStatus[a.status] = (applicationsByStatus[a.status] ?? 0) + 1;
  }

  // branch-wise placements from accepted applications
  const placementsByBranch: Record<string, number> = {};
  for (const a of appRows) {
    if (a.status === "ACCEPTED") {
      const s = a.profileSnapshot as {
        department: { code: string } | null;
      };
      const code = s.department?.code ?? "UNKNOWN";
      placementsByBranch[code] = (placementsByBranch[code] ?? 0) + 1;
    }
  }

  // upcoming rounds
  const roundRows = await db
    .select()
    .from(rounds)
    .innerJoin(drives, eq(rounds.driveId, drives.id))
    .where(eq(drives.collegeId, collegeId));

  const upcomingRounds = roundRows
    .filter((r) => r.rounds.scheduledAt && r.rounds.scheduledAt.getTime() > Date.now())
    .sort((a, b) => a.rounds.scheduledAt!.getTime() - b.rounds.scheduledAt!.getTime())
    .slice(0, 5)
    .map((r) => ({
      drive: r.drives.title,
      round: r.rounds.name,
      scheduled_ist: formatIst(r.rounds.scheduledAt!),
    }));

  // actions needed: waiting applications and expiring offers
  const waitingShortlist = appRows.filter((a) => a.status === "APPLIED").length;

  const offerRows = await db
    .select()
    .from(offers)
    .innerJoin(drives, eq(offers.driveId, drives.id))
    .where(eq(drives.collegeId, collegeId));

  const expiringOffers = offerRows.filter(
    (o) =>
      o.offers.status === "ISSUED" &&
      o.offers.expiresAt.getTime() < Date.now() + 2 * 24 * 60 * 60 * 1000,
  ).length;

  res.json({
    data: {
      drives_by_status: drivesByStatus,
      applications_by_status: applicationsByStatus,
      placements_by_branch: placementsByBranch,
      upcoming_rounds: upcomingRounds,
      actions_needed: {
        waiting_shortlist: waitingShortlist,
        expiring_offers: expiringOffers,
      },
    },
  });
}

// audit log list
export async function listAuditLogs(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(auditLogs)
    .innerJoin(users, eq(auditLogs.actorId, users.id))
    .where(eq(auditLogs.collegeId, req.user!.college_id!))
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  res.json({
    data: rows.map((r) => ({
      id: r.audit_logs.id,
      actor: r.users.fullName,
      action: r.audit_logs.action,
      target_type: r.audit_logs.targetType,
      target_id: r.audit_logs.targetId,
      details: r.audit_logs.details,
      created_at: r.audit_logs.createdAt,
    })),
  });
}
