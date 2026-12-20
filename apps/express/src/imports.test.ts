// bulk import tests: preview validation (step 5.1)
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import ExcelJS from "exceljs";
import app from "./app.js";
import db from "./db/index.js";
import { eq } from "drizzle-orm";
import {
  batches,
  users,
  auditLogs,
  companies,
  departments,
  applications,
  roundResults,
} from "./db/schema/index.js";

const ts = Date.now();
let deptToken = "";
let batchName = "";

beforeAll(async () => {
  const signin = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = signin.body.data.access_token;

  const batchRows = await db.select().from(batches).limit(1);
  batchName = batchRows[0].name;
});

function csvFile(lines: string[]) {
  return Buffer.from(lines.join("\n"), "utf8");
}

describe("students import preview", () => {
  it("valid csv gives valid rows", async () => {
    const csv = csvFile([
      "full_name,email,roll_number,department,batch,cgpa,backlogs,gap_years,skills",
      `Import One,imp1-${ts}@demo.edu,IMP${ts}A,CSE,${batchName},8.5,0,0,"JavaScript, React"`,
      `Import Two,imp2-${ts}@demo.edu,IMP${ts}B,CSE,${batchName},7.9,1,0,SQL`,
    ]);

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "students.csv");

    expect(res.status).toBe(201);
    expect(res.body.data.counts).toEqual({
      total: 2,
      valid: 2,
      duplicate: 0,
      error: 0,
    });
  });

  it("alias headers work", async () => {
    const csv = csvFile([
      "Name,Email Id,Roll No,Branch,Batch Year,CGPA",
      `Alias One,alias1-${ts}@demo.edu,AL${ts},CSE,${batchName},8.1`,
    ]);

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "alias.csv");

    expect(res.status).toBe(201);
    expect(res.body.data.counts.valid).toBe(1);
  });

  it("duplicate roll inside file is marked duplicate", async () => {
    const csv = csvFile([
      "full_name,email,roll_number,department,batch",
      `Dup One,dup1-${ts}@demo.edu,DUP${ts},CSE,${batchName}`,
      `Dup Two,dup2-${ts}@demo.edu,DUP${ts},CSE,${batchName}`,
    ]);

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "dup.csv");

    expect(res.status).toBe(201);
    expect(res.body.data.counts.valid).toBe(1);
    expect(res.body.data.counts.duplicate).toBe(1);
  });

  it("bad cgpa and unknown department are errors", async () => {
    const csv = csvFile([
      "full_name,email,roll_number,department,batch,cgpa",
      `Bad One,bad1-${ts}@demo.edu,BAD${ts}A,CSE,${batchName},15`,
      `Bad Two,bad2-${ts}@demo.edu,BAD${ts}B,XXX,${batchName},8.0`,
    ]);

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "bad.csv");

    expect(res.status).toBe(201);
    expect(res.body.data.counts.error).toBe(2);
    expect(res.body.data.rows[0].message).toContain("CGPA");
    expect(res.body.data.rows[1].message).toContain("Department not found");
  });

  it("missing required column gives 400", async () => {
    const csv = csvFile([
      "full_name,email,department,batch",
      `No Roll,noroll-${ts}@demo.edu,CSE,${batchName}`,
    ]);

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "noroll.csv");

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain("roll_number");
  });

  it("xlsx preview works", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Students");
    sheet.addRow(["full_name", "email", "roll_number", "department", "batch", "cgpa"]);
    sheet.addRow([`Xlsx One`, `xlsx1-${ts}@demo.edu`, `XL${ts}`, "CSE", batchName, 8.8]);
    const buffer = await workbook.xlsx.writeBuffer();

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", Buffer.from(buffer), "students.xlsx");

    expect(res.status).toBe(201);
    expect(res.body.data.counts.valid).toBe(1);
  });

  it("wrong file type gives 400", async () => {
    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", Buffer.from("hello"), "students.txt");

    expect(res.status).toBe(400);
  });

  it("get job returns rows, bad id gives 404", async () => {
    const csv = csvFile([
      "full_name,email,roll_number,department,batch",
      `Job One,job1-${ts}@demo.edu,JOB${ts},CSE,${batchName}`,
    ]);

    const preview = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "job.csv");
    const jobId = preview.body.data.id;

    const res = await request(app)
      .get(`/api/v1/dept/imports/${jobId}`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.rows.length).toBe(1);

    const bad = await request(app)
      .get("/api/v1/dept/imports/not-a-uuid")
      .set("Authorization", `Bearer ${deptToken}`);
    expect(bad.status).toBe(404);
  });
});

describe("students import confirm", () => {
  let jobId = "";
  let tempPassword = "";
  let studentEmail = "";

  it("confirm creates the student", async () => {
    studentEmail = `conf1-${ts}@demo.edu`;
    const csv = csvFile([
      "full_name,email,roll_number,department,batch,cgpa,skills",
      `Confirm One,${studentEmail},CONF${ts},CSE,${batchName},8.6,JavaScript`,
    ]);

    const preview = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "confirm.csv");
    jobId = preview.body.data.id;

    const res = await request(app)
      .post(`/api/v1/dept/imports/${jobId}/confirm`)
      .set("Authorization", `Bearer ${deptToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.imported).toBe(1);
    expect(res.body.data.credentials_available).toBe(true);

    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.email, studentEmail));
    expect(userRows.length).toBe(1);
    expect(userRows[0].mustChangePassword).toBe(true);
  });

  it("confirm twice gives 400", async () => {
    const res = await request(app)
      .post(`/api/v1/dept/imports/${jobId}/confirm`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(res.status).toBe(400);
  });

  it("credentials download works once, then 410", async () => {
    const res = await request(app)
      .get(`/api/v1/dept/imports/${jobId}/credentials`)
      .set("Authorization", `Bearer ${deptToken}`);

    expect(res.status).toBe(200);
    expect(res.text).toContain("roll_number,email,temp_password");
    tempPassword = res.text.trim().split("\n")[1].split(",")[2];
    expect(tempPassword.length).toBe(10);

    const second = await request(app)
      .get(`/api/v1/dept/imports/${jobId}/credentials`)
      .set("Authorization", `Bearer ${deptToken}`);
    expect(second.status).toBe(410);
  });

  it("temp password signin works and hits the change gate", async () => {
    const signin = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: studentEmail, password: tempPassword });
    expect(signin.status).toBe(200);

    const token = signin.body.data.access_token;
    const profile = await request(app)
      .get("/api/v1/student/profile")
      .set("Authorization", `Bearer ${token}`);
    expect(profile.status).toBe(403);
    expect(profile.body.error.code).toBe("PASSWORD_CHANGE_REQUIRED");
  });

  it("expired temp password gives 403 on signin", async () => {
    await db
      .update(users)
      .set({ tempPasswordExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(users.email, studentEmail));

    const signin = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: studentEmail, password: tempPassword });
    expect(signin.status).toBe(403);
    expect(signin.body.error.code).toBe("TEMP_PASSWORD_EXPIRED");
  });

  it("confirm wrote an audit log", async () => {
    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "IMPORT_CONFIRMED"));
    expect(logs.some((l) => l.targetId === jobId)).toBe(true);
  });
});

describe("column mapping", () => {
  it("parse returns headers and suggested mapping", async () => {
    const csv = csvFile([
      "Student Name,Mail,Enrol No,Dept Code,Batch",
      `Map One,map1-${ts}@demo.edu,MAP${ts},CSE,${batchName}`,
    ]);

    const res = await request(app)
      .post("/api/v1/dept/imports/students/parse")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "map.csv");

    expect(res.status).toBe(200);
    expect(res.body.data.headers).toContain("Enrol No");
    expect(res.body.data.suggested_mapping.email).toBe("Mail");
    expect(res.body.data.missing_required).toContain("roll_number");
    expect(res.body.data.sample["Enrol No"]).toBe(`MAP${ts}`);
  });

  it("preview works with a manual mapping", async () => {
    const csv = csvFile([
      "Student Name,Mail,Enrol No,Dept Code,Batch",
      `Map One,map1-${ts}@demo.edu,MAP${ts},CSE,${batchName}`,
    ]);

    const mapping = JSON.stringify({
      full_name: "Student Name",
      email: "Mail",
      roll_number: "Enrol No",
      department: "Dept Code",
      batch: "Batch",
    });

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .field("mapping", mapping)
      .attach("file", csv, "map.csv");

    expect(res.status).toBe(201);
    expect(res.body.data.counts.valid).toBe(1);
  });

  it("manual mapping missing a required field gives 400", async () => {
    const csv = csvFile([
      "Student Name,Mail,Enrol No,Dept Code,Batch",
      `Map Two,map2-${ts}@demo.edu,MAP2${ts},CSE,${batchName}`,
    ]);

    const mapping = JSON.stringify({
      full_name: "Student Name",
      email: "Mail",
      department: "Dept Code",
      batch: "Batch",
    });

    const res = await request(app)
      .post("/api/v1/dept/imports/students/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .field("mapping", mapping)
      .attach("file", csv, "map.csv");

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain("roll_number");
  });
});

describe("round results import", () => {
  let roundId = "";
  let driveId = "";
  let app1Id = "";
  let app2Id = "";
  let roll1 = "";
  let roll2 = "";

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
    const email = `rr-${tag}-${ts}@demo.edu`;
    const roll = `RR${tag}${ts}`;

    await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email,
        password: "Student@1234",
        full_name: `Round ${tag}`,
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

    await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        roll_number: roll,
        department_id: deptRows[0].id,
        batch_id: (await db.select().from(batches).limit(1))[0].id,
        cgpa: 8.4,
        active_backlogs: 0,
      });

    await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${token}`)
      .attach("resume", makePdf(`Resume ${tag}`), "resume.pdf");

    return { token, roll };
  }

  beforeAll(async () => {
    const companyRows = await db
      .select()
      .from(companies)
      .where(eq(companies.name, "TechNova"));
    const deptRows = await db
      .select()
      .from(departments)
      .where(eq(departments.code, "CSE"));

    const created = await request(app)
      .post("/api/v1/dept/drives")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        company_id: companyRows[0].id,
        title: `Round Import Drive ${ts}`,
        role_title: "SDE",
        apply_deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
        min_cgpa: 7.0,
        department_ids: [deptRows[0].id],
        batch_ids: [(await db.select().from(batches).limit(1))[0].id],
      });
    driveId = created.body.data.id;

    await request(app)
      .post(`/api/v1/dept/drives/${driveId}/publish`)
      .set("Authorization", `Bearer ${deptToken}`);

    const s1 = await makeStudent("one");
    const s2 = await makeStudent("two");
    roll1 = s1.roll;
    roll2 = s2.roll;

    const a1 = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${s1.token}`)
      .send({ accept_drive_share: true });
    app1Id = a1.body.data.id;

    const a2 = await request(app)
      .post(`/api/v1/student/drives/${driveId}/apply`)
      .set("Authorization", `Bearer ${s2.token}`)
      .send({ accept_drive_share: true });
    app2Id = a2.body.data.id;

    await request(app)
      .post(`/api/v1/dept/drives/${driveId}/shortlist`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ application_ids: [app1Id, app2Id] });

    const round = await request(app)
      .post(`/api/v1/dept/drives/${driveId}/rounds`)
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: "Online test" });
    roundId = round.body.data.id;
  });

  it("preview marks valid, error and duplicate rows", async () => {
    const csv = csvFile([
      "roll_number,result,score",
      `${roll1},PASS,88`,
      `${roll2},passed,72`,
      `NOROLL${ts},PASS,50`,
      `${roll1},PASS,90`,
      `${roll2},MAYBE,10`,
    ]);

    const res = await request(app)
      .post(`/api/v1/dept/imports/rounds/${roundId}/preview`)
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "results.csv");

    expect(res.status).toBe(201);
    expect(res.body.data.counts.valid).toBe(2);
    expect(res.body.data.counts.duplicate).toBe(1);
    expect(res.body.data.counts.error).toBe(2);
  });

  it("confirm applies results like manual marking", async () => {
    const csv = csvFile([
      "roll_number,result,score",
      `${roll1},PASS,88`,
      `${roll2},ABSENT,`,
    ]);

    const preview = await request(app)
      .post(`/api/v1/dept/imports/rounds/${roundId}/preview`)
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "results.csv");

    const res = await request(app)
      .post(`/api/v1/dept/imports/${preview.body.data.id}/confirm`)
      .set("Authorization", `Bearer ${deptToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.imported).toBe(2);

    const app1 = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app1Id));
    expect(app1[0].status).toBe("IN_ROUNDS");

    const results = await db
      .select()
      .from(roundResults)
      .where(eq(roundResults.roundId, roundId));
    expect(results.length).toBe(2);
  });

  it("re-import corrects ABSENT to FAIL", async () => {
    const csv = csvFile([
      "email,result",
      `rr-two-${ts}@demo.edu,FAIL`,
    ]);

    const preview = await request(app)
      .post(`/api/v1/dept/imports/rounds/${roundId}/preview`)
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "fix.csv");

    expect(preview.body.data.counts.valid).toBe(1);
    expect(preview.body.data.rows[0].message).toContain("Will change ABSENT to FAIL");

    await request(app)
      .post(`/api/v1/dept/imports/${preview.body.data.id}/confirm`)
      .set("Authorization", `Bearer ${deptToken}`);

    const app2 = await db
      .select()
      .from(applications)
      .where(eq(applications.id, app2Id));
    expect(app2[0].status).toBe("REJECTED");
  });

  it("same result again is duplicate, rejected app is error", async () => {
    const csv = csvFile([
      "roll_number,result",
      `${roll1},PASS`,
      `${roll2},PASS`,
    ]);

    const res = await request(app)
      .post(`/api/v1/dept/imports/rounds/${roundId}/preview`)
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "again.csv");

    expect(res.body.data.counts.duplicate).toBe(1);
    expect(res.body.data.counts.error).toBe(1);
  });

  it("unknown round gives 404", async () => {
    const csv = csvFile(["roll_number,result", `${roll1},PASS`]);

    const res = await request(app)
      .post("/api/v1/dept/imports/rounds/not-a-uuid/preview")
      .set("Authorization", `Bearer ${deptToken}`)
      .attach("file", csv, "x.csv");

    expect(res.status).toBe(404);
  });
});
