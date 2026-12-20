// prepare hub for department: manage own college resources
import { eq, and, asc } from "drizzle-orm";
import db from "../../db/index.js";
import { prepResources, skills, companies } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { audit } from "../../lib/audit.js";
import type { AuthRequest } from "../../middleware/auth.js";

const CATEGORIES = [
  "DSA",
  "APTITUDE",
  "CORE_CS",
  "SQL",
  "WEB",
  "SYSTEM_DESIGN",
  "HR",
  "COMPANY",
];

const TYPES = ["WEBSITE", "VIDEO", "PRACTICE", "ARTICLE", "PDF"];

const DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

// check the form fields one by one, simple words back
function checkResourceFields(body: any) {

  if (!body.title || String(body.title).trim() === "") {
    throw new AppError(400, "TITLE_REQUIRED", "Title is required");
  }

  if (!body.url || !/^https?:\/\//.test(body.url)) {
    throw new AppError(400, "URL_INVALID", "URL must start with http or https");
  }

  if (!CATEGORIES.includes(body.category)) {
    throw new AppError(400, "CATEGORY_INVALID", "Unknown category");
  }

  if (!TYPES.includes(body.type)) {
    throw new AppError(400, "TYPE_INVALID", "Unknown type");
  }

  if (!DIFFICULTIES.includes(body.difficulty)) {
    throw new AppError(400, "DIFFICULTY_INVALID", "Unknown difficulty");
  }
}

// skill and company tags must belong to this college
async function checkTags(collegeId: string, skillId: any, companyId: any) {

  if (skillId) {

    const rows = await db
      .select()
      .from(skills)
      .where(and(eq(skills.id, skillId), eq(skills.collegeId, collegeId)));

    if (rows.length === 0) {
      throw new AppError(400, "SKILL_INVALID", "Skill not found in this college");
    }
  }

  if (companyId) {

    const rows = await db
      .select()
      .from(companies)
      .where(
        and(eq(companies.id, companyId), eq(companies.collegeId, collegeId)),
      );

    if (rows.length === 0) {
      throw new AppError(400, "COMPANY_INVALID", "Company not found in this college");
    }
  }
}

async function getOwnResource(collegeId: string, id: string) {

  const rows = await db
    .select()
    .from(prepResources)
    .where(
      and(eq(prepResources.id, id), eq(prepResources.collegeId, collegeId)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found");
  }

  return rows[0];
}

// all resources of my college, active and inactive
export async function listDeptResources(req: AuthRequest, res: any) {

  const collegeId = req.user!.college_id!;

  const resources = await db
    .select()
    .from(prepResources)
    .where(eq(prepResources.collegeId, collegeId))
    .orderBy(asc(prepResources.sortOrder), asc(prepResources.title));

  const collegeSkills = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, collegeId));

  const collegeCompanies = await db
    .select()
    .from(companies)
    .where(eq(companies.collegeId, collegeId));

  res.json({
    data: {
      resources,
      skills: collegeSkills.map((s) => ({ id: s.id, name: s.name })),
      companies: collegeCompanies.map((c) => ({ id: c.id, name: c.name })),
    },
  });
}

export async function createDeptResource(req: AuthRequest, res: any) {

  const collegeId = req.user!.college_id!;
  const body = req.body ?? {};

  checkResourceFields(body);
  await checkTags(collegeId, body.skillId, body.companyId);

  const rows = await db
    .insert(prepResources)
    .values({
      collegeId,
      title: String(body.title).trim(),
      url: body.url,
      description: body.description ?? null,
      category: body.category,
      type: body.type,
      difficulty: body.difficulty,
      skillId: body.skillId ?? null,
      companyId: body.companyId ?? null,
      isFree: body.isFree !== false,
      createdBy: req.user!.sub,
    })
    .returning();

  await audit(collegeId, req.user!.sub, "PREP_RESOURCE_CREATED", "PREP_RESOURCE", rows[0].id, {
    title: rows[0].title,
  });

  res.status(201).json({ data: rows[0] });
}

export async function updateDeptResource(req: AuthRequest, res: any) {

  const collegeId = req.user!.college_id!;
  const body = req.body ?? {};

  const existing = await getOwnResource(collegeId, req.params.id as string);

  checkResourceFields(body);
  await checkTags(collegeId, body.skillId, body.companyId);

  const rows = await db
    .update(prepResources)
    .set({
      title: String(body.title).trim(),
      url: body.url,
      description: body.description ?? null,
      category: body.category,
      type: body.type,
      difficulty: body.difficulty,
      skillId: body.skillId ?? null,
      companyId: body.companyId ?? null,
      isFree: body.isFree !== false,
      isActive: body.isActive !== false,
      updatedAt: new Date(),
    })
    .where(eq(prepResources.id, existing.id))
    .returning();

  await audit(collegeId, req.user!.sub, "PREP_RESOURCE_UPDATED", "PREP_RESOURCE", existing.id, {
    title: rows[0].title,
  });

  res.json({ data: rows[0] });
}

// delete means deactivate, student progress rows stay safe
export async function deleteDeptResource(req: AuthRequest, res: any) {

  const collegeId = req.user!.college_id!;

  const existing = await getOwnResource(collegeId, req.params.id as string);

  await db
    .update(prepResources)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(prepResources.id, existing.id));

  await audit(collegeId, req.user!.sub, "PREP_RESOURCE_DEACTIVATED", "PREP_RESOURCE", existing.id, {
    title: existing.title,
  });

  res.json({ data: { id: existing.id, isActive: false } });
}
