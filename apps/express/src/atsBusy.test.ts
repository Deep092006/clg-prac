// ats busy tests: ai down must not waste the instant report
process.env.LLM_PROVIDER = "fake";
process.env.LLM_FAKE_SCRIPT = "ats-busy";
process.env.CHECKPOINTER = "memory";

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const { default: app } = await import("./app.js");

describe("ats checker when ai is busy", () => {

  let studentToken = "";

  beforeAll(async () => {

    const student = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: "student@demo.edu", password: "Student@1234" });
    studentToken = student.body.data.access_token;
  });

  it("instant report still saves with ai pending", async () => {

    const res = await request(app)
      .post("/api/v1/student/ats-check")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({});

    expect(res.status).toBe(201);
    expect(res.body.data.report.aiStatus).toBe("BUSY");
    expect(res.body.data.report.analysis).toBeNull();
    expect(res.body.data.score).toBeGreaterThan(0);
    expect(res.body.data.report.components.skills.max).toBe(40);

    const list = await request(app)
      .get("/api/v1/student/ats-check")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(list.status).toBe(200);
    expect(
      list.body.data.some((r: any) => r.id === res.body.data.id),
    ).toBe(true);
  });
});
