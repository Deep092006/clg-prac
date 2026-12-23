// auto resume tests: profile makes the resume, manual upload stays king
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { eq } from "drizzle-orm";
import app from "./app.js";
import db from "./db/index.js";
import { users, otpCodes, departments, batches, skills } from "./db/schema/index.js";
import { hashOtp } from "./lib/otp.js";

const ts = Date.now();
let token = "";
let cseId = "";
let batchId = "";
let skillId = "";
let autoId = "";

// tiny valid pdf for the manual upload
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
  for (const [i, body] of objects.entries()) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

beforeAll(async () => {
  const email = `auto-resume-${ts}@demo.edu`;

  await request(app)
    .post("/api/v1/auth/signup")
    .send({
      college_code: "DEMO",
      email,
      password: "Test@1234",
      full_name: "Auto Resume Test",
      accept_terms: true,
    });

  const userRows = await db.select().from(users).where(eq(users.email, email));
  await db.insert(otpCodes).values({
    userId: userRows[0].id,
    purpose: "EMAIL_VERIFY",
    codeHash: hashOtp("123456"),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  const res = await request(app)
    .post("/api/v1/auth/verify-otp")
    .send({ email, code: "123456" });
  token = res.body.data.access_token;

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

describe("auto resume from profile", () => {
  it("incomplete profile gives 400, no resume made", async () => {
    const res = await request(app)
      .post("/api/v1/student/resumes/auto-generate")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("PROFILE_INCOMPLETE");
  });

  it("complete profile makes an active auto resume", async () => {
    await request(app)
      .patch("/api/v1/student/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        phone: "9876543210",
        department_id: cseId,
        batch_id: batchId,
        cgpa: 8.5,
        tenth_percent: 90,
        twelfth_percent: 88,
      });
    await request(app)
      .put("/api/v1/student/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({ skill_ids: [skillId] });

    const res = await request(app)
      .post("/api/v1/student/resumes/auto-generate")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(201);
    expect(res.body.data.is_auto).toBe(true);
    expect(res.body.data.is_active).toBe(true);
    expect(res.body.data.original_name).toBe("Auto from profile.pdf");
    expect(res.body.data.preview_text).toContain("Auto Resume Test");
    expect(res.body.data.preview_text).toContain("CGPA 8.50");
    autoId = res.body.data.id;
  });

  it("regenerate refreshes the same auto resume, no duplicates", async () => {
    const res = await request(app)
      .post("/api/v1/student/resumes/auto-generate")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(autoId);

    const list = await request(app)
      .get("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${token}`);
    const autos = list.body.data.filter((r: any) => r.is_auto);
    expect(autos.length).toBe(1);
  });

  it("manual upload stays active, auto refresh does not steal it", async () => {
    const up = await request(app)
      .post("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${token}`)
      .attach("resume", makePdf("Manual Resume"), "manual.pdf");
    expect(up.status).toBe(201);
    expect(up.body.data.is_active).toBe(true);

    const res = await request(app)
      .post("/api/v1/student/resumes/auto-generate")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(201);
    expect(res.body.data.is_active).toBe(false);

    const list = await request(app)
      .get("/api/v1/student/resumes")
      .set("Authorization", `Bearer ${token}`);
    const active = list.body.data.find((r: any) => r.is_active);
    expect(active.original_name).toBe("manual.pdf");
    expect(list.body.data.some((r: any) => r.is_auto)).toBe(true);
  });
});
