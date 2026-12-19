// company tests: create, list, edit, and the invite link
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { eq } from "drizzle-orm";
import app from "./app.js";
import db from "./db/index.js";
import { users, invitations } from "./db/schema/index.js";
import { hashToken } from "./lib/jwt.js";

const ts = Date.now();
let deptToken = "";
let studentToken = "";
let companyId = "";

// helper: make a fresh verified student, return the token
async function makeStudent(tag: string) {
  const { otpCodes } = await import("./db/schema/index.js");
  const { hashOtp } = await import("./lib/otp.js");
  const email = `co-${tag}-${ts}@demo.edu`;

  await request(app)
    .post("/api/v1/auth/signup")
    .send({
      college_code: "DEMO",
      email,
      password: "Student@1234",
      full_name: "Company Test",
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

  return res.body.data.access_token;
}

beforeAll(async () => {
  const deptRes = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = deptRes.body.data.access_token;

  studentToken = await makeStudent("main");
});

describe("companies crud", () => {
  it("dept creates company", async () => {
    const res = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: `Acme ${ts}`, sector: "IT", website: "https://acme.example" });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe(`Acme ${ts}`);
    companyId = res.body.data.id;
  });

  it("duplicate name gives 409", async () => {
    const res = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: `Acme ${ts}` });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("COMPANY_EXISTS");
  });

  it("student cannot create company", async () => {
    const res = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ name: "StudentCo" });

    expect(res.status).toBe(403);
  });

  it("dept lists own companies", async () => {
    const res = await request(app)
      .get("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${deptToken}`);

    expect(res.status).toBe(200);
    const names = res.body.data.map((c: { name: string }) => c.name);
    expect(names).toContain(`Acme ${ts}`);
    expect(names).toContain("TechNova");
  });

  it("patch company works, bad uuid gives 404", async () => {
    const res = await request(app)
      .patch(`/api/v1/dept/companies/${companyId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ sector: "Software" });
    expect(res.status).toBe(200);
    expect(res.body.data.sector).toBe("Software");

    const bad = await request(app)
      .patch("/api/v1/dept/companies/not-a-uuid")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ sector: "X" });
    expect(bad.status).toBe(404);
  });

  it("patch with duplicate name gives 409", async () => {
    const res = await request(app)
      .patch(`/api/v1/dept/companies/${companyId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: "TechNova" });

    expect(res.status).toBe(409);
  });
});

describe("company invite link", () => {
  it("company invite without company_id gives 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ email: `noco-${ts}@company.example`, role: "COMPANY" });

    expect(res.status).toBe(400);
  });

  it("company invite with fake company_id gives 404", async () => {
    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        email: `fake-${ts}@company.example`,
        role: "COMPANY",
        company_id: "00000000-0000-7000-8000-000000000000",
      });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("COMPANY_NOT_FOUND");
  });

  it("accept company invite links user to company", async () => {
    // put an invite directly in db with a known token
    const deptRows = await db
      .select()
      .from(users)
      .where(eq(users.email, "dept@demo.edu"));

    const collegeId = deptRows[0].collegeId!;

    await db.insert(invitations).values({
      collegeId,
      companyId,
      email: `hr-${ts}@company.example`,
      role: "COMPANY",
      tokenHash: hashToken(`known-test-token-${ts}`),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      invitedBy: deptRows[0].id,
    });

    const res = await request(app)
      .post("/api/v1/auth/accept-invite")
      .send({
        token: `known-test-token-${ts}`,
        password: "Company@1234",
        full_name: "Acme HR",
        accept_terms: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe("COMPANY");
    expect(res.body.data.user.company_id).toBe(companyId);
  });

  it("department invite still works without company", async () => {
    const adminRes = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: "admin@placepath.local", password: "Admin@1234" });

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${adminRes.body.data.access_token}`)
      .send({
        email: `newdept-${ts}@demo.edu`,
        role: "COLLEGE_DEPARTMENT",
        college_code: "DEMO",
      });

    expect(res.status).toBe(201);
  });
});
