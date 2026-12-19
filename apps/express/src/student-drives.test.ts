// student drives tests: visibility, eligibility answers, match, can_apply
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { eq } from "drizzle-orm";
import app from "./app.js";
import db from "./db/index.js";
import {
  users,
  companies,
  departments,
  batches,
  skills,
} from "./db/schema/index.js";

const ts = Date.now();
let deptToken = "";
let goodToken = "";
let weakToken = "";
let publishedId = "";
let draftId = "";

function future(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

// make a student and fill the profile
async function makeStudent(tag: string, cgpa: number, skillIds: string[]) {
  const { otpCodes } = await import("./db/schema/index.js");
  const { hashOtp } = await import("./lib/otp.js");
  const email = `sd-${tag}-${ts}@demo.edu`;

  await request(app)
    .post("/api/v1/auth/signup")
    .send({
      college_code: "DEMO",
      email,
      password: "Student@1234",
      full_name: "Drive Test",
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

  const verify = await request(app)
    .post("/api/v1/auth/verify-otp")
    .send({ email, code: "123456" });

  const token = verify.body.data.access_token;

  const deptRows = await db
    .select()
    .from(departments)
    .where(eq(departments.code, "CSE"));
  const batchRows = await db.select().from(batches).limit(1);

  await request(app)
    .patch("/api/v1/student/profile")
    .set("Authorization", `Bearer ${token}`)
    .send({
      roll_number: `SD${tag}${ts}`,
      department_id: deptRows[0].id,
      batch_id: batchRows[0].id,
      cgpa,
      active_backlogs: 0,
      tenth_percent: 90,
      twelfth_percent: 85,
    });

  if (skillIds.length > 0) {
    await request(app)
      .put("/api/v1/student/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({ skill_ids: skillIds });
  }

  return token;
}

beforeAll(async () => {
  const deptRes = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = deptRes.body.data.access_token;

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.name, "TechNova"));
  const deptRows = await db
    .select()
    .from(departments)
    .where(eq(departments.code, "CSE"));
  const batchRows = await db.select().from(batches).limit(1);
  const skillRows = await db.select().from(skills).limit(2);
  const skillIds = skillRows.map((s) => s.id);

  // published drive: cgpa 7.5+, 2 listed skills
  const created = await request(app)
    .post("/api/v1/dept/drives")
    .set("Authorization", `Bearer ${deptToken}`)
    .send({
      company_id: companyRows[0].id,
      title: `Student Drive ${ts}`,
      role_title: "SDE",
      apply_deadline: future(7),
      min_cgpa: 7.5,
      department_ids: [deptRows[0].id],
      batch_ids: [batchRows[0].id],
      skill_ids: skillIds,
    });
  publishedId = created.body.data.id;

  await request(app)
    .post(`/api/v1/dept/drives/${publishedId}/publish`)
    .set("Authorization", `Bearer ${deptToken}`);

  // draft drive stays hidden
  const draft = await request(app)
    .post("/api/v1/dept/drives")
    .set("Authorization", `Bearer ${deptToken}`)
    .send({
      company_id: companyRows[0].id,
      title: `Hidden Draft ${ts}`,
      role_title: "SDE",
      apply_deadline: future(7),
      department_ids: [deptRows[0].id],
      batch_ids: [batchRows[0].id],
    });
  draftId = draft.body.data.id;

  goodToken = await makeStudent("good", 8.4, skillIds);
  weakToken = await makeStudent("weak", 6.5, []);
});

describe("student drives", () => {
  it("eligible student sees drive with pass reasons and match", async () => {
    const res = await request(app)
      .get(`/api/v1/student/drives/${publishedId}`)
      .set("Authorization", `Bearer ${goodToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.eligible).toBe(true);
    expect(res.body.data.can_apply).toBe(true);
    expect(res.body.data.match.text).toBe("2 of 2 listed skills");
    expect(res.body.data.deadline_ist).toContain("IST");
    expect(res.body.data.time_left).toContain("days left");
  });

  it("weak student sees fail reason in words", async () => {
    const res = await request(app)
      .get(`/api/v1/student/drives/${publishedId}`)
      .set("Authorization", `Bearer ${weakToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.eligible).toBe(false);
    expect(res.body.data.can_apply).toBe(false);
    const cgpa = res.body.data.reasons.find(
      (r: { rule: string }) => r.rule === "CGPA",
    );
    expect(cgpa.passed).toBe(false);
    expect(cgpa.message).toContain("below");
    expect(res.body.data.match.text).toBe("0 of 2 listed skills");
  });

  it("draft drive is invisible to students", async () => {
    const res = await request(app)
      .get(`/api/v1/student/drives/${draftId}`)
      .set("Authorization", `Bearer ${goodToken}`);
    expect(res.status).toBe(404);

    const list = await request(app)
      .get("/api/v1/student/drives")
      .set("Authorization", `Bearer ${goodToken}`);
    const ids = list.body.data.map((d: { id: string }) => d.id);
    expect(ids).toContain(publishedId);
    expect(ids).not.toContain(draftId);
  });

  it("dept token on student drives gives 403", async () => {
    const res = await request(app)
      .get("/api/v1/student/drives")
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(403);
  });

  it("bad uuid gives 404", async () => {
    const res = await request(app)
      .get("/api/v1/student/drives/nope")
      .set("Authorization", `Bearer ${goodToken}`);
    expect(res.status).toBe(404);
  });
});
