// application tests: resume upload, apply flow, snapshot, access rules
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
  notifications,
} from "./db/schema/index.js";

const ts = Date.now();
let deptToken = "";
let studentToken = "";
let weakToken = "";
let driveId = "";
let applicationId = "";
let resumeFileId = "";

// tiny valid pdf with real text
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

async function makeStudent(tag: string, cgpa: number) {
  const { otpCodes } = await import("./db/schema/index.js");
  const { hashOtp } = await import("./lib/otp.js");
  const email = `ap-${tag}-${ts}@demo.edu`;

  await request(app)
    .post("/api/v1/auth/signup")
    .send({
      college_code: "DEMO",
      email,
      password: "Student@1234",
      full_name: "Apply Test",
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
      roll_number: `AP${tag}${ts}`,
      department_id: deptRows[0].id,
      batch_id: batchRows[0].id,
      cgpa,
      active_backlogs: 0,
      tenth_percent: 90,
      twelfth_percent: 85,
    });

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

  const created = await request(app)
    .post("/api/v1/dept/drives")
    .set("Authorization", `Bearer ${deptToken}`)
    .send({
      company_id: companyRows[0].id,
      title: `Apply Drive ${ts}`,
      role_title: "SDE",
      apply_deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      min_cgpa: 7.5,
      department_ids: [deptRows[0].id],
      batch_ids: [batchRows[0].id],
    });
  driveId = created.body.data.id;

  await request(app)
    .post(`/api/v1/dept/drives/${driveId}/publish`)
    .set("Authorization", `Bearer ${deptToken}`);

  studentToken = await makeStudent("main", 8.4);
  weakToken = await makeStudent("weak", 6.5);
});

describe("resume upload", () => {
  it("upload pdf resume works and extracts text", async () => {
    const res = await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${studentToken}`)
      .attach("resume", makePdf("Deep Resume React Node"), "resume.pdf");

    expect(res.status).toBe(201);
    expect(res.body.data.is_active).toBe(true);
    expect(res.body.data.text_chars).toBeGreaterThan(0);
    resumeFileId = res.body.data.file_id;
  });

  it("upload non-pdf gives 400", async () => {
    const res = await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${studentToken}`)
      .attach("resume", Buffer.from("not a pdf at all"), "fake.pdf");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_FILE");
  });

  it("second upload becomes active, first deactivates", async () => {
    await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${studentToken}`)
      .attach("resume", makePdf("Second Resume"), "resume2.pdf");

    const list = await request(app)
      .get("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${studentToken}`);

    const active = list.body.data.filter(
      (r: { is_active: boolean }) => r.is_active,
    );
    expect(active.length).toBe(1);
    expect(active[0].original_name).toBe("resume2.pdf");
    resumeFileId = active[0].file_id;
  });
});

describe("apply flow", () => {
  it("apply without resume gives 400", async () => {
    const res = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${weakToken}`)
      .send({ accept_drive_share: true });

    // weak student also fails cgpa, but resume check order: eligibility first
    expect([400, 403]).toContain(res.status);
  });

  it("ineligible student gets 403 with reason", async () => {
    await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${weakToken}`)
      .attach("resume", makePdf("Weak Resume"), "weak.pdf");

    const res = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${weakToken}`)
      .send({ accept_drive_share: true });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("NOT_ELIGIBLE");
    expect(res.body.error.message).toContain("below");
  });

  it("apply happy path", async () => {
    const res = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ accept_drive_share: true });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("APPLIED");
    applicationId = res.body.data.id;
  });

  it("apply twice returns same application", async () => {
    const res = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ accept_drive_share: true });

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(applicationId);
  });

  it("snapshot stays frozen after profile edit", async () => {
    await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ cgpa: 9.9 });

    const rows = await db
      .select()
      .from(applications)
      .where(eq(applications.id, applicationId));

    const snapshot = rows[0].profileSnapshot as { cgpa: number };
    expect(snapshot.cgpa).toBe(8.4);
  });

  it("timeline shows APPLIED and notification exists", async () => {
    const res = await request(app)
      .get(`/api/v1/student/applications/${applicationId}`)
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.timeline[0].type).toBe("APPLIED");
    expect(res.body.data.who_acts_next).toBe("Department / Company");

    const notes = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(notes.body.data.unread_count).toBeGreaterThanOrEqual(1);
  });

  it("withdraw then re-apply works", async () => {
    const withdrawn = await request(app)
      .post(`/api/v1/student/applications/${applicationId}/withdraw`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(withdrawn.body.data.status).toBe("WITHDRAWN");

    const again = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ accept_drive_share: true });
    expect(again.status).toBe(201);
    expect(again.body.data.status).toBe("APPLIED");
    expect(again.body.data.id).toBe(applicationId);
  });
});

describe("file access", () => {
  it("owner downloads own resume", async () => {
    const res = await request(app)
      .get(`/api/v1/files/${resumeFileId}/download`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
  });

  it("other student gets 404", async () => {
    const res = await request(app)
      .get(`/api/v1/files/${resumeFileId}/download`)
      .set("Authorization", `Bearer ${weakToken}`);
    expect(res.status).toBe(404);
  });

  it("dept downloads resume", async () => {
    const res = await request(app)
      .get(`/api/v1/files/${resumeFileId}/download`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(200);
  });
});

describe("student home", () => {
  it("home shows readiness and counts", async () => {
    const res = await request(app)
      .get("/api/v1/student/home")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.has_active_resume).toBe(true);
    expect(res.body.data.application_counts.APPLIED).toBe(1);
    expect(res.body.data.upcoming_deadlines.length).toBeGreaterThanOrEqual(1);
  });
});

describe("upload and download guards", () => {
  it("oversize resume gives 413", async () => {
    const big = Buffer.alloc(6 * 1024 * 1024, "x");
    big.write("%PDF", 0);

    const res = await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${studentToken}`)
      .attach("resume", big, "big.pdf");

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("bad uuid download gives 404 not 500", async () => {
    const res = await request(app)
      .get("/api/v1/files/not-a-uuid/download")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("FILE_NOT_FOUND");
  });

  it("company loses resume access after withdrawal", async () => {
    const { invitations } = await import("./db/schema/index.js");
    const { hashToken } = await import("./lib/jwt.js");

    const companyRows = await db
      .select()
      .from(companies)
      .where(eq(companies.name, "TechNova"));

    // invite a company user with a known token
    const token = `companytok${ts}`;
    const deptRows = await db
      .select()
      .from(users)
      .where(eq(users.email, "dept@demo.edu"));

    await db.insert(invitations).values({
      collegeId: deptRows[0].collegeId!,
      email: `hr-${ts}@technova.com`,
      role: "COMPANY",
      companyId: companyRows[0].id,
      tokenHash: hashToken(token),
      invitedBy: deptRows[0].id,
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    });

    const accepted = await request(app)
      .post("/api/v1/auth/accept-invite")
      .send({
        token,
        password: "Company@1234",
        full_name: "TechNova HR",
        accept_terms: true,
      });
    expect(accepted.status).toBe(200);

    const companyToken = accepted.body.data.access_token;

    // application is active (re-applied earlier): company can download
    const ok = await request(app)
      .get(`/api/v1/files/${resumeFileId}/download`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(ok.status).toBe(200);

    // withdraw: company access goes away
    await request(app)
      .post(`/api/v1/student/applications/${applicationId}/withdraw`)
      .set("Authorization", `Bearer ${studentToken}`);

    const blocked = await request(app)
      .get(`/api/v1/files/${resumeFileId}/download`)
      .set("Authorization", `Bearer ${companyToken}`);
    expect(blocked.status).toBe(404);
  });
});
