// drive tests: create, lifecycle, deadline rules, eligibility edits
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
  driveChangeLog,
} from "./db/schema/index.js";

const ts = Date.now();
let deptToken = "";
let studentToken = "";
let companyId = "";
let cseId = "";
let batchId = "";
let skillId = "";
let driveId = "";

function future(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

beforeAll(async () => {
  const deptRes = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = deptRes.body.data.access_token;

  const studentRes = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "student@demo.edu", password: "Student@1234" });
  studentToken = studentRes.body.data.access_token;

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.name, "TechNova"));
  companyId = companyRows[0].id;

  const deptRows = await db
    .select()
    .from(departments)
    .where(eq(departments.code, "CSE"));
  cseId = deptRows[0].id;

  const batchRows = await db.select().from(batches).limit(1);
  batchId = batchRows[0].id;

  const skillRows = await db.select().from(skills).limit(1);
  skillId = skillRows[0].id;
});

describe("drive create", () => {
  it("dept creates draft drive", async () => {
    const res = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: companyId,
        title: `SDE Drive ${ts}`,
        role_title: "Software Engineer",
        package_min_lpa: 6,
        package_max_lpa: 10,
        apply_deadline: future(10),
        min_cgpa: 7.5,
        max_backlogs: 1,
        department_ids: [cseId],
        batch_ids: [batchId],
        skill_ids: [skillId],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("DRAFT");
    expect(res.body.data.company.name).toBe("TechNova");
    expect(res.body.data.departments[0].code).toBe("CSE");
    driveId = res.body.data.id;
  });

  it("create with fake company gives 404", async () => {
    const res = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: "00000000-0000-7000-8000-000000000000",
        title: "Ghost Drive",
        role_title: "X",
        apply_deadline: future(5),
        department_ids: [cseId],
        batch_ids: [batchId],
      });

    expect(res.status).toBe(404);
  });

  it("create with fake department gives 404", async () => {
    const res = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: companyId,
        title: "Ghost Dept Drive",
        role_title: "X",
        apply_deadline: future(5),
        department_ids: ["00000000-0000-7000-8000-000000000000"],
        batch_ids: [batchId],
      });

    expect(res.status).toBe(404);
  });

  it("student cannot create drive", async () => {
    const res = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        company_id: companyId,
        title: "Student Drive",
        role_title: "X",
        apply_deadline: future(5),
        department_ids: [cseId],
        batch_ids: [batchId],
      });

    expect(res.status).toBe(403);
  });

  it("create with bad cgpa gives 400", async () => {
    const res = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: companyId,
        title: "Bad CGPA Drive",
        role_title: "X",
        apply_deadline: future(5),
        min_cgpa: 15,
        department_ids: [cseId],
        batch_ids: [batchId],
      });

    expect(res.status).toBe(400);
  });
});

describe("drive lifecycle", () => {
  it("publish works, second publish gives 400", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/publish`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("PUBLISHED");

    const again = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/publish`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(again.status).toBe(400);
  });

  it("deadline shrink gives 400, extend works", async () => {
    const shrink = await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ apply_deadline: future(5) });
    expect(shrink.status).toBe(400);
    expect(shrink.body.error.code).toBe("DEADLINE_CANNOT_SHRINK");

    const extend = await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ apply_deadline: future(20) });
    expect(extend.status).toBe(200);
  });

  it("eligibility edit on published without reason gives 400", async () => {
    const res = await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ min_cgpa: 7.0 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("REASON_REQUIRED");
  });

  it("eligibility edit with reason works and logs", async () => {
    const res = await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ min_cgpa: 7.0, reason: "Company relaxed cutoff" });
    expect(res.status).toBe(200);
    expect(res.body.data.min_cgpa).toBe(7.0);

    const logs = await db
      .select()
      .from(driveChangeLog)
      .where(eq(driveChangeLog.driveId, driveId));
    const cgpaLog = logs.find((l) => l.field === "min_cgpa");
    expect(cgpaLog?.reason).toBe("Company relaxed cutoff");
  });

  it("clone makes a draft copy", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/clone`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("DRAFT");
    expect(res.body.data.title).toContain("(copy)");
    expect(res.body.data.departments.length).toBe(1);
  });

  it("close works, edit after close gives 400", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/close`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("CLOSED");

    const edit = await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ title: "Too late" });
    expect(edit.status).toBe(400);
  });

  it("cancel needs reason and works", async () => {
    const created = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: companyId,
        title: `Cancel Me ${ts}`,
        role_title: "X",
        apply_deadline: future(5),
        department_ids: [cseId],
        batch_ids: [batchId],
      });

    const noReason = await request(app)
      .post(`/api/v1/dept/drives/${created.body.data.id}/cancel`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({});
    expect(noReason.status).toBe(400);

    const res = await request(app)
      .post(`/api/v1/dept/drives/${created.body.data.id}/cancel`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ reason: "Company postponed" });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("CANCELLED");
  });

  it("publish with past deadline gives 400", async () => {
    const created = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: companyId,
        title: `Past Drive ${ts}`,
        role_title: "X",
        apply_deadline: new Date(Date.now() - 1000).toISOString(),
        department_ids: [cseId],
        batch_ids: [batchId],
      });

    const res = await request(app)
      .post(`/api/v1/dept/drives/${created.body.data.id}/publish`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("DEADLINE_PASSED");
  });

  it("bad uuid gives 404 not 500", async () => {
    const res = await request(app)
      .get("/api/v1/dept/drives/not-a-uuid")
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(404);
  });
});
