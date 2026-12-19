// profile tests: consents, terms gate, masters, student profile, skills
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { eq, and } from "drizzle-orm";
import app from "./app.js";
import db from "./db/index.js";
import {
  colleges,
  users,
  otpCodes,
  departments,
  batches,
  skills,
  consents,
  consentTexts,
  profileFieldVerifications,
} from "./db/schema/index.js";
import { hashOtp } from "./lib/otp.js";

const ts = Date.now();
let studentToken = "";
let studentEmail = "";
let deptToken = "";
let cseId = "";
let batchId = "";
let skillIds: string[] = [];

// helper: make a fresh verified student, return the token
async function makeStudent(tag: string) {
  const email = `pf-${tag}-${ts}@demo.edu`;

  await request(app)
    .post("/api/v1/auth/signup")
    .send({
      college_code: "DEMO",
      email,
      password: "Student@1234",
      full_name: "Profile Test",
      accept_terms: true,
    });

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  await db.insert(otpCodes).values({
    userId: userRows[0].id,
    purpose: "EMAIL_VERIFY",
    codeHash: hashOtp("123456"),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  const res = await request(app)
    .post("/api/v1/auth/verify-otp")
    .send({ email, code: "123456" });

  return { email, token: res.body.data.access_token, id: userRows[0].id };
}

beforeAll(async () => {
  const student = await makeStudent("main");
  studentToken = student.token;
  studentEmail = student.email;

  const deptRes = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = deptRes.body.data.access_token;

  const deptRows = await db
    .select()
    .from(departments)
    .where(eq(departments.code, "CSE"));
  cseId = deptRows[0].id;

  const batchRows = await db.select().from(batches).limit(1);
  batchId = batchRows[0].id;

  const skillRows = await db.select().from(skills).limit(3);
  skillIds = skillRows.map((s) => s.id);
});

describe("consents and terms gate", () => {
  it("signup without accept_terms gives 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email: `pf-noterms-${ts}@demo.edu`,
        password: "Student@1234",
        full_name: "No Terms",
      });
    expect(res.status).toBe(400);
  });

  it("signup writes TERMS and PRIVACY consent rows", async () => {
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.email, studentEmail));

    const rows = await db
      .select()
      .from(consents)
      .where(eq(consents.userId, userRows[0].id));

    const types = rows.map((r) => r.type);
    expect(types).toContain("TERMS");
    expect(types).toContain("PRIVACY");
  });

  it("gate passes on profile right after verify", async () => {
    const res = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
  });

  it("dept publishes TERMS v2, student gets gated, accept fixes it", async () => {
    const pub = await request(app)
      .post("/api/v1/dept/consent-texts")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        type: "TERMS",
        body: "Updated terms for the test run. Please read and accept again.",
      });
    expect(pub.status).toBe(201);
    expect(pub.body.data.version).toBeGreaterThan(1);

    // gated now
    const gated = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(gated.status).toBe(403);
    expect(gated.body.error.code).toBe("TERMS_ACCEPTANCE_REQUIRED");

    // still can read current texts and me
    const texts = await request(app).get(
      "/api/v1/consent-texts/current?college_code=DEMO",
    );
    expect(texts.status).toBe(200);

    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(me.status).toBe(200);

    // accept with the current ids
    const ids = texts.body.data
      .filter((t: { type: string }) => t.type !== "DRIVE_SHARE")
      .map((t: { id: string }) => t.id);

    const accept = await request(app)
      .post("/api/v1/consents/accept")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ consent_text_ids: ids });
    expect(accept.status).toBe(200);

    const after = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(after.status).toBe(200);

    // dept also re-accepts so later dept tests keep working
    await request(app)
      .post("/api/v1/consents/accept")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ consent_text_ids: ids });
  });

  it("accept with old version id gives 400", async () => {
    const oldRows = await db
      .select()
      .from(consentTexts)
      .where(
        and(
          eq(consentTexts.type, "TERMS"),
          eq(consentTexts.isCurrent, false),
        ),
      )
      .limit(1);

    const res = await request(app)
      .post("/api/v1/consents/accept")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ consent_text_ids: [oldRows[0].id] });
    expect(res.status).toBe(400);
  });

  it("student cannot publish consent texts", async () => {
    const res = await request(app)
      .post("/api/v1/dept/consent-texts")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        type: "TERMS",
        body: "Student trying to publish terms, should be blocked.",
      });
    expect(res.status).toBe(403);
  });

  it("my consents returns history", async () => {
    const res = await request(app)
      .get("/api/v1/consents")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });
});

describe("masters", () => {
  it("dept creates department, same code again gives 409", async () => {
    const code = `T${String(ts).slice(-6)}`;

    const res = await request(app)
      .post("/api/v1/dept/masters/departments")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ code, name: "Test Department" });
    expect(res.status).toBe(201);

    const again = await request(app)
      .post("/api/v1/dept/masters/departments")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ code, name: "Test Department" });
    expect(again.status).toBe(409);
  });

  it("student cannot create masters", async () => {
    const res = await request(app)
      .post("/api/v1/dept/masters/skills")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ name: "Hacking" });
    expect(res.status).toBe(403);
  });

  it("student reads departments of own college", async () => {
    const res = await request(app)
      .get("/api/v1/masters/departments")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    const codes = res.body.data.map((d: { code: string }) => d.code);
    expect(codes).toContain("CSE");
  });

  it("deactivate department hides it from list", async () => {
    const code = `D${String(ts).slice(-6)}`;

    const created = await request(app)
      .post("/api/v1/dept/masters/departments")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ code, name: "Soon Hidden" });

    const off = await request(app)
      .patch(`/api/v1/dept/masters/departments/${created.body.data.id}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ is_active: false });
    expect(off.status).toBe(200);

    const list = await request(app)
      .get("/api/v1/masters/departments")
      .set("Authorization", `Bearer ${studentToken}`);
    const codes = list.body.data.map((d: { code: string }) => d.code);
    expect(codes).not.toContain(code);
  });

  it("bad uuid on patch gives 404 not 500", async () => {
    const res = await request(app)
      .patch("/api/v1/dept/masters/skills/not-a-uuid")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ is_active: false });
    expect([400, 404]).toContain(res.status);
  });
});

describe("student profile", () => {
  it("new student profile is empty with missing fields", async () => {
    const fresh = await makeStudent("fresh");

    const res = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${fresh.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.cgpa).toBeNull();
    expect(res.body.data.missing_fields).toContain("cgpa");
    expect(res.body.data.missing_fields).toContain("roll_number");
  });

  it("patch cgpa sets verification UNVERIFIED", async () => {
    const res = await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ cgpa: 8.4, roll_number: `R${ts}`, department_id: cseId, batch_id: batchId });
    expect(res.status).toBe(200);
    expect(res.body.data.cgpa).toBe(8.4);
    expect(res.body.data.verification.CGPA).toBe("UNVERIFIED");
    expect(res.body.data.department.code).toBe("CSE");
  });

  it("patch cgpa 11 gives 400", async () => {
    const res = await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ cgpa: 11 });
    expect(res.status).toBe(400);
  });

  it("patch cgpa as string gives 400", async () => {
    const res = await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ cgpa: "eight" });
    expect(res.status).toBe(400);
  });

  it("patch department of another college gives 404", async () => {
    const otherCollege = await db
      .insert(colleges)
      .values({ name: "Other College", code: `OT${String(ts).slice(-4)}` })
      .returning();

    const otherDept = await db
      .insert(departments)
      .values({ collegeId: otherCollege[0].id, code: "XYZ", name: "Other Dept" })
      .returning();

    const res = await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ department_id: otherDept[0].id });
    expect(res.status).toBe(404);
  });

  it("patch roll number already taken gives 409", async () => {
    const other = await makeStudent("roll");

    const res = await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${other.token}`)
      .send({ roll_number: `R${ts}` });
    expect(res.status).toBe(409);
  });

  it("dept token on student profile gives 403", async () => {
    const res = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(403);
  });

  it("editing a VERIFIED field resets it to UNVERIFIED", async () => {
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.email, studentEmail));

    await db
      .update(profileFieldVerifications)
      .set({ status: "VERIFIED" })
      .where(
        and(
          eq(profileFieldVerifications.studentId, userRows[0].id),
          eq(profileFieldVerifications.fieldKey, "CGPA"),
        ),
      );

    const res = await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ cgpa: 8.9 });
    expect(res.status).toBe(200);
    expect(res.body.data.verification.CGPA).toBe("UNVERIFIED");
  });
});

describe("skills", () => {
  it("put skills then profile shows them", async () => {
    const res = await request(app)
      .put("/api/v1/student/skills")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ skill_ids: skillIds });
    expect(res.status).toBe(200);
    expect(res.body.data.skills.length).toBe(3);

    const profile = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(profile.body.data.skills.length).toBe(3);
    expect(profile.body.data.missing_fields).not.toContain("skills");
  });

  it("put with fake skill id gives 400 and keeps old skills", async () => {
    const res = await request(app)
      .put("/api/v1/student/skills")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        skill_ids: [...skillIds, "00000000-0000-7000-8000-000000000000"],
      });
    expect(res.status).toBe(400);

    const profile = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(profile.body.data.skills.length).toBe(3);
  });

  it("put empty list clears skills", async () => {
    const res = await request(app)
      .put("/api/v1/student/skills")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ skill_ids: [] });
    expect(res.status).toBe(200);
    expect(res.body.data.skills.length).toBe(0);
  });
});
