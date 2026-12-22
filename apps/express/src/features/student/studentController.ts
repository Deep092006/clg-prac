// student profile: read it, update it, set skills
import { Response } from "express";
import { eq, and, inArray } from "drizzle-orm";
import db from "../../db/index.js";
import {
  users,
  departments,
  batches,
  skills,
  studentProfiles,
  profileFieldVerifications,
  studentSkills,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { activeResume } from "./resumeController.js";

// build the full profile answer the frontend needs
async function buildProfile(userId: string) {

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.id, userId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));

  const p = profileRows[0];

  // department and batch names
  let department = null;
  if (p.departmentId) {
    const rows = await db
      .select()
      .from(departments)
      .where(eq(departments.id, p.departmentId));
    if (rows.length > 0) {
      department = { id: rows[0].id, code: rows[0].code, name: rows[0].name };
    }
  }

  let batch = null;
  if (p.batchId) {
    const rows = await db
      .select()
      .from(batches)
      .where(eq(batches.id, p.batchId));
    if (rows.length > 0) {
      batch = {
        id: rows[0].id,
        name: rows[0].name,
        graduation_year: rows[0].graduationYear,
      };
    }
  }

  // my skills
  const skillRows = await db
    .select()
    .from(studentSkills)
    .innerJoin(skills, eq(studentSkills.skillId, skills.id))
    .where(eq(studentSkills.studentId, userId));

  // verification status per academic field
  const verRows = await db
    .select()
    .from(profileFieldVerifications)
    .where(eq(profileFieldVerifications.studentId, userId));

  const verification: Record<string, string> = {};
  for (const v of verRows) {
    verification[v.fieldKey] = v.status;
  }

  // which important fields are still empty
  const missing: string[] = [];
  if (!p.rollNumber) missing.push("roll_number");
  if (!p.phone) missing.push("phone");
  if (!p.departmentId) missing.push("department");
  if (!p.batchId) missing.push("batch");
  if (p.cgpa === null) missing.push("cgpa");
  if (p.activeBacklogs === null) missing.push("active_backlogs");
  if (p.tenthPercent === null) missing.push("tenth_percent");
  if (p.twelfthPercent === null && p.diplomaPercent === null) {
    missing.push("twelfth_percent");
  }
  if (skillRows.length === 0) missing.push("skills");
  // resume is part of readiness everywhere (home counts it too) —
  // without this profile said 9/9 and home said 8/9, confusing flip
  if (!(await activeResume(userId))) missing.push("resume");

  return {
    user_id: p.userId,
    full_name: userRows[0].fullName,
    email: userRows[0].email,
    roll_number: p.rollNumber,
    phone: p.phone,
    department,
    batch,
    section: p.section,
    gender: p.gender,
    current_semester: p.currentSemester,
    cgpa: p.cgpa === null ? null : Number(p.cgpa),
    active_backlogs: p.activeBacklogs,
    tenth_percent: p.tenthPercent === null ? null : Number(p.tenthPercent),
    twelfth_percent:
      p.twelfthPercent === null ? null : Number(p.twelfthPercent),
    diploma_percent:
      p.diplomaPercent === null ? null : Number(p.diplomaPercent),
    gap_years: p.gapYears,
    github_url: p.githubUrl,
    linkedin_url: p.linkedinUrl,
    portfolio_url: p.portfolioUrl,
    placement_opt_out: p.placementOptOut,
    skills: skillRows.map((r) => ({ id: r.skills.id, name: r.skills.name })),
    verification,
    missing_fields: missing,
  };
}

// read my profile
export async function getProfile(req: AuthRequest, res: Response) {

  const profile = await buildProfile(req.user!.sub);
  res.json({ data: profile });
}

// update my profile, one field at a time
export async function updateProfile(req: AuthRequest, res: Response) {

  const userId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const body = req.body;

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));

  const p = profileRows[0];
  const changes: Record<string, unknown> = {};

  if (body.roll_number !== undefined) {
    // roll number must be unique in my college
    const taken = await db
      .select()
      .from(studentProfiles)
      .where(
        and(
          eq(studentProfiles.collegeId, collegeId),
          eq(studentProfiles.rollNumber, body.roll_number),
        ),
      );

    if (taken.length > 0 && taken[0].userId !== userId) {
      throw new AppError(409, "ROLL_EXISTS", "Roll number already taken");
    }
    changes.rollNumber = body.roll_number;
  }

  if (body.phone !== undefined) {
    changes.phone = body.phone;
  }

  if (body.department_id !== undefined) {
    const rows = await db
      .select()
      .from(departments)
      .where(
        and(
          eq(departments.id, body.department_id),
          eq(departments.collegeId, collegeId),
        ),
      );

    if (rows.length === 0) {
      throw new AppError(404, "DEPARTMENT_NOT_FOUND", "Department not found");
    }
    changes.departmentId = body.department_id;
  }

  if (body.batch_id !== undefined) {
    const rows = await db
      .select()
      .from(batches)
      .where(
        and(eq(batches.id, body.batch_id), eq(batches.collegeId, collegeId)),
      );

    if (rows.length === 0) {
      throw new AppError(404, "BATCH_NOT_FOUND", "Batch not found");
    }
    changes.batchId = body.batch_id;
  }

  if (body.section !== undefined) {
    changes.section = body.section;
  }

  if (body.gender !== undefined) {
    changes.gender = body.gender;
  }

  if (body.current_semester !== undefined) {
    changes.currentSemester = body.current_semester;
  }

  if (body.cgpa !== undefined) {
    changes.cgpa = String(body.cgpa);
  }

  if (body.active_backlogs !== undefined) {
    changes.activeBacklogs = body.active_backlogs;
  }

  if (body.tenth_percent !== undefined) {
    changes.tenthPercent = String(body.tenth_percent);
  }

  if (body.twelfth_percent !== undefined) {
    changes.twelfthPercent = String(body.twelfth_percent);
  }

  if (body.diploma_percent !== undefined) {
    changes.diplomaPercent = String(body.diploma_percent);
  }

  if (body.gap_years !== undefined) {
    changes.gapYears = body.gap_years;
  }

  if (body.github_url !== undefined) {
    changes.githubUrl = body.github_url;
  }

  if (body.linkedin_url !== undefined) {
    changes.linkedinUrl = body.linkedin_url;
  }

  if (body.portfolio_url !== undefined) {
    changes.portfolioUrl = body.portfolio_url;
  }

  if (body.placement_opt_out !== undefined) {
    changes.placementOptOut = body.placement_opt_out;
  }

  changes.updatedAt = new Date();

  await db
    .update(studentProfiles)
    .set(changes)
    .where(eq(studentProfiles.userId, userId));

  // academic fields that changed go back to UNVERIFIED
  const academic: [string, string, unknown, unknown][] = [
    ["CGPA", "cgpa", body.cgpa, p.cgpa],
    ["ACTIVE_BACKLOGS", "active_backlogs", body.active_backlogs, p.activeBacklogs],
    ["TENTH_PERCENT", "tenth_percent", body.tenth_percent, p.tenthPercent],
    ["TWELFTH_PERCENT", "twelfth_percent", body.twelfth_percent, p.twelfthPercent],
    ["DIPLOMA_PERCENT", "diploma_percent", body.diploma_percent, p.diplomaPercent],
    ["GAP_YEARS", "gap_years", body.gap_years, p.gapYears],
  ];

  for (const [fieldKey, , newValue, oldValue] of academic) {
    if (newValue === undefined) {
      continue;
    }
    if (String(newValue) === String(oldValue)) {
      continue;
    }

    const existing = await db
      .select()
      .from(profileFieldVerifications)
      .where(
        and(
          eq(profileFieldVerifications.studentId, userId),
          eq(profileFieldVerifications.fieldKey, fieldKey),
        ),
      );

    if (existing.length === 0) {
      await db.insert(profileFieldVerifications).values({
        collegeId,
        studentId: userId,
        fieldKey,
        status: "UNVERIFIED",
      });
    } else {
      await db
        .update(profileFieldVerifications)
        .set({
          status: "UNVERIFIED",
          rejectionReason: null,
          reviewedBy: null,
          reviewedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(profileFieldVerifications.id, existing[0].id));
    }
  }

  const profile = await buildProfile(userId);
  res.json({ data: profile });
}

// set my skills: send the full list, old ones are replaced
export async function setSkills(req: AuthRequest, res: Response) {

  const userId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const skillIds: string[] = req.body.skill_ids;

  // every id must be a real skill of my college
  if (skillIds.length > 0) {
    const rows = await db
      .select()
      .from(skills)
      .where(
        and(eq(skills.collegeId, collegeId), inArray(skills.id, skillIds)),
      );

    if (rows.length !== skillIds.length) {
      throw new AppError(400, "SKILL_NOT_FOUND", "One or more skills not found");
    }
  }

  await db
    .delete(studentSkills)
    .where(eq(studentSkills.studentId, userId));

  for (const skillId of skillIds) {
    await db.insert(studentSkills).values({
      studentId: userId,
      skillId,
      collegeId,
    });
  }

  const profile = await buildProfile(userId);
  res.json({ data: { skills: profile.skills } });
}

// add my own skill: no fixed list, students can add as many as they want
export async function addCustomSkill(req: AuthRequest, res: Response) {

  const collegeId = req.user!.college_id!;
  const name = String(req.body.name ?? "").trim().replace(/\s+/g, " ");

  if (!name || name.length > 60) {
    throw new AppError(400, "VALIDATION_ERROR", "Skill name must be 1-60 characters");
  }

  const rows = await db.select().from(skills).where(eq(skills.collegeId, collegeId));
  let skill = rows.find((r) => r.name.toLowerCase() === name.toLowerCase());

  if (!skill) {
    const inserted = await db
      .insert(skills)
      .values({ collegeId, name, isActive: true })
      .returning();
    skill = inserted[0];
  } else if (!skill.isActive) {
    await db.update(skills).set({ isActive: true }).where(eq(skills.id, skill.id));
    skill = { ...skill, isActive: true };
  }

  res.status(201).json({ data: { id: skill.id, name: skill.name, is_active: true } });
}
