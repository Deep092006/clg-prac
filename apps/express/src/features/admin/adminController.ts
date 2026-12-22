// admin pickers: super admin picks a college, then a company inside it
import { Response } from "express";
import { eq, asc } from "drizzle-orm";
import db from "../../db/index.js";
import { colleges, companies } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";

// every college, for the picker
export async function listColleges(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(colleges)
    .orderBy(asc(colleges.name));

  res.json({
    data: rows.map((c) => ({ id: c.id, name: c.name, code: c.code })),
  });
}

// companies of one college, for the picker
export async function listCollegeCompanies(req: AuthRequest, res: Response) {

  const collegeId = req.params.id as string;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      collegeId,
    )
  ) {
    throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
  }

  const collegeRows = await db
    .select()
    .from(colleges)
    .where(eq(colleges.id, collegeId));

  if (collegeRows.length === 0) {
    throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
  }

  const rows = await db
    .select()
    .from(companies)
    .where(eq(companies.collegeId, collegeId))
    .orderBy(asc(companies.name));

  res.json({
    data: rows.map((c) => ({ id: c.id, name: c.name, sector: c.sector })),
  });
}
