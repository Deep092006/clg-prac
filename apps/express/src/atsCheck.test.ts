// ats checker tests: score math is exact, ai part uses the fake script
process.env.LLM_PROVIDER = "fake";
process.env.LLM_FAKE_SCRIPT = "ats-checker";
process.env.CHECKPOINTER = "memory";

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { scoreResume } from "./features/atsCheck/score.js";

const { default: app } = await import("./app.js");

const STRONG_RESUME = [
  "Demo Student",
  "student@demo.edu | 9876543210 | https://github.com/deep992006",
  "SUMMARY",
  "Full-stack developer seeking an internship in product engineering teams.",
  "PROJECTS",
  "Built a campus placement platform with Express and PostgreSQL used by 200 students.",
  "Developed an AI writing tool with LangChain generating drafts in 4 seconds.",
  "SKILLS",
  "JavaScript, React, Node.js, SQL, PostgreSQL, Docker, Git, Data Structures",
  "EXPERIENCE",
  "Built the tech-fest website handling 500 registrations in one week.",
  "EDUCATION",
  "Demo College, CSE, Batch 2026, CGPA 8.4",
].join("\n");

describe("ats score math", () => {

  it("strong resume scores high with explained components", () => {

    const r = scoreResume({
      resumeText: STRONG_RESUME,
      targetSkills: ["JavaScript", "React", "SQL", "Python"],
    });

    expect(r.components.skills.matched).toEqual(["JavaScript", "React", "SQL"]);
    expect(r.components.skills.missing).toEqual(["Python"]);
    expect(r.components.skills.points).toBe(30);
    expect(r.components.sections.points).toBe(20);
    expect(r.components.contact.points).toBe(10);
    expect(r.components.quantified.withNumbers).toBeGreaterThanOrEqual(3);
    expect(r.score).toBeGreaterThanOrEqual(75);
    expect(r.band).toBe("STRONG");
  });

  it("empty resume scores low", () => {

    const r = scoreResume({ resumeText: "Hello", targetSkills: ["SQL"] });

    expect(r.score).toBeLessThan(20);
    expect(r.band).toBe("NEEDS_WORK");
  });
});

describe("ats checker api", () => {

  let studentToken = "";
  let reportId = "";

  beforeAll(async () => {

    const student = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: "student@demo.edu", password: "Student@1234" });
    studentToken = student.body.data.access_token;
  });

  it("run check saves a full report", async () => {

    const res = await request(app)
      .post("/api/v1/student/ats-check")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({});

    expect(res.status).toBe(201);
    reportId = res.body.data.id;
    expect(res.body.data.score).toBeGreaterThan(0);
    expect(res.body.data.report.analysis.topFixes.length).toBe(3);
    expect(res.body.data.report.analysis.weakBullets[0].better).toContain("[add number]");
    expect(res.body.data.report.components.skills.max).toBe(40);
  });

  it("history lists the report and single fetch works", async () => {

    const list = await request(app)
      .get("/api/v1/student/ats-check")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(list.status).toBe(200);
    expect(list.body.data.some((r: any) => r.id === reportId)).toBe(true);

    const one = await request(app)
      .get(`/api/v1/student/ats-check/${reportId}`)
      .set("Authorization", `Bearer ${studentToken}`);

    expect(one.status).toBe(200);
    expect(one.body.data.id).toBe(reportId);
  });

  it("unknown report is 404", async () => {

    const res = await request(app)
      .get("/api/v1/student/ats-check/01a00000-0000-7000-8000-000000000000")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(404);
  });
});
