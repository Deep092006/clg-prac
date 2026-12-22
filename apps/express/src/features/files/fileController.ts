// file download with access rules
import { Response } from "express";
import { eq, and, ne } from "drizzle-orm";
import db from "../../db/index.js";
import { files, applications, drives } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { readFile } from "../../lib/storage.js";
import { hasDriveShareConsent } from "../../lib/consents.js";

// who can download: owner, own-college department,
// company only the snapshot resume of a consented application
export async function downloadFile(req: AuthRequest, res: Response) {

  const id = req.params.id as string;

  // bad uuid shape means not found, not a 500
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new AppError(404, "FILE_NOT_FOUND", "File not found");
  }

  const rows = await db
    .select()
    .from(files)
    .where(eq(files.id, id));

  if (rows.length === 0) {
    throw new AppError(404, "FILE_NOT_FOUND", "File not found");
  }

  const file = rows[0];
  const user = req.user!;

  let allowed = false;

  if (file.ownerId === user.sub) {
    allowed = true;
  }

  if (user.role === "COLLEGE_DEPARTMENT" && file.collegeId === user.college_id) {
    allowed = true;
  }

  // admin can do everything dept can (single-college product)
  if (user.role === "SUPER_ADMIN") {
    allowed = true;
  }

  if (user.role === "COMPANY" && user.company_id) {
    const appRows = await db
      .select()
      .from(applications)
      .innerJoin(drives, eq(applications.driveId, drives.id))
      .where(
        and(
          eq(applications.studentId, file.ownerId),
          eq(drives.companyId, user.company_id),
          // withdrawn application means consent is taken back
          ne(applications.status, "WITHDRAWN"),
        ),
      );

    // only the resume frozen for that application, never any other file
    // and only while the student still consents to sharing
    for (const row of appRows) {
      const app = row.applications;
      const snapshotFileId = app.frozenResumeFileId ?? app.resumeFileId;

      if (snapshotFileId !== file.id) {
        continue;
      }

      const consented = await hasDriveShareConsent(
        app.studentId,
        app.driveId,
        app.collegeId,
      );

      if (consented) {
        allowed = true;
      }
    }
  }

  if (!allowed) {
    throw new AppError(404, "FILE_NOT_FOUND", "File not found");
  }

  const buffer = await readFile(file.storedName);

  res.setHeader("Content-Type", file.mimeType);
  const safeName = file.originalName.replace(/["\r\n]/g, "");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeName}"`,
  );
  res.send(buffer);
}
