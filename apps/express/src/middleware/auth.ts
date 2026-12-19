// auth middleware: who are you, and is your role allowed
import { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import db from "../db/index.js";
import { users } from "../db/schema/index.js";
import { verifyAccess } from "../lib/jwt.js";
import { AppError, asyncHandler } from "./error.js";

// request with the logged in user attached
export interface AuthRequest extends Request {
  user?: {
    sub: string;
    role: string;
    college_id: string | null;
    company_id: string | null;
    mustChangePassword: boolean;
  };
}

// check the token and load the user from db (disabled users are out)
export const protect = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {

    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";

    if (!token) {
      throw new AppError(401, "UNAUTHORIZED", "Please sign in");
    }

    const payload = verifyAccess(token);

    if (!payload) {
      throw new AppError(401, "UNAUTHORIZED", "Please sign in");
    }

    // load the user fresh from db, token alone is not enough
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.sub));

    if (rows.length === 0 || rows[0].status === "DISABLED") {
      throw new AppError(401, "UNAUTHORIZED", "Please sign in");
    }

    req.user = {
      sub: rows[0].id,
      role: rows[0].role,
      college_id: rows[0].collegeId,
      company_id: rows[0].companyId,
      mustChangePassword: rows[0].mustChangePassword,
    };

    next();
  },
);

// like protect, but a missing token just continues anonymously
export const optionalProtect = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {

    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";

    if (!token) {
      next();
      return;
    }

    const payload = verifyAccess(token);

    if (!payload) {
      next();
      return;
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.sub));

    if (rows.length > 0 && rows[0].status !== "DISABLED") {
      req.user = {
        sub: rows[0].id,
        role: rows[0].role,
        college_id: rows[0].collegeId,
        company_id: rows[0].companyId,
        mustChangePassword: rows[0].mustChangePassword,
      };
    }

    next();
  },
);

// only these roles can pass
export function requireRole(...roles: string[]) {

  return (req: AuthRequest, res: Response, next: NextFunction) => {

    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "FORBIDDEN", "You cannot do this");
    }

    next();
  };
}

// temp password users must change password before anything else
export function passwordChangeGate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {

  if (req.user && req.user.mustChangePassword) {
    throw new AppError(
      403,
      "PASSWORD_CHANGE_REQUIRED",
      "Please change your password first",
    );
  }

  next();
}
