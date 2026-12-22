// scope: which college/company is this request acting on?
// dept/company users carry their own scope. super admin has none:
// this is a single-college product, so admin auto-uses that one
// college (first college if more ever exist). an explicit
// ?company_id=.. still narrows admin to one company.
import { Response, NextFunction } from "express";
import { eq, asc } from "drizzle-orm";
import db from "../db/index.js";
import { colleges, companies } from "../db/schema/index.js";
import { AppError, asyncHandler } from "../middleware/error.js";
import { AuthRequest } from "../middleware/auth.js";
import { hasDriveShareConsent } from "./consents.js";

function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// read a scope id from query first, then body
function scopeParam(req: AuthRequest, name: string) {

  const fromQuery = req.query[name];
  if (typeof fromQuery === "string" && fromQuery) {
    return fromQuery;
  }

  const fromBody = (req.body as Record<string, unknown> | undefined)?.[name];
  if (typeof fromBody === "string" && fromBody) {
    return fromBody;
  }

  return null;
}

// set the effective college/company on req.user for this request.
// controllers keep reading req.user.college_id / company_id as before,
// and audit rows still carry the real actor in req.user.sub.
async function resolveScope(req: AuthRequest) {

    const user = req.user!;

    // dept, company, student: scope is already on the account
    if (user.role !== "SUPER_ADMIN") {
      return;
    }

    const collegeId = scopeParam(req, "college_id");
    const companyId = scopeParam(req, "company_id");

    // company picked: college comes from the company row
    if (companyId) {

      if (!looksLikeUuid(companyId)) {
        throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
      }

      const rows = await db
        .select()
        .from(companies)
        .where(eq(companies.id, companyId));

      if (rows.length === 0) {
        throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
      }

      if (collegeId && collegeId !== rows[0].collegeId) {
        throw new AppError(
          400,
          "SCOPE_MISMATCH",
          "That company does not belong to the picked college",
        );
      }

      user.company_id = rows[0].id;
      user.college_id = rows[0].collegeId;
      return;
    }

    // only college picked: dept-style actions on that college
    if (collegeId) {

      if (!looksLikeUuid(collegeId)) {
        throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
      }

      const rows = await db
        .select()
        .from(colleges)
        .where(eq(colleges.id, collegeId));

      if (rows.length === 0) {
        throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
      }

      user.college_id = rows[0].id;
      user.company_id = null;
      return;
    }

    // admin with no pick: the one college of this product.
    // company stays null, meaning every company of that college.
    const rows = await db
      .select()
      .from(colleges)
      .orderBy(asc(colleges.createdAt))
      .limit(1);

    if (rows.length === 0) {
      throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
    }

    user.college_id = rows[0].id;
    user.company_id = null;
}

// dept-style routes: admin auto-uses the single college
export const withScope = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {

    await resolveScope(req);
    next();
  },
);

// company-portal routes: admin sees every company of the college,
// unless ?company_id=.. narrows it to one
export const withCompanyScope = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {

    await resolveScope(req);
    next();
  },
);

// company users only ever touch their own drives.
// another company's drive looks exactly like a missing drive.
export function assertOwnDrive(
  req: AuthRequest,
  drive: { companyId: string },
) {

  if (
    req.user!.role === "COMPANY" &&
    drive.companyId !== req.user!.company_id
  ) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }
}

// can this actor see this application?
// dept/admin: yes (college scope already checked).
// company: only while the student consents and has not withdrawn.
export async function assertCanSeeApplication(
  req: AuthRequest,
  app: { studentId: string; driveId: string; collegeId: string; status: string },
) {

  if (req.user!.role !== "COMPANY") {
    return;
  }

  const consented = await hasDriveShareConsent(
    app.studentId,
    app.driveId,
    app.collegeId,
  );

  if (app.status === "WITHDRAWN" || !consented) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }
}
