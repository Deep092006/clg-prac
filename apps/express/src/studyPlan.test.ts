// study plan tests: fake model scripted for save_plan and replace_day
process.env.LLM_PROVIDER = "fake";
process.env.LLM_FAKE_SCRIPT = "study-plan";
process.env.CHECKPOINTER = "memory";

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const { default: app } = await import("./app.js");

let studentToken = "";
let deptToken = "";
let planId = "";
let taskId = "";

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

describe("study plan", () => {

  it("generate builds a full plan from the form", async () => {

    const res = await request(app)
      .post("/api/v1/student/study-plan/generate")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ hoursPerDay: 2, totalDays: 3, startDate: "2026-12-21" });

    expect(res.status).toBe(201);
    planId = res.body.data.plan.id;
    expect(res.body.data.days.length).toBe(3);
    expect(res.body.data.days[0].focus).toBe("DSA basics");
    expect(res.body.data.days[0].date).toBe("2026-12-21");
    expect(res.body.data.days[1].date).toBe("2026-12-22");
    taskId = res.body.data.days[0].tasks[0].id;
  });

  it("active plan loads with chat history", async () => {

    const res = await request(app)
      .get("/api/v1/student/study-plan")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.plan.id).toBe(planId);
    expect(res.body.data.messages.length).toBeGreaterThan(0);
  });

  it("chat refine replaces one day only", async () => {

    const res = await request(app)
      .post(`/api/v1/student/study-plan/${planId}/message`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ text: "Day 2 ko light kar do, kal college function hai" });

    expect(res.status).toBe(200);

    const day2 = res.body.data.days.find((d: any) => d.dayNumber === 2);
    expect(day2.focus).toContain("Light day");

    const day1 = res.body.data.days.find((d: any) => d.dayNumber === 1);
    expect(day1.focus).toBe("DSA basics");
  });

  it("task tick saves", async () => {

    const res = await request(app)
      .patch(`/api/v1/student/study-plan/tasks/${taskId}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ done: true });

    expect(res.status).toBe(200);

    const plan = await request(app)
      .get("/api/v1/student/study-plan")
      .set("Authorization", `Bearer ${studentToken}`);

    const task = plan.body.data.days[0].tasks.find((t: any) => t.id === taskId);
    expect(task.done).toBe(true);
  });

  it("bad hours are rejected", async () => {

    const res = await request(app)
      .post("/api/v1/student/study-plan/generate")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ hoursPerDay: 99, totalDays: 7 });

    expect(res.status).toBe(400);
  });

  it("unknown plan is 404 and dept cannot use student routes", async () => {

    const missing = await request(app)
      .post("/api/v1/student/study-plan/01a00000-0000-7000-8000-000000000000/message")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ text: "hello" });

    expect(missing.status).toBe(404);

    const dept = await request(app)
      .get("/api/v1/student/study-plan")
      .set("Authorization", `Bearer ${deptToken}`);

    expect(dept.status).toBe(403);
  });
});
