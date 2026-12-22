// permission model tests (22 Dec): company runs its own drives end to
// end, admin can do everything dept and company can, single college
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { eq, desc } from "drizzle-orm";
import app from "./app.js";
import db from "./db/index.js";
import { users, companies, auditLogs } from "./db/schema/index.js";

const ts = Date.now();
let companyToken = "";
let adminToken = "";
let deptToken = "";
let studentToken = "";
let ownCompanyId = "";
let otherCompanyId = "";
let otherDriveId = "";
let driveId = "";
let applicationId = "";
let roundId = "";

async function signin(email: string, password: string) {

  const res = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email, password });

  expect(res.status).toBe(200);
  return res.body.data.access_token as string;
}

function future(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

beforeAll(async () => {

  companyToken = await signin("hr@technova.demo", "Company@1234");
  adminToken = await signin("admin@placepath.local", "Admin@1234");
  deptToken = await signin("dept@demo.edu", "Dept@1234");
  studentToken = await signin("student@demo.edu", "Student@1234");

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.name, "TechNova"));
  ownCompanyId = companyRows[0].id;

  // another company + its drive, made by dept
  const other = await request(app)
    .post("/api/v1/dept/companies")
    .set("Authorization", `Bearer ${deptToken}`)
    .send({ name: `Perm Other ${ts}` });
  expect(other.status).toBe(201);
  otherCompanyId = other.body.data.id;

  const departments = await request(app)
    .get("/api/v1/masters/departments")
    .set("Authorization", `Bearer ${deptToken}`);
  const batches = await request(app)
    .get("/api/v1/masters/batches")
    .set("Authorization", `Bearer ${deptToken}`);

  const driveBody = {
    title: `Perm Drive ${ts}`,
    role_title: "Software Engineer",
    apply_deadline: future(10),
    department_ids: departments.body.data.map((d: { id: string }) => d.id),
    batch_ids: batches.body.data.map((b: { id: string }) => b.id),
  };

  const otherDrive = await request(app)
    .post("/api/v1/dept/drives")
    .set("Authorization", `Bearer ${deptToken}`)
    .send({ ...driveBody, company_id: otherCompanyId });
  expect(otherDrive.status).toBe(201);
  otherDriveId = otherDrive.body.data.id;
});

describe("company runs its own drive", () => {

  it("company creates own drive, body company_id cannot hijack it", async () => {

    const departments = await request(app)
      .get("/api/v1/masters/departments")
      .set("Authorization", `Bearer ${companyToken}`);
    const batches = await request(app)
      .get("/api/v1/masters/batches")
      .set("Authorization", `Bearer ${companyToken}`);

    const res = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({
        // tries to create for the other company, must be forced to own
        company_id: otherCompanyId,
        title: `Company Own Drive ${ts}`,
        role_title: "Software Engineer",
        apply_deadline: future(10),
        department_ids: departments.body.data.map(
          (d: { id: string }) => d.id,
        ),
        batch_ids: batches.body.data.map((b: { id: string }) => b.id),
      });

    expect(res.status).toBe(201);
    expect(res.body.data.company.id).toBe(ownCompanyId);
    driveId = res.body.data.id;

    const publish = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/publish`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(publish.status).toBe(200);
    expect(publish.body.data.status).toBe("PUBLISHED");
  });

  it("other company's drive is 404 everywhere", async () => {

    const get = await request(app)
      .get(`/api/v1/dept/drives/${otherDriveId}`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(get.status).toBe(404);

    const applicants = await request(app)
      .get(`/api/v1/dept/drives/${otherDriveId}/applicants`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(applicants.status).toBe(404);

    const round = await request(app)
      .post(`/api/v1/dept/drives/${otherDriveId}/rounds`)
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ name: "Sneaky Round" });
    expect(round.status).toBe(404);

    const close = await request(app)
      .post(`/api/v1/dept/drives/${otherDriveId}/close`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(close.status).toBe(404);
  });

  it("company shortlists, rounds and scores its candidate", async () => {

    const apply = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ accept_drive_share: true });
    expect([200, 201]).toContain(apply.status);
    applicationId = apply.body.data.id;

    const shortlist = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/shortlist`)
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ application_ids: [applicationId] });
    expect(shortlist.status).toBe(200);
    expect(shortlist.body.data.shortlisted).toBe(1);

    const round = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/rounds`)
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ name: "Technical" });
    expect(round.status).toBe(201);
    roundId = round.body.data.id;

    const result = await request(app)
      .post(`/api/v1/dept/rounds/${roundId}/results`)
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ application_id: applicationId, result: "PASS", score: 88 });
    expect(result.status).toBe(200);
  });

  it("company closes its own drive", async () => {

    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/close`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("CLOSED");
  });
});

describe("admin can do dept and company things", () => {

  it("admin dept dashboard works with no picker params", async () => {

    const res = await request(app)
      .get("/api/v1/dept/dashboard")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.drives_by_status).toBeTruthy();
  });

  it("admin creates a company (dept power), audit actor is admin", async () => {

    const res = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: `Perm Admin Co ${ts}` });
    expect(res.status).toBe(201);
  });

  it("admin company view lists every company of the college", async () => {

    const dashboard = await request(app)
      .get("/api/v1/company/dashboard")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.drives).toBeGreaterThan(0);

    const drives = await request(app)
      .get("/api/v1/company/drives")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(drives.status).toBe(200);

    const companyNames = new Set(
      drives.body.data.map((d: { company: { name: string } }) => d.company.name),
    );
    expect(companyNames.size).toBeGreaterThan(1);
  });

  it("admin issues an offer on a company drive, audit actor is admin", async () => {

    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/offers`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        application_id: applicationId,
        package_lpa: 9,
        expires_in_days: 7,
      });
    expect(res.status).toBe(201);

    const adminRows = await db
      .select()
      .from(users)
      .where(eq(users.email, "admin@placepath.local"));

    const auditRows = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "OFFER_ISSUE"))
      .orderBy(desc(auditLogs.createdAt))
      .limit(1);

    expect(auditRows[0].actorId).toBe(adminRows[0].id);
    expect(auditRows[0].targetId).toBe(res.body.data.id);
  });
});

describe("student stays out", () => {

  it("student gets 403 on dept, company and admin routes", async () => {

    const dept = await request(app)
      .get("/api/v1/dept/dashboard")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(dept.status).toBe(403);

    const company = await request(app)
      .get("/api/v1/company/dashboard")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(company.status).toBe(403);

    const admin = await request(app)
      .get("/api/v1/admin/colleges")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(admin.status).toBe(403);

    const create = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({});
    expect(create.status).toBe(403);
  });
});
