// terms gate: old terms accepted means stop and re-accept
import { Response, NextFunction } from "express";
import { AuthRequest } from "./auth.js";
import { AppError, asyncHandler } from "./error.js";
import { hasAcceptedCurrent } from "../lib/consents.js";

export const termsGate = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {

    // super admin has no college and no terms
    if (!req.user || req.user.role === "SUPER_ADMIN") {
      next();
      return;
    }

    const accepted = await hasAcceptedCurrent(
      req.user.sub,
      req.user.college_id!,
    );

    if (!accepted) {
      throw new AppError(
        403,
        "TERMS_ACCEPTANCE_REQUIRED",
        "Please accept the latest terms and privacy policy",
      );
    }

    next();
  },
);
