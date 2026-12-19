// when drive eligibility changes, re-check existing applications
// ineligible students get flagged, never auto-rejected
import { eq, and, inArray } from "drizzle-orm";
import db from "../db/index.js";
import {
  drives,
  driveDepartments,
  driveBatches,
  driveSkills,
  studentProfiles,
  studentSkills,
  applications,
} from "../db/schema/index.js";
import { checkEligibility } from "./eligibility.js";

export async function reevaluateDrive(drive: typeof drives.$inferSelect) {

  const deptRows = await db
    .select()
    .from(driveDepartments)
    .where(eq(driveDepartments.driveId, drive.id));
  const batchRows = await db
    .select()
    .from(driveBatches)
    .where(eq(driveBatches.driveId, drive.id));
  const skillRows = await db
    .select()
    .from(driveSkills)
    .where(eq(driveSkills.driveId, drive.id));

  const appRows = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.driveId, drive.id),
        inArray(applications.status, [
          "APPLIED",
          "SHORTLISTED",
          "IN_ROUNDS",
          "OFFERED",
        ]),
      ),
    );

  for (const app of appRows) {
    const profileRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, app.studentId));
    const p = profileRows[0];

    const mySkills = await db
      .select()
      .from(studentSkills)
      .where(eq(studentSkills.studentId, app.studentId));

    const result = checkEligibility(
      {
        departmentId: p.departmentId,
        batchId: p.batchId,
        cgpa: p.cgpa === null ? null : Number(p.cgpa),
        activeBacklogs: p.activeBacklogs,
        tenthPercent: p.tenthPercent === null ? null : Number(p.tenthPercent),
        twelfthPercent: p.twelfthPercent === null ? null : Number(p.twelfthPercent),
        diplomaPercent: p.diplomaPercent === null ? null : Number(p.diplomaPercent),
        gapYears: p.gapYears,
        gender: p.gender,
        skillIds: mySkills.map((r) => r.skillId),
      },
      {
        minCgpa: drive.minCgpa === null ? null : Number(drive.minCgpa),
        maxBacklogs: drive.maxBacklogs,
        minTenthPercent: drive.minTenthPercent === null ? null : Number(drive.minTenthPercent),
        minTwelfthPercent: drive.minTwelfthPercent === null ? null : Number(drive.minTwelfthPercent),
        maxGapYears: drive.maxGapYears,
        genderCriterion: drive.genderCriterion,
        departmentIds: deptRows.map((r) => r.departmentId),
        batchIds: batchRows.map((r) => r.batchId),
        skillIds: skillRows.map((r) => r.skillId),
      },
    );

    await db
      .update(applications)
      .set({ flag: result.eligible ? null : "INELIGIBLE_NOW" })
      .where(eq(applications.id, app.id));
  }
}
