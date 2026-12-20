// prepare hub for students: resources with own progress merged in
import { eq, and, asc } from "drizzle-orm";
import db from "../../db/index.js";
import { prepResources, prepProgress, skills, companies } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import type { AuthRequest } from "../../middleware/auth.js";

// list resources of my college, filters: category, skill_id, company_id
export async function listPrepareResources(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;

  const conditions = [
    eq(prepResources.collegeId, collegeId),
    eq(prepResources.isActive, true),
  ];

  if (req.query.category) {
    conditions.push(eq(prepResources.category, req.query.category as string));
  }

  if (req.query.skill_id) {
    conditions.push(eq(prepResources.skillId, req.query.skill_id as string));
  }

  if (req.query.company_id) {
    conditions.push(eq(prepResources.companyId, req.query.company_id as string));
  }

  const resources = await db
    .select()
    .from(prepResources)
    .where(and(...conditions))
    .orderBy(asc(prepResources.sortOrder), asc(prepResources.title));

  const progressRows = await db
    .select()
    .from(prepProgress)
    .where(eq(prepProgress.studentId, studentId));

  const statusByResource = new Map(
    progressRows.map((p) => [p.resourceId, p.status]),
  );

  const collegeSkills = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, collegeId));

  const skillNameById = new Map(collegeSkills.map((s) => [s.id, s.name]));

  const collegeCompanies = await db
    .select()
    .from(companies)
    .where(eq(companies.collegeId, collegeId));

  const companyNameById = new Map(collegeCompanies.map((c) => [c.id, c.name]));

  const data = resources.map((r) => ({
    id: r.id,
    title: r.title,
    url: r.url,
    description: r.description,
    category: r.category,
    type: r.type,
    difficulty: r.difficulty,
    isFree: r.isFree,
    skillId: r.skillId,
    skillName: r.skillId ? (skillNameById.get(r.skillId) ?? null) : null,
    companyId: r.companyId,
    companyName: r.companyId ? (companyNameById.get(r.companyId) ?? null) : null,
    status: statusByResource.get(r.id) ?? "TODO",
  }));

  // done and total per category, for the progress bars
  const categories: Record<string, { done: number; total: number }> = {};

  for (const r of data) {

    if (!categories[r.category]) {
      categories[r.category] = { done: 0, total: 0 };
    }

    categories[r.category].total++;

    if (r.status === "DONE") {
      categories[r.category].done++;
    }
  }

  res.json({ data: { resources: data, categories } });
}

// mark a resource done or todo
export async function setPrepareProgress(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const resourceId = req.params.id as string;
  const status = req.body?.status as string;

  if (status !== "TODO" && status !== "DONE") {
    throw new AppError(400, "STATUS_INVALID", "Status must be TODO or DONE");
  }

  const rows = await db
    .select()
    .from(prepResources)
    .where(
      and(
        eq(prepResources.id, resourceId),
        eq(prepResources.collegeId, collegeId),
      ),
    );

  // another college resource looks like it does not exist
  if (rows.length === 0) {
    throw new AppError(404, "RESOURCE_NOT_FOUND", "Resource not found");
  }

  const existing = await db
    .select()
    .from(prepProgress)
    .where(
      and(
        eq(prepProgress.studentId, studentId),
        eq(prepProgress.resourceId, resourceId),
      ),
    );

  if (existing.length > 0) {

    await db
      .update(prepProgress)
      .set({ status, updatedAt: new Date() })
      .where(eq(prepProgress.id, existing[0].id));
  } else {

    await db.insert(prepProgress).values({ studentId, resourceId, status });
  }

  res.json({ data: { resourceId, status } });
}
