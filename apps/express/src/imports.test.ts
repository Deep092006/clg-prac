// bulk import tests: preview validation (step 5.1)
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import ExcelJS from "exceljs";
import app from "./app.js";
import db from "./db/index.js";
import { batches } from "./db/schema/index.js";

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
      "full_name,email,roll_number,department,batch,cgpa,tenth_percent,twelfth_percent,backlogs,gap_years,skills",
      `Import One,imp1-${ts}@demo.edu,IMP${ts}A,CSE,${batchName},8.5,90,85,0,0,"JavaScript, React"`,
      `Import Two,imp2-${ts}@demo.edu,IMP${ts}B,CSE,${batchName},7.9,88,80,1,0,SQL`,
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
      "Name,Email Id,Roll No,Branch,Batch Year,CGPA,10th,12th",
      `Alias One,alias1-${ts}@demo.edu,AL${ts},CSE,${batchName},8.1,91,86`,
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
