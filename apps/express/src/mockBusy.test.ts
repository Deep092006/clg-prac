// mock busy tests: ai down at start must not leave a junk interview row
process.env.LLM_PROVIDER = "fake";
process.env.LLM_FAKE_SCRIPT = "mock-busy";
process.env.CHECKPOINTER = "memory";

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const { default: app } = await import("./app.js");

describe("mock interview when ai is busy", () => {

  let studentToken = "";

  beforeAll(async () => {

    const student = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: "student@demo.edu", password: "Student@1234" });
    studentToken = student.body.data.access_token;
  });

  // retry middleware waits before giving up, so this test needs time
  it("start fails clean with 503 and no junk row", async () => {

    const before = await request(app)
      .get("/api/v1/student/mock-interview")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(before.status).toBe(200);

    const res = await request(app)
      .post("/api/v1/student/mock-interview/start")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ roundType: "MIXED", totalQuestions: 5 });

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("AI_BUSY");

    const after = await request(app)
      .get("/api/v1/student/mock-interview")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(after.status).toBe(200);
    expect(after.body.data.length).toBe(before.body.data.length);
  }, 150000);
});
