// prepare hub tests: student library, progress, dept crud, tenancy
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const { default: app } = await import("./app.js");
const { seed } = await import("./db/seed.js");

let studentToken = "";
let deptToken = "";
let resourceId = "";
let createdId = "";

beforeAll(async () => {

  // seed twice: second run must not duplicate resources
  await seed();
  await seed();

  const student = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "student@demo.edu", password: "Student@1234" });
  studentToken = student.body.data.access_token;

  const dept = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = dept.body.data.access_token;
});

describe("prepare hub", () => {

  it("student sees the seeded library with category counts", async () => {

    const res = await request(app)
      .get("/api/v1/student/prepare/resources")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.resources.length).toBeGreaterThanOrEqual(47);
    expect(res.body.data.categories.DSA.total).toBe(8);
    resourceId = res.body.data.resources[0].id;
  });

  it("category filter works", async () => {

    const res = await request(app)
      .get("/api/v1/student/prepare/resources?category=SQL")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.resources.length).toBe(5);
    expect(res.body.data.resources[0].skillName).toBe("SQL");
  });

  it("progress toggle saves and shows in the list", async () => {

    const put = await request(app)
      .put(`/api/v1/student/prepare/resources/${resourceId}/progress`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ status: "DONE" });

    expect(put.status).toBe(200);

    const res = await request(app)
      .get("/api/v1/student/prepare/resources")
      .set("Authorization", `Bearer ${studentToken}`);

    const row = res.body.data.resources.find((r: any) => r.id === resourceId);
    expect(row.status).toBe("DONE");
  });

  it("bad status is rejected", async () => {

    const res = await request(app)
      .put(`/api/v1/student/prepare/resources/${resourceId}/progress`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ status: "MAYBE" });

    expect(res.status).toBe(400);
  });

  it("dept creates a company-tagged resource, student sees it in the pack", async () => {

    const list = await request(app)
      .get("/api/v1/dept/prepare/resources")
      .set("Authorization", `Bearer ${deptToken}`);

    expect(list.status).toBe(200);
    const company = list.body.data.companies[0];
    expect(company).toBeTruthy();

    const created = await request(app)
      .post("/api/v1/dept/prepare/resources")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        title: "Test Company Pattern Sheet",
        url: "https://example.com/pattern",
        description: "Round pattern for the test company",
        category: "COMPANY",
        type: "ARTICLE",
        difficulty: "INTERMEDIATE",
        companyId: company.id,
        isFree: true,
      });

    expect(created.status).toBe(201);
    createdId = created.body.data.id;

    const pack = await request(app)
      .get(`/api/v1/student/prepare/resources?company_id=${company.id}`)
      .set("Authorization", `Bearer ${studentToken}`);

    expect(pack.status).toBe(200);
    const row = pack.body.data.resources.find((r: any) => r.id === createdId);
    expect(row).toBeTruthy();
    expect(row.companyName).toBe(company.name);
  });

  it("dept rejects a bad url", async () => {

    const res = await request(app)
      .post("/api/v1/dept/prepare/resources")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        title: "Bad URL Resource",
        url: "not-a-url",
        category: "DSA",
        type: "WEBSITE",
        difficulty: "BEGINNER",
      });

    expect(res.status).toBe(400);
  });

  it("student cannot use dept routes", async () => {

    const res = await request(app)
      .get("/api/v1/dept/prepare/resources")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
  });

  it("deactivated resource disappears for students", async () => {

    const del = await request(app)
      .delete(`/api/v1/dept/prepare/resources/${createdId}`)
      .set("Authorization", `Bearer ${deptToken}`);

    expect(del.status).toBe(200);

    const res = await request(app)
      .get("/api/v1/student/prepare/resources?category=COMPANY")
      .set("Authorization", `Bearer ${studentToken}`);

    const row = res.body.data.resources.find((r: any) => r.id === createdId);
    expect(row).toBeUndefined();
  });
});
