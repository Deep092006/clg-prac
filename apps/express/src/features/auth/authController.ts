// auth: signup, otp verify, signin, refresh, invites
import { Request, Response } from "express";
import { eq, and, isNull, desc, asc } from "drizzle-orm";
import bcrypt from "bcryptjs";
import db from "../../db/index.js";
import {
  colleges,
  users,
  otpCodes,
  refreshTokens,
  invitations,
  studentProfiles,
  companies,
} from "../../db/schema/index.js";
import { acceptCurrentConsents } from "../../lib/consents.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { signAccess, makeRefreshToken, hashToken } from "../../lib/jwt.js";
import { makeOtp, hashOtp } from "../../lib/otp.js";
import {
  sendOtpEmail,
  sendInviteEmail,
  mailerConsoleOnly,
} from "../../lib/mailer.js";

// user shape we send to the frontend (never the password hash)
function userShape(user: typeof users.$inferSelect) {

  return {
    id: user.id,
    email: user.email,
    full_name: user.fullName,
    role: user.role,
    college_id: user.collegeId,
    company_id: user.companyId,
    status: user.status,
    must_change_password: user.mustChangePassword,
  };
}

// make access + refresh tokens and set the refresh cookie
async function issueTokens(user: typeof users.$inferSelect, res: Response) {

  const refreshToken = makeRefreshToken();

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  res.cookie("refresh_token", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/v1/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return signAccess(user);
}

// make a fresh otp for a user and send it
async function sendOtp(userId: string, email: string, purpose: string) {

  const code = makeOtp();

  await db.insert(otpCodes).values({
    userId,
    codeHash: hashOtp(code),
    purpose,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  try {
    await sendOtpEmail(email, code);
  } catch {
    // real reason is logged in mailer, student just retries
    throw new AppError(
      503,
      "MAIL_SEND_FAILED",
      "Could not send the code. Please try again in a minute.",
    );
  }

  return code;
}

// demo mode only: otp in the response so the ui can show it (console mail)
// empty object with a real mail provider, so nothing leaks in real mode
function devOtp(code: string) {
  return mailerConsoleOnly() ? { dev_otp: code } : {};
}

// check an otp code, throws if wrong or expired
async function checkOtp(userId: string, code: string, purpose: string) {

  const rows = await db
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.userId, userId),
        eq(otpCodes.purpose, purpose),
        isNull(otpCodes.usedAt),
      ),
    )
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);

  if (rows.length === 0) {
    throw new AppError(400, "INVALID_OTP", "Code is not valid");
  }

  const otp = rows[0];

  if (otp.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, "OTP_EXPIRED", "Code expired, ask for a new one");
  }

  if (otp.codeHash !== hashOtp(code)) {
    throw new AppError(400, "INVALID_OTP", "Code is not valid");
  }

  // code is one-time, mark it used
  await db
    .update(otpCodes)
    .set({ usedAt: new Date() })
    .where(eq(otpCodes.id, otp.id));
}

// find a user by email (v2 starts with one college, email is enough)
async function findUserByEmail(email: string) {

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  return rows[0] || null;
}

// student signup, then otp goes to email
export async function signup(req: Request, res: Response) {

  const { college_code, email, password, full_name, role } = req.body;

  // public signup is only for students
  if (role) {
    throw new AppError(
      403,
      "ROLE_NOT_ALLOWED",
      "Only students can sign up here",
    );
  }

  // find the college. single-college product, so signup needs no
  // code: without one we take the one college (first if more ever
  // exist, same as admin scope). a sent code still works as before.
  const collegeRows = college_code
    ? await db
        .select()
        .from(colleges)
        .where(eq(colleges.code, college_code))
    : await db
        .select()
        .from(colleges)
        .orderBy(asc(colleges.createdAt))
        .limit(1);

  if (collegeRows.length === 0) {
    throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
  }

  const college = collegeRows[0];

  // same email again?
  const existing = await findUserByEmail(email);

  if (existing && existing.status === "ACTIVE") {
    throw new AppError(
      409,
      "EMAIL_EXISTS",
      "Email already registered, please sign in",
    );
  }

  if (existing) {
    // signed up before but never verified, send a fresh otp
    const code = await sendOtp(existing.id, email, "EMAIL_VERIFY");
    res.status(201).json({
      data: { user_id: existing.id, status: existing.status, ...devOtp(code) },
    });
    return;
  }

  // make the user (password hash goes to db, never the real password)
  const userRows = await db
    .insert(users)
    .values({
      collegeId: college.id,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      fullName: full_name,
      role: "STUDENT",
    })
    .returning();

  // signup checkbox accepted the current terms and privacy
  await acceptCurrentConsents(userRows[0].id, college.id);

  const code = await sendOtp(userRows[0].id, email, "EMAIL_VERIFY");

  res.status(201).json({
    data: { user_id: userRows[0].id, status: userRows[0].status, ...devOtp(code) },
  });
}

// verify the otp, account becomes active
export async function verifyOtp(req: Request, res: Response) {

  const { email, code } = req.body;

  const user = await findUserByEmail(email);

  if (!user) {
    throw new AppError(400, "INVALID_OTP", "Code is not valid");
  }

  await checkOtp(user.id, code, "EMAIL_VERIFY");

  const updated = await db
    .update(users)
    .set({ status: "ACTIVE", emailVerifiedAt: new Date() })
    .where(eq(users.id, user.id))
    .returning();

  // students get an empty profile row right away
  if (updated[0].role === "STUDENT") {
    await db
      .insert(studentProfiles)
      .values({ userId: updated[0].id, collegeId: updated[0].collegeId! })
      .onConflictDoNothing();
  }

  const accessToken = await issueTokens(updated[0], res);

  res.json({
    data: { access_token: accessToken, user: userShape(updated[0]) },
  });
}

// send a fresh otp
export async function resendOtp(req: Request, res: Response) {

  const { email } = req.body;

  const user = await findUserByEmail(email);

  let code = "";

  if (user && user.status === "PENDING_VERIFICATION") {
    code = await sendOtp(user.id, email, "EMAIL_VERIFY");
  }

  res.json({ data: { sent: true, ...(code ? devOtp(code) : {}) } });
}

// signin with email and password
export async function signin(req: Request, res: Response) {

  const { email, password } = req.body;

  const user = await findUserByEmail(email);

  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const passwordOk = await bcrypt.compare(password, user.passwordHash);

  if (!passwordOk) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  // imported temp passwords stop working after 7 days
  if (
    user.mustChangePassword &&
    user.tempPasswordExpiresAt &&
    user.tempPasswordExpiresAt.getTime() < Date.now()
  ) {
    throw new AppError(
      403,
      "TEMP_PASSWORD_EXPIRED",
      "Temp password expired, ask your placement cell",
    );
  }

  if (user.status === "PENDING_VERIFICATION") {
    throw new AppError(
      403,
      "EMAIL_NOT_VERIFIED",
      "Please verify your email first",
    );
  }

  if (user.status === "DISABLED") {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const accessToken = await issueTokens(user, res);

  res.json({
    data: { access_token: accessToken, user: userShape(user) },
  });
}

// new access token from the refresh cookie
export async function refresh(req: Request, res: Response) {

  const token = req.cookies.refresh_token;

  if (!token) {
    throw new AppError(401, "INVALID_REFRESH", "Please sign in again");
  }

  const rows = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hashToken(token)));

  if (rows.length === 0) {
    throw new AppError(401, "INVALID_REFRESH", "Please sign in again");
  }

  const saved = rows[0];

  if (saved.revokedAt || saved.expiresAt.getTime() < Date.now()) {
    throw new AppError(401, "INVALID_REFRESH", "Please sign in again");
  }

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.id, saved.userId));

  if (userRows.length === 0 || userRows[0].status === "DISABLED") {
    throw new AppError(401, "INVALID_REFRESH", "Please sign in again");
  }

  // rotate: old token dies, new token takes its place
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, saved.id));

  const accessToken = await issueTokens(userRows[0], res);

  res.json({ data: { access_token: accessToken } });
}

// signout kills the refresh token
export async function signout(req: Request, res: Response) {

  const token = req.cookies.refresh_token;

  if (token) {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, hashToken(token)));
  }

  res.clearCookie("refresh_token", { path: "/api/v1/auth" });

  res.json({ data: { signed_out: true } });
}

// forgot password: always says sent, never reveals if email exists
export async function forgotPassword(req: Request, res: Response) {

  const { email } = req.body;

  const user = await findUserByEmail(email);

  let code = "";

  if (user) {
    try {
      code = await sendOtp(user.id, email, "PASSWORD_RESET");
    } catch {
      // stay silent here, an error would reveal the email exists
      code = "";
    }
  }

  // demo mode shows the otp in ui, so it also reveals the email exists.
  // that trade-off ends the day a real mail provider is set.
  res.json({ data: { sent: true, ...(code ? devOtp(code) : {}) } });
}

// reset password with the otp code
export async function resetPassword(req: Request, res: Response) {

  const { email, code, password } = req.body;

  const user = await findUserByEmail(email);

  if (!user) {
    throw new AppError(400, "INVALID_OTP", "Code is not valid");
  }

  await checkOtp(user.id, code, "PASSWORD_RESET");

  await db
    .update(users)
    .set({
      passwordHash: await bcrypt.hash(password, 10),
      mustChangePassword: false,
      tempPasswordExpiresAt: null,
    })
    .where(eq(users.id, user.id));

  // old sessions die with the old password
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(refreshTokens.userId, user.id), isNull(refreshTokens.revokedAt)),
    );

  res.json({ data: { reset: true } });
}


// change password (imported students first sign in with a temp one)
export async function changePassword(req: AuthRequest, res: Response) {

  const { current_password, password } = req.body;

  if (!password || String(password).length < 8) {
    throw new AppError(400, "VALIDATION_ERROR", "Password must be at least 8 characters");
  }

  const rows = await db.select().from(users).where(eq(users.id, req.user!.sub));
  const user = rows[0];

  if (!user || !(await bcrypt.compare(current_password ?? "", user.passwordHash))) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Current password is not right");
  }

  await db
    .update(users)
    .set({
      passwordHash: await bcrypt.hash(password, 10),
      mustChangePassword: false,
      tempPasswordExpiresAt: null,
    })
    .where(eq(users.id, user.id));

  res.json({ data: { changed: true } });
}

// who am i
export async function me(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, req.user!.sub));

  res.json({ data: { user: userShape(rows[0]) } });
}

// invite a department or company user
export async function createInvite(req: AuthRequest, res: Response) {

  const { email, role, college_code, company_id } = req.body;
  const inviter = req.user!;

  // department can invite companies only
  if (inviter.role === "COLLEGE_DEPARTMENT" && role !== "COMPANY") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Department can invite companies only",
    );
  }

  // which college is this invite for
  let collegeId = inviter.college_id;

  if (inviter.role === "SUPER_ADMIN") {
    // single college product, so code is optional now
    const collegeRows = college_code
      ? await db.select().from(colleges).where(eq(colleges.code, college_code))
      : await db.select().from(colleges).limit(1);

    if (collegeRows.length === 0) {
      throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
    }

    collegeId = collegeRows[0].id;
  }

  // company invites must carry a real company of this college
  let companyId: string | null = null;

  if (role === "COMPANY") {
    if (!company_id) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "company_id is required for company invites",
      );
    }

    const companyRows = await db
      .select()
      .from(companies)
      .where(
        and(eq(companies.id, company_id), eq(companies.collegeId, collegeId!)),
      );

    if (companyRows.length === 0) {
      throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
    }

    companyId = companyRows[0].id;
  }

  // already registered in this college?
  const existingRows = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), eq(users.collegeId, collegeId!)));

  if (existingRows.length > 0) {
    throw new AppError(409, "EMAIL_EXISTS", "Email already registered");
  }

  const token = makeRefreshToken();

  const inviteRows = await db
    .insert(invitations)
    .values({
      collegeId: collegeId!,
      companyId,
      email,
      role,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      invitedBy: inviter.sub,
    })
    .returning();

  try {
    await sendInviteEmail(email, token);
  } catch {
    throw new AppError(
      503,
      "MAIL_SEND_FAILED",
      "Invite was created but the email could not be sent. Please invite again.",
    );
  }

  res.status(201).json({
    data: {
      invite_id: inviteRows[0].id,
      // demo mode: no email, so the inviter copies the link from the ui
      ...(mailerConsoleOnly()
        ? { dev_invite_link: `/accept-invite?token=${token}` }
        : {}),
    },
  });
}

// accept an invite and become active
export async function acceptInvite(req: Request, res: Response) {

  const { token, password, full_name } = req.body;

  const rows = await db
    .select()
    .from(invitations)
    .where(eq(invitations.tokenHash, hashToken(token)));

  if (rows.length === 0) {
    throw new AppError(400, "INVALID_INVITE", "Invite link is not valid");
  }

  const invite = rows[0];

  if (invite.status !== "PENDING") {
    throw new AppError(400, "INVALID_INVITE", "Invite is already used");
  }

  if (invite.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, "INVITE_EXPIRED", "Invite link expired");
  }

  // make the user (the invite link already proved the email)
  const userRows = await db
    .insert(users)
    .values({
      collegeId: invite.collegeId,
      companyId: invite.companyId,
      email: invite.email,
      passwordHash: await bcrypt.hash(password, 10),
      fullName: full_name,
      role: invite.role,
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    })
    .returning();

  await db
    .update(invitations)
    .set({ status: "ACCEPTED" })
    .where(eq(invitations.id, invite.id));

  // joining by invite also accepts the current terms and privacy
  await acceptCurrentConsents(userRows[0].id, invite.collegeId);

  const accessToken = await issueTokens(userRows[0], res);

  res.json({
    data: { access_token: accessToken, user: userShape(userRows[0]) },
  });
}
