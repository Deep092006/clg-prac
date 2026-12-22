// seed: three demo students, one per scenario (fresh / in rounds / offer pending)
// safe to re-run: each student's scenario rows are rebuilt from scratch
import { eq, and, inArray, like } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { uuidv7 } from "uuidv7";
import db from "./index.js";
import {
  colleges,
  users,
  departments,
  batches,
  skills,
  consentTexts,
  consents,
  studentProfiles,
  profileFieldVerifications,
  studentSkills,
  companies,
  drives,
  driveDepartments,
  driveBatches,
  driveSkills,
  files,
  resumes,
  applications,
  applicationEvents,
  notifications,
  rounds,
  roundResults,
  roundAttendance,
  offers,
  auditLogs,
} from "./schema/index.js";
import { checkEligibility } from "../lib/eligibility.js";

// fixed demo dates (IST mornings written as UTC)
const T = {
  dec17: new Date("2026-12-17T04:30:00Z"),
  dec18: new Date("2026-12-18T04:30:00Z"),
  dec19: new Date("2026-12-19T04:30:00Z"),
  dec20: new Date("2026-12-20T04:30:00Z"),
  dec21: new Date("2026-12-21T04:30:00Z"),
  techNovaRound1: new Date("2026-12-20T05:30:00Z"), // 20 Dec 11:00 IST
  techNovaRound2: new Date("2026-12-24T05:30:00Z"), // 24 Dec 11:00 IST
  finEdgeTest: new Date("2026-12-23T04:30:00Z"), // 23 Dec 10:00 IST
  offerExpiry: new Date("2026-12-26T10:30:00Z"), // 26 Dec 16:00 IST
};

type Drive = typeof drives.$inferSelect;

async function findDrive(companyName: string, roleTitle: string): Promise<Drive> {

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.name, companyName));

  if (companyRows.length === 0) {
    throw new Error(`company not found: ${companyName}`);
  }

  const driveRows = await db
    .select()
    .from(drives)
    .where(
      and(
        eq(drives.companyId, companyRows[0].id),
        eq(drives.roleTitle, roleTitle),
        eq(drives.status, "PUBLISHED"),
        like(drives.title, "%Campus Drive%"),
      ),
    );

  if (driveRows.length === 0) {
    throw new Error(`drive not found: ${companyName} ${roleTitle}`);
  }

  return driveRows[0];
}

// same snapshot shape the apply flow freezes
async function buildSnapshot(userId: string) {

  const userRows = await db.select().from(users).where(eq(users.id, userId));
  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));
  const p = profileRows[0];

  let department = null;
  if (p.departmentId) {
    const rows = await db
      .select()
      .from(departments)
      .where(eq(departments.id, p.departmentId));
    if (rows.length > 0) {
      department = { code: rows[0].code, name: rows[0].name };
    }
  }

  let batch = null;
  if (p.batchId) {
    const rows = await db.select().from(batches).where(eq(batches.id, p.batchId));
    if (rows.length > 0) {
      batch = { name: rows[0].name, graduation_year: rows[0].graduationYear };
    }
  }

  const skillRows = await db
    .select()
    .from(studentSkills)
    .innerJoin(skills, eq(studentSkills.skillId, skills.id))
    .where(eq(studentSkills.studentId, userId));

  return {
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
    twelfth_percent: p.twelfthPercent === null ? null : Number(p.twelfthPercent),
    diploma_percent: p.diplomaPercent === null ? null : Number(p.diplomaPercent),
    gap_years: p.gapYears,
    github_url: p.githubUrl,
    linkedin_url: p.linkedinUrl,
    portfolio_url: p.portfolioUrl,
    skills: skillRows.map((r) => r.skills.name),
  };
}

// run the real eligibility engine, seed must never fake an application
async function assertEligible(userId: string, drive: Drive) {

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId));
  const p = profileRows[0];

  const mySkillRows = await db
    .select()
    .from(studentSkills)
    .where(eq(studentSkills.studentId, userId));

  const deptRows = await db
    .select()
    .from(driveDepartments)
    .where(eq(driveDepartments.driveId, drive.id));
  const batchRows = await db
    .select()
    .from(driveBatches)
    .where(eq(driveBatches.driveId, drive.id));
  const driveSkillRows = await db
    .select()
    .from(driveSkills)
    .where(eq(driveSkills.driveId, drive.id));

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
      skillIds: mySkillRows.map((r) => r.skillId),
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
      skillIds: driveSkillRows.map((r) => r.skillId),
    },
  );

  if (!result.eligible) {
    const failed = result.reasons
      .filter((r) => !r.passed)
      .map((r) => r.message)
      .join("; ");
    throw new Error(`seed student not eligible for ${drive.title} (${drive.roleTitle}): ${failed}`);
  }
}

async function addEvent(
  applicationId: string,
  type: string,
  note: string | null,
  actorId: string,
  at: Date,
) {

  await db.insert(applicationEvents).values({
    applicationId,
    type,
    note,
    actorId,
    createdAt: at,
  });
}

async function addNotification(
  userId: string,
  type: string,
  title: string,
  body: string,
  at: Date,
) {

  await db.insert(notifications).values({
    userId,
    type,
    title,
    body,
    createdAt: at,
  });
}

interface StudentSpec {
  email: string;
  fullName: string;
  rollNumber: string;
  phone: string | null;
  section: string;
  gender: string;
  cgpa: string;
  tenthPercent: string | null;
  twelfthPercent: string | null;
  skillNames: string[];
  resumeText: string | null;
}

async function seedDemoStudents() {

  const collegeRows = await db
    .select()
    .from(colleges)
    .where(eq(colleges.code, "DEMO"));
  const college = collegeRows[0];

  const deptUserRows = await db
    .select()
    .from(users)
    .where(eq(users.email, "dept@demo.edu"));
  const dept = deptUserRows[0];

  const cseRows = await db
    .select()
    .from(departments)
    .where(and(eq(departments.collegeId, college.id), eq(departments.code, "CSE")));
  const cse = cseRows[0];

  const batchRows = await db
    .select()
    .from(batches)
    .where(and(eq(batches.collegeId, college.id), eq(batches.name, "2026")));
  const batch2026 = batchRows[0];

  const skillRows = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, college.id));
  const skillIdByName = new Map(skillRows.map((s) => [s.name, s.id]));

  const techNova = await findDrive("TechNova", "Software Engineer");
  const finEdge = await findDrive("FinEdge", "Frontend Engineer");
  const nimbus = await findDrive("Nimbus Labs", "Backend Engineer");

  // demo round dates: TechNova rounds had no dates, FinEdge test already passed.
  // give them real upcoming dates so the attendance rows read true.
  const techNovaRounds = await db
    .select()
    .from(rounds)
    .where(eq(rounds.driveId, techNova.id));

  const sortedTechNovaRounds = [...techNovaRounds].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  if (sortedTechNovaRounds[0] && !sortedTechNovaRounds[0].scheduledAt) {
    await db
      .update(rounds)
      .set({ scheduledAt: T.techNovaRound1 })
      .where(eq(rounds.id, sortedTechNovaRounds[0].id));
  }

  if (sortedTechNovaRounds[1] && !sortedTechNovaRounds[1].scheduledAt) {
    await db
      .update(rounds)
      .set({ scheduledAt: T.techNovaRound2 })
      .where(eq(rounds.id, sortedTechNovaRounds[1].id));
  }

  const finEdgeRounds = await db
    .select()
    .from(rounds)
    .where(eq(rounds.driveId, finEdge.id));

  for (const round of finEdgeRounds) {
    if (
      round.scheduledAt &&
      round.scheduledAt.getTime() < new Date("2026-12-22T00:00:00Z").getTime()
    ) {
      await db
        .update(rounds)
        .set({ scheduledAt: T.finEdgeTest })
        .where(eq(rounds.id, round.id));
    }
  }

  const techNovaRound1 = sortedTechNovaRounds[0];

  // make (or reset) one scenario student, returns user id + active resume file id
  async function ensureStudent(spec: StudentSpec) {

    let userRows = await db
      .select()
      .from(users)
      .where(eq(users.email, spec.email));

    if (userRows.length === 0) {
      userRows = await db
        .insert(users)
        .values({
          collegeId: college.id,
          email: spec.email,
          passwordHash: await bcrypt.hash("Student@1234", 10),
          fullName: spec.fullName,
          role: "STUDENT",
          status: "ACTIVE",
          emailVerifiedAt: T.dec17,
        })
        .returning();

      await db.insert(studentProfiles).values({
        userId: userRows[0].id,
        collegeId: college.id,
      });
    }

    const user = userRows[0];

    // wipe old scenario rows so a re-run lands in the same state
    const oldApps = await db
      .select()
      .from(applications)
      .where(eq(applications.studentId, user.id));
    const oldAppIds = oldApps.map((a) => a.id);

    if (oldAppIds.length > 0) {
      await db.delete(offers).where(inArray(offers.applicationId, oldAppIds));
      await db.delete(roundResults).where(inArray(roundResults.applicationId, oldAppIds));
      await db.delete(roundAttendance).where(inArray(roundAttendance.applicationId, oldAppIds));
      await db.delete(applicationEvents).where(inArray(applicationEvents.applicationId, oldAppIds));
      await db.delete(applications).where(eq(applications.studentId, user.id));
    }

    const oldResumes = await db
      .select()
      .from(resumes)
      .where(eq(resumes.studentId, user.id));

    await db.delete(resumes).where(eq(resumes.studentId, user.id));

    for (const r of oldResumes) {
      await db.delete(files).where(eq(files.id, r.fileId));
    }

    await db.delete(studentSkills).where(eq(studentSkills.studentId, user.id));
    await db
      .delete(profileFieldVerifications)
      .where(eq(profileFieldVerifications.studentId, user.id));
    await db.delete(notifications).where(eq(notifications.userId, user.id));
    await db.delete(consents).where(eq(consents.userId, user.id));

    // profile fields for this scenario
    await db
      .update(studentProfiles)
      .set({
        rollNumber: spec.rollNumber,
        phone: spec.phone,
        departmentId: cse.id,
        batchId: batch2026.id,
        section: spec.section,
        gender: spec.gender,
        currentSemester: 7,
        cgpa: spec.cgpa,
        activeBacklogs: 0,
        tenthPercent: spec.tenthPercent,
        twelfthPercent: spec.twelfthPercent,
        diplomaPercent: null,
        gapYears: 0,
        githubUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
        updatedAt: T.dec21,
      })
      .where(eq(studentProfiles.userId, user.id));

    // terms + privacy consent so the terms gate passes
    const texts = await db
      .select()
      .from(consentTexts)
      .where(eq(consentTexts.collegeId, college.id));

    for (const text of texts) {
      if (text.type === "DRIVE_SHARE") {
        continue;
      }
      await db.insert(consents).values({
        collegeId: college.id,
        userId: user.id,
        consentTextId: text.id,
        type: text.type,
        status: "GIVEN",
        givenAt: T.dec17,
      });
    }

    // imported-style academics: filled fields verified by the dept user
    const verifiedFields: [string, boolean][] = [
      ["CGPA", true],
      ["ACTIVE_BACKLOGS", true],
      ["TENTH_PERCENT", spec.tenthPercent !== null],
      ["TWELFTH_PERCENT", spec.twelfthPercent !== null],
      ["GAP_YEARS", true],
    ];

    for (const [fieldKey, filled] of verifiedFields) {
      if (!filled) {
        continue;
      }
      await db.insert(profileFieldVerifications).values({
        collegeId: college.id,
        studentId: user.id,
        fieldKey,
        status: "VERIFIED",
        reviewedBy: dept.id,
        reviewedAt: T.dec17,
      });
    }

    for (const name of spec.skillNames) {
      const skillId = skillIdByName.get(name);
      if (!skillId) {
        throw new Error(`skill not found: ${name}`);
      }
      await db.insert(studentSkills).values({
        studentId: user.id,
        skillId,
        collegeId: college.id,
      });
    }

    // active resume (file bytes live on ephemeral disk in prod, record is what counts)
    let resumeFileId: string | null = null;

    if (spec.resumeText) {
      const fileRows = await db
        .insert(files)
        .values({
          collegeId: college.id,
          ownerId: user.id,
          purpose: "RESUME",
          originalName: `${spec.fullName.split(" ")[0].toLowerCase()}-resume.pdf`,
          storedName: `${uuidv7()}.pdf`,
          mimeType: "application/pdf",
          sizeBytes: 2048,
          createdAt: T.dec17,
        })
        .returning();

      resumeFileId = fileRows[0].id;

      await db.insert(resumes).values({
        studentId: user.id,
        fileId: resumeFileId,
        isActive: true,
        parsedText: spec.resumeText,
        createdAt: T.dec17,
      });
    }

    return { userId: user.id, resumeFileId };
  }

  // apply like the real flow: eligibility first, then consent + snapshot + event
  async function apply(
    userId: string,
    resumeFileId: string | null,
    drive: Drive,
    at: Date,
  ) {

    await assertEligible(userId, drive);

    const shareTexts = await db
      .select()
      .from(consentTexts)
      .where(
        and(
          eq(consentTexts.collegeId, college.id),
          eq(consentTexts.type, "DRIVE_SHARE"),
          eq(consentTexts.isCurrent, true),
        ),
      );

    if (shareTexts.length > 0) {
      await db.insert(consents).values({
        collegeId: college.id,
        userId,
        consentTextId: shareTexts[0].id,
        type: "DRIVE_SHARE",
        driveId: drive.id,
        status: "GIVEN",
        givenAt: at,
      });
    }

    const snapshot = await buildSnapshot(userId);

    const inserted = await db
      .insert(applications)
      .values({
        collegeId: college.id,
        driveId: drive.id,
        studentId: userId,
        status: "APPLIED",
        profileSnapshot: snapshot,
        resumeFileId,
        appliedAt: at,
        updatedAt: at,
      })
      .returning();

    await addEvent(inserted[0].id, "APPLIED", null, userId, at);
    await addNotification(
      userId,
      "APPLICATION_SUBMITTED",
      "Application submitted",
      `You applied to ${drive.title}`,
      at,
    );

    return inserted[0];
  }

  async function shortlist(
    applicationId: string,
    userId: string,
    resumeFileId: string | null,
    at: Date,
  ) {

    await db
      .update(applications)
      .set({
        status: "SHORTLISTED",
        frozenResumeFileId: resumeFileId,
        updatedAt: at,
      })
      .where(eq(applications.id, applicationId));

    await addEvent(applicationId, "SHORTLISTED", null, dept.id, at);
    await addNotification(
      userId,
      "SHORTLISTED",
      "You are shortlisted",
      "Your application moved to the next stage",
      at,
    );
  }

  async function passRound(
    applicationId: string,
    userId: string,
    round: { id: string; name: string },
    at: Date,
  ) {

    await db.insert(roundResults).values({
      roundId: round.id,
      applicationId,
      result: "PASS",
      markedBy: dept.id,
      createdAt: at,
    });

    await db
      .update(applications)
      .set({ status: "IN_ROUNDS", updatedAt: at })
      .where(eq(applications.id, applicationId));

    await addEvent(applicationId, "ROUND_PASSED", round.name, dept.id, at);
    await addNotification(
      userId,
      "ROUND_PASSED",
      "Round cleared",
      `You cleared ${round.name}`,
      at,
    );
  }

  // 1) fresh starter: incomplete profile, no resume, no applications
  await ensureStudent({
    email: "fresh@demo.edu",
    fullName: "Kavya Patel",
    rollNumber: "21CSE102",
    phone: null,
    section: "B",
    gender: "FEMALE",
    cgpa: "7.20",
    tenthPercent: "78.00",
    twelfthPercent: null,
    skillNames: ["JavaScript"],
    resumeText: null,
  });

  // 2) in rounds: TechNova round 2 upcoming, FinEdge shortlisted, Nimbus applied
  const roundsStudent = await ensureStudent({
    email: "rounds@demo.edu",
    fullName: "Aarav Shah",
    rollNumber: "21CSE087",
    phone: "9876543212",
    section: "A",
    gender: "MALE",
    cgpa: "8.90",
    tenthPercent: "93.00",
    twelfthPercent: "90.00",
    skillNames: ["React", "Node.js", "SQL", "JavaScript", "Git"],
    resumeText:
      "Aarav Shah\nrounds@demo.edu | 9876543212\nCSE, Batch 2026, CGPA 8.9\nSkills: React, Node.js, SQL, JavaScript, Git\nProjects: campus event portal with React and Node.js.",
  });

  const roundsTechNova = await apply(
    roundsStudent.userId,
    roundsStudent.resumeFileId,
    techNova,
    T.dec18,
  );
  await shortlist(roundsTechNova.id, roundsStudent.userId, roundsStudent.resumeFileId, T.dec19);
  await passRound(roundsTechNova.id, roundsStudent.userId, techNovaRound1, T.dec20);

  const roundsFinEdge = await apply(
    roundsStudent.userId,
    roundsStudent.resumeFileId,
    finEdge,
    T.dec19,
  );
  await shortlist(roundsFinEdge.id, roundsStudent.userId, roundsStudent.resumeFileId, T.dec20);

  await apply(roundsStudent.userId, roundsStudent.resumeFileId, nimbus, T.dec20);

  // 3) offer pending: Nimbus offer issued, TechNova in rounds, FinEdge applied
  const offerStudent = await ensureStudent({
    email: "offer@demo.edu",
    fullName: "Rohan Mehta",
    rollNumber: "21CSE063",
    phone: "9876543213",
    section: "A",
    gender: "MALE",
    cgpa: "9.10",
    tenthPercent: "95.00",
    twelfthPercent: "92.00",
    skillNames: ["Java", "SQL", "Data Structures", "Git"],
    resumeText:
      "Rohan Mehta\noffer@demo.edu | 9876543213\nCSE, Batch 2026, CGPA 9.1\nSkills: Java, SQL, Data Structures, Git\nProjects: library management system in Java and SQL.",
  });

  const offerNimbus = await apply(
    offerStudent.userId,
    offerStudent.resumeFileId,
    nimbus,
    T.dec17,
  );
  await shortlist(offerNimbus.id, offerStudent.userId, offerStudent.resumeFileId, T.dec19);

  const offerRows = await db
    .insert(offers)
    .values({
      applicationId: offerNimbus.id,
      driveId: nimbus.id,
      studentId: offerStudent.userId,
      packageLpa: "9.00",
      status: "ISSUED",
      expiresAt: T.offerExpiry,
      createdAt: T.dec21,
    })
    .returning();

  await db
    .update(applications)
    .set({ status: "OFFERED", updatedAt: T.dec21 })
    .where(eq(applications.id, offerNimbus.id));

  await addEvent(offerNimbus.id, "OFFER_ISSUED", "9 LPA", dept.id, T.dec21);
  await addNotification(
    offerStudent.userId,
    "OFFER_ISSUED",
    "You have an offer",
    `${nimbus.title}: 9 LPA`,
    T.dec21,
  );
  await db.insert(auditLogs).values({
    collegeId: college.id,
    actorId: dept.id,
    action: "OFFER_ISSUE",
    targetType: "OFFER",
    targetId: offerRows[0].id,
    details: { package_lpa: 9 },
    createdAt: T.dec21,
  });

  const offerTechNova = await apply(
    offerStudent.userId,
    offerStudent.resumeFileId,
    techNova,
    T.dec18,
  );
  await shortlist(offerTechNova.id, offerStudent.userId, offerStudent.resumeFileId, T.dec19);
  await passRound(offerTechNova.id, offerStudent.userId, techNovaRound1, T.dec20);

  await apply(offerStudent.userId, offerStudent.resumeFileId, finEdge, T.dec20);

  console.log("Seed done: fresh@demo.edu, rounds@demo.edu, offer@demo.edu");
}

// run directly: npx tsx src/db/seed-demo-students.ts
if (process.argv[1] && process.argv[1].endsWith("seed-demo-students.ts")) {
  seedDemoStudents().then(() => process.exit(0));
}
