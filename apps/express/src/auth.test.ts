// auth tests: signup, otp, signin, refresh, rbac, invites, reset
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { eq } from "drizzle-orm";
import app from "./app.js";
import db from "./db/index.js";
import { users, otpCodes, invitations, colleges } from "./db/schema/index.js";
import { seed } from "./db/seed.js";
import { hashOtp } from "./lib/otp.js";
import { hashToken } from "./lib/jwt.js";

const ts = Date.now();
const studentEmail = `student${ts}@demo.edu`;
let studentToken = "";
let studentCookie = "";
let adminToken = "";
let deptToken = "";

// put a known otp in db so tests can verify
async function putOtp(email: string, code: string, purpose: string) {

  const rows = await db.select().from(users).where(eq(users.email, email));

  await db.insert(otpCodes).values({
    userId: rows[0].id,
    codeHash: hashOtp(code),
    purpose,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
}

beforeAll(async () => {

  await seed();

  const admin = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "admin@placepath.local", password: "Admin@1234" });
  adminToken = admin.body.data.access_token;

  const dept = await request(app)
    .post("/api/v1/auth/signin")
    .send({ email: "dept@demo.edu", password: "Dept@1234" });
  deptToken = dept.body.data.access_token;
});

describe("signup", () => {
  it("valid signup makes pending user", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email: studentEmail,
        password: "Student@1234",
        full_name: "Test Student",
        accept_terms: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("PENDING_VERIFICATION");
  });

  it("signup with role field is blocked", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email: `role${ts}@demo.edu`,
        password: "Student@1234",
        full_name: "Role Test",
        role: "COMPANY",
        accept_terms: true,
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ROLE_NOT_ALLOWED");
  });

  it("signup with bad college code gives 404", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "NOPE",
        email: `bad${ts}@demo.edu`,
        password: "Student@1234",
        full_name: "Bad College",
        accept_terms: true,
      });

    expect(res.status).toBe(404);
  });

  it("weak password gives validation error", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email: `weak${ts}@demo.edu`,
        password: "123",
        full_name: "Weak",
        accept_terms: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("verify otp", () => {
  it("wrong otp gives 400", async () => {

    const res = await request(app)
      .post("/api/v1/auth/verify-otp")
      .send({ email: studentEmail, code: "000000" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_OTP");
  });

  it("correct otp makes user active and gives token", async () => {

    await putOtp(studentEmail, "123456", "EMAIL_VERIFY");

    const res = await request(app)
      .post("/api/v1/auth/verify-otp")
      .send({ email: studentEmail, code: "123456" });

    expect(res.status).toBe(200);
    expect(res.body.data.user.status).toBe("ACTIVE");
    studentToken = res.body.data.access_token;
    studentCookie = res.headers["set-cookie"][0];

    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(studentEmail);
  });

  it("signup same verified email gives 409", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email: studentEmail,
        password: "Student@1234",
        full_name: "Again",
        accept_terms: true,
      });

    expect(res.status).toBe(409);
  });

  it("resend gives new code, old code stops working", async () => {

    const email = `resend${ts}@demo.edu`;

    await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email,
        password: "Student@1234",
        full_name: "Resend",
        accept_terms: true,
      });

    await putOtp(email, "111111", "EMAIL_VERIFY");
    await putOtp(email, "222222", "EMAIL_VERIFY");

    const oldCode = await request(app)
      .post("/api/v1/auth/verify-otp")
      .send({ email, code: "111111" });
    expect(oldCode.status).toBe(400);

    const newCode = await request(app)
      .post("/api/v1/auth/verify-otp")
      .send({ email, code: "222222" });
    expect(newCode.status).toBe(200);
  });
});

describe("signin", () => {
  it("correct password gives token and cookie", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: studentEmail, password: "Student@1234" });

    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"]).toBeTruthy();
    studentCookie = res.headers["set-cookie"][0];
  });

  it("wrong password gives generic 401", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: studentEmail, password: "Wrong@1234" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("unknown email gives same 401", async () => {

    const res = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: `ghost${ts}@demo.edu`, password: "Student@1234" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("unverified user cannot signin", async () => {

    const email = `pending${ts}@demo.edu`;

    await request(app)
      .post("/api/v1/auth/signup")
      .send({
        college_code: "DEMO",
        email,
        password: "Student@1234",
        full_name: "Pending",
        accept_terms: true,
      });

    const res = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email, password: "Student@1234" });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("EMAIL_NOT_VERIFIED");
  });
});

describe("refresh and signout", () => {
  it("refresh gives new access token and rotates cookie", async () => {

    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", studentCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.access_token).toBeTruthy();
    expect(res.headers["set-cookie"][0]).not.toBe(studentCookie);
  });

  it("old refresh cookie stops working after rotation", async () => {

    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", studentCookie);

    expect(res.status).toBe(401);
  });

  it("refresh without cookie gives 401", async () => {

    const res = await request(app).post("/api/v1/auth/refresh");
    expect(res.status).toBe(401);
  });

  it("signout kills the refresh token", async () => {

    const login = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: studentEmail, password: "Student@1234" });
    const cookie = login.headers["set-cookie"][0];

    await request(app).post("/api/v1/auth/signout").set("Cookie", cookie);

    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", cookie);
    expect(res.status).toBe(401);
  });
});

describe("rbac", () => {
  it("me without token gives 401", async () => {

    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });

  it("me with garbage token gives 401", async () => {

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer garbage");
    expect(res.status).toBe(401);
  });

  it("student cannot send invites", async () => {

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ email: `x${ts}@demo.edu`, role: "COMPANY" });

    expect(res.status).toBe(403);
  });

  it("disabled user token stops working", async () => {

    await db
      .update(users)
      .set({ status: "DISABLED" })
      .where(eq(users.email, studentEmail));

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(401);

    await db
      .update(users)
      .set({ status: "ACTIVE" })
      .where(eq(users.email, studentEmail));
  });
});

describe("super admin and invites", () => {
  it("super admin invites department", async () => {

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: `newdept${ts}@demo.edu`,
        role: "COLLEGE_DEPARTMENT",
        college_code: "DEMO",
        accept_terms: true,
      });

    expect(res.status).toBe(201);
  });

  it("super admin invites company", async () => {

    // company invite needs a real company first
    const company = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: `AdminCo ${ts}`, sector: "IT" });

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: `hr${ts}@company.example`,
        role: "COMPANY",
        college_code: "DEMO",
        company_id: company.body.data.id,
      });

    expect(res.status).toBe(201);
  });

  it("department invites company", async () => {

    const company = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: `DeptCo ${ts}`, sector: "IT" });

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        email: `hr2${ts}@company.example`,
        role: "COMPANY",
        company_id: company.body.data.id,
      });

    expect(res.status).toBe(201);
  });

  it("department cannot invite department", async () => {

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ email: `dept2${ts}@demo.edu`, role: "COLLEGE_DEPARTMENT" });

    expect(res.status).toBe(403);
  });

  it("invite with SUPER_ADMIN role is rejected by schema", async () => {

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: `evil${ts}@demo.edu`,
        role: "SUPER_ADMIN",
        college_code: "DEMO",
        accept_terms: true,
      });

    expect(res.status).toBe(400);
  });

  it("invite already registered email gives 409", async () => {

    const company = await request(app)
      .post("/api/v1/dept/companies")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({ name: `RegCo ${ts}`, sector: "IT" });

    const res = await request(app)
      .post("/api/v1/auth/invitations")
      .set("Authorization", `Bearer ${deptToken}`)
      .send({
        email: studentEmail,
        role: "COMPANY",
        company_id: company.body.data.id,
      });

    expect(res.status).toBe(409);
  });

  it("accept invite makes active user with invited role", async () => {

    const collegeRows = await db
      .select()
      .from(colleges)
      .where(eq(colleges.code, "DEMO"));
    const deptRows = await db
      .select()
      .from(users)
      .where(eq(users.email, "dept@demo.edu"));

    await db.insert(invitations).values({
      collegeId: collegeRows[0].id,
      email: `joined${ts}@company.example`,
      role: "COMPANY",
      tokenHash: hashToken(`test-token-${ts}`),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      invitedBy: deptRows[0].id,
    });

    const res = await request(app)
      .post("/api/v1/auth/accept-invite")
      .send({
        token: `test-token-${ts}`,
        password: "Company@1234",
        full_name: "Joined HR",
        accept_terms: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe("COMPANY");
    expect(res.body.data.user.status).toBe("ACTIVE");

    const again = await request(app)
      .post("/api/v1/auth/accept-invite")
      .send({
        token: `test-token-${ts}`,
        password: "Company@1234",
        full_name: "Joined HR",
        accept_terms: true,
      });
    expect(again.status).toBe(400);
  });
});

describe("reset password", () => {
  it("forgot password for unknown email still says sent", async () => {

    const res = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: `ghost${ts}@demo.edu` });

    expect(res.status).toBe(200);
    expect(res.body.data.sent).toBe(true);
  });

  it("reset with correct otp changes password", async () => {

    await putOtp(studentEmail, "654321", "PASSWORD_RESET");

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ email: studentEmail, code: "654321", password: "NewPass@1234" });

    expect(res.status).toBe(200);

    const login = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: studentEmail, password: "NewPass@1234" });
    expect(login.status).toBe(200);
  });

  it("reset with wrong otp gives 400", async () => {

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ email: studentEmail, code: "000000", password: "NewPass@1234" });

    expect(res.status).toBe(400);
  });
});
