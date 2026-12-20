// resume agent tests: fake model, memory checkpointer
process.env.LLM_PROVIDER = "fake";
process.env.CHECKPOINTER = "memory";

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const { default: app } = await import("./app.js");

let studentToken = "";
let deptToken = "";
let draftId = "";
let sectionId = "";

beforeAll(async () => {

  const student = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "student@demo.edu", password: "Student@1234" });
  studentToken = student.body.data.access_token;

  const dept = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = dept.body.data.access_token;
});

describe("resume agent", () => {

  it("start creates a draft and the agent greets", async () => {

    const res = await request(app)
      .post("/api/v1/student/resume-agent/start")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(201);
    draftId = res.body.data.draft.id;
    expect(draftId).toBeTruthy();

    const agentTexts = res.body.data.messages
      .filter((m: any) => m.role === "agent")
      .map((m: any) => m.text);
    expect(agentTexts.join(" ")).toContain("project");
  });

  it("chat message saves bullets through the tool", async () => {

    const res = await request(app)
      .post(`/api/v1/student/resume-agent/${draftId}/message`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ text: "I built a placement platform for my college" });

    expect(res.status).toBe(200);

    const projects = res.body.data.sections.find(
      (s: any) => s.type === "PROJECTS",
    );
    expect(projects).toBeTruthy();
    expect(projects.bullets[0]).toContain("placement platform");
    sectionId = projects.id;
  });

  it("student can edit section bullets directly", async () => {

    const res = await request(app)
      .patch(`/api/v1/student/resume-agent/${draftId}/sections/${sectionId}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ bullets: ["Edited bullet by student"] });

    expect(res.status).toBe(200);
    expect(res.body.data.sections[0].bullets[0]).toBe(
      "Edited bullet by student",
    );
  });

  it("unknown draft gives 404", async () => {

    const res = await request(app)
      .get("/api/v1/student/resume-agent/00000000-0000-7000-8000-000000000000")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(404);
  });

  it("dept role cannot use student agent routes", async () => {

    const res = await request(app)
      .post("/api/v1/student/resume-agent/start")
      .set("Authorization", `Bearer ${deptToken}`);

    expect(res.status).toBe(403);
  });
});
