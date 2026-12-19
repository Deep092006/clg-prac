// seed: one demo college, the one super admin, one department user
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import db from "./index.js";
import { colleges, users } from "./schema/index.js";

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
  const deptRows = await db
    .select()
    .from(users)
    .where(eq(users.email, "dept@demo.edu"));

  if (deptRows.length === 0) {
    await db.insert(users).values({
      collegeId: college.id,
      email: "dept@demo.edu",
      passwordHash: await bcrypt.hash("Dept@1234", 10),
      fullName: "Demo Department",
      role: "COLLEGE_DEPARTMENT",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    });
  }

  console.log("Seed done: college, super admin, department user");
}

// run directly: npx tsx src/db/seed.ts
if (process.argv[1] && process.argv[1].endsWith("seed.ts")) {
  seed().then(() => process.exit(0));
}
