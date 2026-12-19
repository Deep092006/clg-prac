// operations tests: shortlist, rounds, offers, company, exports, jobs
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
  applications,
  drives,
  offers,
  invitations,
} from "./db/schema/index.js";
import { runJobs } from "./lib/jobs.js";

const ts = Date.now();
let deptToken = "";
let companyToken = "";
let s1Token = "";
let s2Token = "";
let driveId = "";
let driveBId = "";
let app1Id = "";
let app2Id = "";
let app1BId = "";
let roundId = "";
let offerId = "";

function makePdf(text: string) {
  const stream = `BT /F1 24 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

async function makeStudent(tag: string) {
  const { otpCodes } = await import("./db/schema/index.js");
  const { hashOtp } = await import("./lib/otp.js");
  const email = `op-${tag}-${ts}@demo.edu`;

  await request(app)
    .post("/api/v1/auth/signup")
    .send({
      college_code: "DEMO",
      email,
      password: "Student@1234",
      full_name: `Ops ${tag}`,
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
      roll_number: `OP${tag}${ts}`,
      department_id: deptRows[0].id,
      batch_id: batchRows[0].id,
      cgpa: 8.4,
      active_backlogs: 0,
      tenth_percent: 90,
      twelfth_percent: 85,
    });

  await request(app)
    .post("/api/v1/student/resumes")
    .set("Authorization", `Bearer ${token}`)
    .attach("resume", makePdf(`Resume ${tag}`), "resume.pdf");

  return token;
}

async function makeDrive(title: string) {
  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.name, "TechNova"));
  const deptRows = await db
    .select()
    .from(departments)
    .where(eq(departments.code, "CSE"));
  const batchRows = await db.select().from(batches).limit(1);

  const created = await request(app)
    .post("/api/v1/dept/drives")
    .set("Authorization", `Bearer ${deptToken}`)
    .send({
      company_id: companyRows[0].id,
      title,
      role_title: "SDE",
      apply_deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      min_cgpa: 7.5,
      department_ids: [deptRows[0].id],
      batch_ids: [batchRows[0].id],
    });

  await request(app)
    .post(`/api/v1/dept/drives/${created.body.data.id}/publish`)
    .set("Authorization", `Bearer ${deptToken}`);

  return created.body.data.id;
}

beforeAll(async () => {
  const deptRes = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = deptRes.body.data.access_token;

  driveId = await makeDrive(`Ops Drive ${ts}`);
  driveBId = await makeDrive(`Ops Drive B ${ts}`);

  s1Token = await makeStudent("one");
  s2Token = await makeStudent("two");

  const a1 = await request(app)
    .post(`/api/v1/student/drives/${driveId}/apply`)
    .set("Authorization", `Bearer ${s1Token}`)
    .send({ accept_drive_share: true });
  app1Id = a1.body.data.id;

  const a1b = await request(app)
    .post(`/api/v1/student/drives/${driveBId}/apply`)
    .set("Authorization", `Bearer ${s1Token}`)
    .send({ accept_drive_share: true });
  app1BId = a1b.body.data.id;

  const a2 = await request(app)
    .post(`/api/v1/student/drives/${driveId}/apply`)
    .set("Authorization", `Bearer ${s2Token}`)
    .send({ accept_drive_share: true });
  app2Id = a2.body.data.id;

  // company user via known invite token
  const { hashToken } = await import("./lib/jwt.js");
  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.name, "TechNova"));
  const deptUser = await db
    .select()
    .from(users)
    .where(eq(users.email, "dept@demo.edu"));

  const inviteToken = `opscompany${ts}`;
  await db.insert(invitations).values({
    collegeId: deptUser[0].collegeId!,
    email: `ops-hr-${ts}@technova.com`,
    role: "COMPANY",
    companyId: companyRows[0].id,
    tokenHash: hashToken(inviteToken),
    invitedBy: deptUser[0].id,
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
  });

  const accepted = await request(app)
    .post("/api/v1/auth/accept-invite")
    .send({
      token: inviteToken,
      password: "Company@1234",
      full_name: "Ops HR",
      accept_terms: true,
    });
  companyToken = accepted.body.data.access_token;
});

describe("dept operations", () => {
  it("applicants list shows both students", async () => {
    const res = await request(app)
      .get(`/api/v1/dept/drives/${driveId}/applicants`)
      .set("Authorization", `Bearer ${deptToken}`);

    expect(res.status).toBe(200);
    const ids = res.body.data.map((a: { id: string }) => a.id);
    expect(ids).toContain(app1Id);
    expect(ids).toContain(app2Id);
  });

  it("shortlist freezes resume and notifies", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/shortlist`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_ids: [app1Id, app2Id] });

    expect(res.status).toBe(200);
    expect(res.body.data.shortlisted).toBe(2);

    const rows = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(rows[0].status).toBe("SHORTLISTED");
    expect(rows[0].frozenResumeFileId).toBeTruthy();

    const notes = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${s1Token}`);
    const types = notes.body.data.items.map((n: { type: string }) => n.type);
    expect(types).toContain("SHORTLISTED");
  });

  it("shortlist again skips", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/shortlist`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_ids: [app1Id] });

    expect(res.body.data.shortlisted).toBe(0);
    expect(res.body.data.skipped).toBe(1);
  });

  it("round pass moves to IN_ROUNDS, fail rejects", async () => {
    const round = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/rounds`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: "Technical Round" });
    expect(round.status).toBe(201);
    roundId = round.body.data.id;

    const pass = await request(app)
      .post(`/api/v1/dept/rounds/${roundId}/results`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_id: app1Id, result: "PASS", score: 82 });
    expect(pass.status).toBe(200);

    const fail = await request(app)
      .post(`/api/v1/dept/rounds/${roundId}/results`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_id: app2Id, result: "FAIL" });
    expect(fail.status).toBe(200);

    const rows1 = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(rows1[0].status).toBe("IN_ROUNDS");

    const rows2 = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app2Id));
    expect(rows2[0].status).toBe("REJECTED");
  });

  it("student sees next round and confirms attendance", async () => {
    const round2 = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/rounds`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        name: "HR Round",
        scheduled_at: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
      });
    expect(round2.status).toBe(201);
    const round2Id = round2.body.data.id;

    const mine = await request(app)
      .get("/api/v1/student/applications")
      .set("Authorization", `Bearer ${s1Token}`);
    expect(mine.status).toBe(200);
    const myApp = mine.body.data.find(
      (a: { id: string }) => a.id === app1Id,
    );
    expect(myApp.next_round.id).toBe(round2Id);
    expect(myApp.next_round.name).toBe("HR Round");
    expect(myApp.next_round.scheduled_at_ist).toContain("IST");
    expect(myApp.next_round.attendance_confirmed).toBe(false);

    const confirm = await request(app)
      .post(`/api/v1/student/applications/${app1Id}/confirm-attendance`)
      .set("Authorization", `Bearer ${s1Token}`)
      .send({ round_id: round2Id });
    expect(confirm.status).toBe(200);
    expect(confirm.body.data.attendance_confirmed).toBe(true);

    // confirming again stays confirmed, no error
    const again = await request(app)
      .post(`/api/v1/student/applications/${app1Id}/confirm-attendance`)
      .set("Authorization", `Bearer ${s1Token}`)
      .send({ round_id: round2Id });
    expect(again.status).toBe(200);

    const after = await request(app)
      .get("/api/v1/student/applications")
      .set("Authorization", `Bearer ${s1Token}`);
    const afterApp = after.body.data.find(
      (a: { id: string }) => a.id === app1Id,
    );
    expect(afterApp.next_round.attendance_confirmed).toBe(true);

    // another student's application is not visible
    const other = await request(app)
      .post(`/api/v1/student/applications/${app1Id}/confirm-attendance`)
      .set("Authorization", `Bearer ${s2Token}`)
      .send({ round_id: round2Id });
    expect(other.status).toBe(404);
  });

  it("eligibility change flags applications, never auto-rejects", async () => {
    const res = await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ min_cgpa: 9.5, reason: "Company raised the bar" });
    expect(res.status).toBe(200);

    const rows = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(rows[0].flag).toBe("INELIGIBLE_NOW");
    expect(rows[0].status).toBe("IN_ROUNDS");

    // put it back
    await request(app)
      .patch(`/api/v1/dept/drives/${driveId}`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ min_cgpa: 7.5, reason: "Restored" });

    const rowsAfter = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(rowsAfter[0].flag).toBeNull();
  });
});

describe("offers", () => {
  it("issue offer", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/offers`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_id: app1Id, package_lpa: 12, expires_in_days: 7 });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("ISSUED");
    offerId = res.body.data.id;

    const rows = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(rows[0].status).toBe("OFFERED");
  });

  it("extend offer", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/offers/${offerId}/extend`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ days: 3 });
    expect(res.status).toBe(200);
  });

  it("accept offer withdraws other applications", async () => {
    const res = await request(app)
      .post(`/api/v1/student/offers/${offerId}/accept`)
      .set("Authorization", `Bearer ${s1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("ACCEPTED");

    const rowsB = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1BId));
    expect(rowsB[0].status).toBe("WITHDRAWN");

    const rows1 = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(rows1[0].status).toBe("ACCEPTED");
  });

  it("accept twice gives 400", async () => {
    const res = await request(app)
      .post(`/api/v1/student/offers/${offerId}/accept`)
      .set("Authorization", `Bearer ${s1Token}`);
    expect(res.status).toBe(400);
  });
});

describe("company portal", () => {
  it("company sees candidates without withdrawn", async () => {
    const res = await request(app)
      .get(`/api/v1/company/drives/${driveId}/candidates`)
      .set("Authorization", `Bearer ${companyToken}`);

    expect(res.status).toBe(200);
    const ids = res.body.data.map((c: { id: string }) => c.id);
    expect(ids).toContain(app1Id);
  });

  it("company dashboard counts", async () => {
    const res = await request(app)
      .get("/api/v1/company/dashboard")
      .set("Authorization", `Bearer ${companyToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.accepted).toBeGreaterThanOrEqual(1);
  });

  it("student token on company route gives 403", async () => {
    const res = await request(app)
      .get("/api/v1/company/drives")
      .set("Authorization", `Bearer ${s1Token}`);
    expect(res.status).toBe(403);
  });
});

describe("exports and dashboard", () => {
  it("excel export downloads", async () => {
    const res = await request(app)
      .get(`/api/v1/dept/drives/${driveId}/export/applicants.xlsx`)
      .set("Authorization", `Bearer ${deptToken}`)
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on("data", (c: Buffer) => chunks.push(c));
        r.on("end", () => cb(null, Buffer.concat(chunks)));
      });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("spreadsheet");
    expect((res.body as Buffer).length).toBeGreaterThan(1000);
  });

  it("resume zip downloads", async () => {
    const res = await request(app)
      .get(`/api/v1/dept/drives/${driveId}/export/resumes.zip`)
      .set("Authorization", `Bearer ${deptToken}`)
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on("data", (c: Buffer) => chunks.push(c));
        r.on("end", () => cb(null, Buffer.concat(chunks)));
      });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("zip");
    // zip files start with PK
    expect((res.body as Buffer).subarray(0, 2).toString()).toBe("PK");
  });

  it("dept dashboard and audit logs", async () => {
    const dash = await request(app)
      .get("/api/v1/dept/dashboard")
      .set("Authorization", `Bearer ${deptToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.placements_by_branch.CSE).toBeGreaterThanOrEqual(1);

    const logs = await request(app)
      .get("/api/v1/dept/audit-logs")
      .set("Authorization", `Bearer ${deptToken}`);
    expect(logs.status).toBe(200);
    const actions = logs.body.data.map((l: { action: string }) => l.action);
    expect(actions).toContain("SHORTLIST");
    expect(actions).toContain("EXPORT_APPLICANTS");
  });
});

describe("background jobs", () => {
  it("drive auto-closes after deadline", async () => {
    // make a drive whose deadline is already past in db
    const driveRows = await db
      .select()
      .from(drives)
      .where(eq(drives.id, driveBId));

    await db
      .update(drives)
      .set({ applyDeadline: new Date(Date.now() - 60000) })
      .where(eq(drives.id, driveBId));

    const result = await runJobs();
    expect(result.drives_closed).toBeGreaterThanOrEqual(1);

    const after = await db
      .select()
      .from(drives)
      .where(eq(drives.id, driveBId));
    expect(after[0].status).toBe("CLOSED");
    expect(driveRows[0].status).toBe("PUBLISHED");
  });

  it("offer expires and application returns to rounds", async () => {
    // fresh offer for student two on drive B... use drive A app2 is rejected,
    // so make student two apply to drive B? drive B is closed now.
    // use a new drive
    const driveCId = await makeDrive(`Ops Drive C ${ts}`);

    const applied = await request(app)
      .post(`/api/v1/student/drives/${driveCId}/apply`)
      .set("Authorization", `Bearer ${s2Token}`)
      .send({ accept_drive_share: true });
    const appCId = applied.body.data.id;

    await request(app)
      .post(`/api/v1/dept/drives/${driveCId}/shortlist`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_ids: [appCId] });

    const offer = await request(app)
      .post(`/api/v1/dept/drives/${driveCId}/offers`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_id: appCId, package_lpa: 9, expires_in_days: 7 });
    const offerCId = offer.body.data.id;

    // push expiry into the past, then run jobs
    await db
      .update(offers)
      .set({ expiresAt: new Date(Date.now() - 60000) })
      .where(eq(offers.id, offerCId));

    await runJobs();

    const offerRows = await db
      .select()
      .from(offers)
      .where(eq(offers.id, offerCId));
    expect(offerRows[0].status).toBe("EXPIRED");

    const appRows = await db
      .select()
      .from(applications)
      .where(eq(applications.id, appCId));
    expect(appRows[0].status).toBe("IN_ROUNDS");
  });
});
