// companies: department manages the companies that visit the college
import { Response } from "express";
import { eq, and } from "drizzle-orm";
import db from "../../db/index.js";
import { companies } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// company shape for the frontend
function companyShape(c: typeof companies.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    website: c.website,
    sector: c.sector,
    is_active: c.isActive,
  };
}

// department adds a company
export async function createCompany(req: AuthRequest, res: Response) {

  const { name, website, sector } = req.body;

  const existing = await db
    .select()
    .from(companies)
    .where(
      and(
        eq(companies.collegeId, req.user!.college_id!),
        eq(companies.name, name),
      ),
    );

  if (existing.length > 0) {
    throw new AppError(409, "COMPANY_EXISTS", "Company already exists");
  }

  const rows = await db
    .insert(companies)
    .values({
      collegeId: req.user!.college_id!,
      name,
      website: website ?? null,
      sector: sector ?? null,
      createdBy: req.user!.sub,
    })
    .returning();

  res.status(201).json({ data: companyShape(rows[0]) });
}

// department lists companies of its college
export async function listCompanies(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(companies)
    .where(eq(companies.collegeId, req.user!.college_id!));

  res.json({ data: rows.map(companyShape) });
}

// department edits a company
export async function updateCompany(req: AuthRequest, res: Response) {

  const id = req.params.id as string;

  if (!looksLikeUuid(id)) {
    throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
  }

  const rows = await db
    .select()
    .from(companies)
    .where(
      and(
        eq(companies.id, id),
        eq(companies.collegeId, req.user!.college_id!),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
  }

  const changes: Record<string, unknown> = {};

  if (req.body.name !== undefined) {
    // new name must not clash with another company
    const clash = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.collegeId, req.user!.college_id!),
          eq(companies.name, req.body.name),
        ),
      );

    if (clash.length > 0 && clash[0].id !== id) {
      throw new AppError(409, "COMPANY_EXISTS", "Company already exists");
    }
    changes.name = req.body.name;
  }

  if (req.body.website !== undefined) {
    changes.website = req.body.website;
  }

  if (req.body.sector !== undefined) {
    changes.sector = req.body.sector;
  }

  if (req.body.is_active !== undefined) {
    changes.isActive = req.body.is_active;
  }

  changes.updatedAt = new Date();

  const updated = await db
    .update(companies)
    .set(changes)
    .where(eq(companies.id, id))
    .returning();

  res.json({ data: companyShape(updated[0]) });
}
