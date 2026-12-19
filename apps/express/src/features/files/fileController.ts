// file download with access rules
import { Response } from "express";
import { eq, and, ne } from "drizzle-orm";
import db from "../../db/index.js";
import { files, applications, drives } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { readFile } from "../../lib/storage.js";

// who can download: owner, own-college department,
// company only when the student applied to its drive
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

    if (appRows.length > 0) {
      allowed = true;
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
