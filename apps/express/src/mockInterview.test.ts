// mock interview tests with the scripted fake interviewer
process.env.LLM_PROVIDER = "fake";
process.env.LLM_FAKE_SCRIPT = "mock-interview";
process.env.CHECKPOINTER = "memory";

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const { default: app } = await import("./app.js");

describe("mock interview", () => {

  let studentToken = "";
  let interviewId = "";

  beforeAll(async () => {

    const student = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: "student@demo.edu", password: "Student@1234" });
    studentToken = student.body.data.access_token;
  });

  it("start asks the first question", async () => {

    const res = await request(app)
      .post("/api/v1/student/mock-interview/start")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ roundType: "MIXED", totalQuestions: 5 });

    expect(res.status).toBe(201);
    interviewId = res.body.data.id;
    expect(res.body.data.status).toBe("IN_PROGRESS");
    const agentMsgs = res.body.data.messages.filter((m: any) => m.role === "agent");
    expect(agentMsgs.length).toBeGreaterThanOrEqual(1);
    expect(agentMsgs[0].text).toContain("Tell me about yourself");
  });

  it("answering moves to the next question", async () => {

    const res = await request(app)
      .post(`/api/v1/student/mock-interview/${interviewId}/message`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        text: "I am a final year CSE student. I built a campus placement platform with Express and PostgreSQL.",
      });

    expect(res.status).toBe(200);
    expect(res.body.data.answeredCount).toBe(1);
  });

  it("ending produces a feedback report with resources", async () => {

    const res = await request(app)
      .post(`/api/v1/student/mock-interview/${interviewId}/end`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("COMPLETED");
    expect(res.body.data.report.overallBand).toBe("OKAY");
    expect(res.body.data.report.perQuestion.length).toBe(2);
    expect(res.body.data.report.weakAreas).toContain("SQL indexes");
    // weak area SQL should pull at least one prepare resource
    expect(res.body.data.suggestedResources.length).toBeGreaterThanOrEqual(1);
  });

  it("bad round type is rejected and unknown interview is 404", async () => {

    const bad = await request(app)
      .post("/api/v1/student/mock-interview/start")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ roundType: "CODING", totalQuestions: 5 });
    expect(bad.status).toBe(400);

    const missing = await request(app)
      .get("/api/v1/student/mock-interview/01a00000-0000-7000-8000-000000000000")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(missing.status).toBe(404);
  });
});
