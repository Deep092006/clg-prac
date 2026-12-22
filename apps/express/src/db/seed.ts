// seed: one demo college, the one super admin, one department user
import { eq, and } from "drizzle-orm";
import bcrypt from "bcryptjs";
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
  companies,
  prepResources,
} from "./schema/index.js";
import { prepareSeedResources } from "./prepareSeedData.js";

export async function seed() {

  // demo college
  let collegeRows = await db
    .select()
    .from(colleges)
    .where(eq(colleges.code, "DEMO"));

  if (collegeRows.length === 0) {
    collegeRows = await db
      .insert(colleges)
      .values({ name: "Demo College", code: "DEMO" })
      .returning();
  }

  const college = collegeRows[0];

  // the one super admin (platform owner, no college)
  const adminRows = await db
    .select()
    .from(users)
    .where(eq(users.email, "admin@placepath.local"));

  if (adminRows.length === 0) {
    await db.insert(users).values({
      collegeId: null,
      email: "admin@placepath.local",
      passwordHash: await bcrypt.hash("Admin@1234", 10),
      fullName: "Super Admin",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    });
  }

  // demo department user
  let deptRows = await db
    .select()
    .from(users)
    .where(eq(users.email, "dept@demo.edu"));

  if (deptRows.length === 0) {
    deptRows = await db
      .insert(users)
      .values({
        collegeId: college.id,
        email: "dept@demo.edu",
        passwordHash: await bcrypt.hash("Dept@1234", 10),
        fullName: "Demo Department",
        role: "COLLEGE_DEPARTMENT",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      })
      .returning();
  }

  const dept = deptRows[0];

  // starter consent texts, version 1
  const starterTexts: [string, string][] = [
    [
      "TERMS",
      "By using PlacePath you agree to use it only for campus placements, give true information, and follow your college placement rules.",
    ],
    [
      "PRIVACY",
      "Your profile and academic details are shared with companies only when you apply to their drives and give consent. Your college can see your placement data.",
    ],
    [
      "DRIVE_SHARE",
      "By applying, you allow this company to view your profile, verified academics and resume for this drive.",
    ],
  ];

  for (const [type, body] of starterTexts) {
    const existing = await db
      .select()
      .from(consentTexts)
      .where(
        and(eq(consentTexts.collegeId, college.id), eq(consentTexts.type, type)),
      );

    if (existing.length === 0) {
      await db.insert(consentTexts).values({
        collegeId: college.id,
        type,
        version: 1,
        body,
        isCurrent: true,
        publishedBy: dept.id,
      });
    }
  }

  // starter departments
  const starterDepartments: [string, string][] = [
    ["CSE", "Computer Science and Engineering"],
    ["ECE", "Electronics and Communication Engineering"],
    ["ME", "Mechanical Engineering"],
    ["CE", "Civil Engineering"],
  ];

  for (const [code, name] of starterDepartments) {
    const existing = await db
      .select()
      .from(departments)
      .where(
        and(eq(departments.collegeId, college.id), eq(departments.code, code)),
      );

    if (existing.length === 0) {
      await db.insert(departments).values({ collegeId: college.id, code, name });
    }
  }

  // starter batches
  for (const year of [2026, 2027, 2028, 2029]) {
    const existing = await db
      .select()
      .from(batches)
      .where(
        and(eq(batches.collegeId, college.id), eq(batches.name, String(year))),
      );

    if (existing.length === 0) {
      await db.insert(batches).values({
        collegeId: college.id,
        name: String(year),
        graduationYear: year,
      });
    }
  }

  // starter skills
  const starterSkills: [string, string][] = [
    ["JavaScript", "Language"],
    ["TypeScript", "Language"],
    ["React", "Frontend"],
    ["Node.js", "Backend"],
    ["Python", "Language"],
    ["Java", "Language"],
    ["SQL", "Database"],
    ["MongoDB", "Database"],
    ["Git", "Tools"],
    ["Data Structures", "Core"],
  ];

  for (const [name, category] of starterSkills) {
    const existing = await db
      .select()
      .from(skills)
      .where(and(eq(skills.collegeId, college.id), eq(skills.name, name)));

    if (existing.length === 0) {
      await db.insert(skills).values({ collegeId: college.id, name, category });
    }
  }

  // prepare resources: starter library, seeded once per college
  const collegeSkills = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, college.id));

  const skillIdByName = new Map(collegeSkills.map((s) => [s.name, s.id]));

  let sortOrder = 0;

  for (const r of prepareSeedResources) {

    sortOrder++;

    const existing = await db
      .select()
      .from(prepResources)
      .where(
        and(
          eq(prepResources.collegeId, college.id),
          eq(prepResources.title, r.title),
        ),
      );

    if (existing.length > 0) continue;

    await db.insert(prepResources).values({
      collegeId: college.id,
      title: r.title,
      url: r.url,
      description: r.why,
      category: r.category,
      type: r.type,
      difficulty: r.difficulty,
      skillId: r.skillName ? (skillIdByName.get(r.skillName) ?? null) : null,
      isFree: r.free === "free",
      sortOrder,
    });
  }

  // demo student with an empty profile
  let studentRows = await db
    .select()
    .from(users)
    .where(eq(users.email, "student@demo.edu"));

  if (studentRows.length === 0) {
    studentRows = await db
      .insert(users)
      .values({
        collegeId: college.id,
        email: "student@demo.edu",
        passwordHash: await bcrypt.hash("Student@1234", 10),
        fullName: "Demo Student",
        role: "STUDENT",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      })
      .returning();

    await db.insert(studentProfiles).values({
      userId: studentRows[0].id,
      collegeId: college.id,
    });

    // demo student has accepted the starter texts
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
        userId: studentRows[0].id,
        consentTextId: text.id,
        type: text.type,
        status: "GIVEN",
      });
    }
  }

  // department user also needs consent rows to pass the terms gate
  const deptConsents = await db
    .select()
    .from(consents)
    .where(eq(consents.userId, dept.id));

  if (deptConsents.length === 0) {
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
        userId: dept.id,
        consentTextId: text.id,
        type: text.type,
        status: "GIVEN",
      });
    }
  }

  // demo companies for drives and curl tests
  const starterCompanies: [string, string][] = [
    ["TechNova", "IT"],
    ["FinEdge", "Finance"],
  ];

  for (const [name, sector] of starterCompanies) {
    const existing = await db
      .select()
      .from(companies)
      .where(and(eq(companies.collegeId, college.id), eq(companies.name, name)));

    if (existing.length === 0) {
      await db.insert(companies).values({
        collegeId: college.id,
        name,
        sector,
        createdBy: dept.id,
      });
    }
  }

  // demo company user, linked to TechNova, so every role has one demo login
  const techNovaRows = await db
    .select()
    .from(companies)
    .where(and(eq(companies.collegeId, college.id), eq(companies.name, "TechNova")));

  let companyUserRows = await db
    .select()
    .from(users)
    .where(eq(users.email, "hr@technova.demo"));

  if (companyUserRows.length === 0 && techNovaRows.length > 0) {
    companyUserRows = await db
      .insert(users)
      .values({
        collegeId: college.id,
        companyId: techNovaRows[0].id,
        email: "hr@technova.demo",
        passwordHash: await bcrypt.hash("Company@1234", 10),
        fullName: "TechNova HR",
        role: "COMPANY",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      })
      .returning();
  }

  // company user also needs consent rows to pass the terms gate
  if (companyUserRows.length > 0) {
    const companyConsents = await db
      .select()
      .from(consents)
      .where(eq(consents.userId, companyUserRows[0].id));

    if (companyConsents.length === 0) {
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
          userId: companyUserRows[0].id,
          consentTextId: text.id,
          type: text.type,
          status: "GIVEN",
        });
      }
    }
  }

  console.log("Seed done: college, users, consent texts, masters, demo student, companies");
}

// run directly: npx tsx src/db/seed.ts
if (process.argv[1] && process.argv[1].endsWith("seed.ts")) {
  seed().then(() => process.exit(0));
}
