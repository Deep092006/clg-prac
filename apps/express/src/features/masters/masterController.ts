// masters: departments, batches, skills
// department manages them, everyone reads the active ones

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}
import { Response } from "express";
import { eq, and } from "drizzle-orm";
import db from "../../db/index.js";
import { departments, batches, skills } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";

// read departments of my college (dept can ask all, incl inactive)
export async function listDepartments(req: AuthRequest, res: Response) {

  const all = req.query.all === "1" && req.user!.role !== "STUDENT";
  const rows = await db
    .select()
    .from(departments)
    .where(
      all
        ? eq(departments.collegeId, req.user!.college_id!)
        : and(
            eq(departments.collegeId, req.user!.college_id!),
            eq(departments.isActive, true),
          ),
    );

  res.json({
    data: rows.map((d) => ({ id: d.id, code: d.code, name: d.name, is_active: d.isActive })),
  });
}

// read batches of my college (dept can ask all, incl inactive)
export async function listBatches(req: AuthRequest, res: Response) {

  const all = req.query.all === "1" && req.user!.role !== "STUDENT";
  const rows = await db
    .select()
    .from(batches)
    .where(
      all
        ? eq(batches.collegeId, req.user!.college_id!)
        : and(
            eq(batches.collegeId, req.user!.college_id!),
            eq(batches.isActive, true),
          ),
    );

  res.json({
    data: rows.map((b) => ({
      id: b.id,
      name: b.name,
      graduation_year: b.graduationYear,
      is_active: b.isActive,
    })),
  });
}

// read skills of my college (dept can ask all, incl inactive)
export async function listSkills(req: AuthRequest, res: Response) {

  const all = req.query.all === "1" && req.user!.role !== "STUDENT";
  const rows = await db
    .select()
    .from(skills)
    .where(
      all
        ? eq(skills.collegeId, req.user!.college_id!)
        : and(
            eq(skills.collegeId, req.user!.college_id!),
            eq(skills.isActive, true),
          ),
    );

  res.json({
    data: rows.map((s) => ({ id: s.id, name: s.name, category: s.category, is_active: s.isActive })),
  });
}

// department adds a department
export async function createDepartment(req: AuthRequest, res: Response) {

  const { code, name } = req.body;

  const existing = await db
    .select()
    .from(departments)
    .where(
      and(
        eq(departments.collegeId, req.user!.college_id!),
        eq(departments.code, code),
      ),
    );

  if (existing.length > 0) {
    throw new AppError(409, "CODE_EXISTS", "Department code already exists");
  }

  const rows = await db
    .insert(departments)
    .values({ collegeId: req.user!.college_id!, code, name })
    .returning();

  res.status(201).json({
    data: { id: rows[0].id, code: rows[0].code, name: rows[0].name },
  });
}

// department adds a batch
export async function createBatch(req: AuthRequest, res: Response) {

  const { name, graduation_year } = req.body;

  const rows = await db
    .insert(batches)
    .values({
      collegeId: req.user!.college_id!,
      name,
      graduationYear: graduation_year,
    })
    .returning();

  res.status(201).json({
    data: {
      id: rows[0].id,
      name: rows[0].name,
      graduation_year: rows[0].graduationYear,
    },
  });
}

// department adds a skill
export async function createSkill(req: AuthRequest, res: Response) {

  const { name, category } = req.body;

  const existing = await db
    .select()
    .from(skills)
    .where(
      and(
        eq(skills.collegeId, req.user!.college_id!),
        eq(skills.name, name),
      ),
    );

  if (existing.length > 0) {
    throw new AppError(409, "SKILL_EXISTS", "Skill already exists");
  }

  const rows = await db
    .insert(skills)
    .values({
      collegeId: req.user!.college_id!,
      name,
      category: category ?? null,
    })
    .returning();

  res.status(201).json({
    data: { id: rows[0].id, name: rows[0].name, category: rows[0].category },
  });
}

// department switches a department on or off
export async function setDepartmentActive(req: AuthRequest, res: Response) {

  if (!looksLikeUuid(req.params.id as string)) {
    throw new AppError(404, "DEPARTMENT_NOT_FOUND", "Department not found");
  }

  const rows = await db
    .select()
    .from(departments)
    .where(
      and(
        eq(departments.id, req.params.id as string),
        eq(departments.collegeId, req.user!.college_id!),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "DEPARTMENT_NOT_FOUND", "Department not found");
  }

  await db
    .update(departments)
    .set({ isActive: req.body.is_active })
    .where(eq(departments.id, req.params.id as string));

  res.json({ data: { id: req.params.id, is_active: req.body.is_active } });
}

// department switches a batch on or off (no delete, history stays safe)
export async function setBatchActive(req: AuthRequest, res: Response) {

  if (!looksLikeUuid(req.params.id as string)) {
    throw new AppError(404, "BATCH_NOT_FOUND", "Batch not found");
  }

  const rows = await db
    .select()
    .from(batches)
    .where(
      and(
        eq(batches.id, req.params.id as string),
        eq(batches.collegeId, req.user!.college_id!),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "BATCH_NOT_FOUND", "Batch not found");
  }

  await db
    .update(batches)
    .set({ isActive: req.body.is_active })
    .where(eq(batches.id, req.params.id as string));

  res.json({ data: { id: req.params.id, is_active: req.body.is_active } });
}

// department switches a skill on or off
export async function setSkillActive(req: AuthRequest, res: Response) {

  if (!looksLikeUuid(req.params.id as string)) {
    throw new AppError(404, "SKILL_NOT_FOUND", "Skill not found");
  }

  const rows = await db
    .select()
    .from(skills)
    .where(
      and(
        eq(skills.id, req.params.id as string),
        eq(skills.collegeId, req.user!.college_id!),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "SKILL_NOT_FOUND", "Skill not found");
  }

  await db
    .update(skills)
    .set({ isActive: req.body.is_active })
    .where(eq(skills.id, req.params.id as string));

  res.json({ data: { id: req.params.id, is_active: req.body.is_active } });
}
