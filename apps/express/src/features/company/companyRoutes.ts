// company portal routes
import { Router } from "express";
import { roundResultSchema } from "@placepath/shared";
import { protect, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  companyDashboard,
  listCompanyDrives,
  listCandidates,
  companyShortlist,
  companyReject,
  companyRoundResult,
} from "./companyController.js";

const router = Router();

router.get(
  "/company/dashboard",
  protect,
  requireRole("COMPANY"),
  asyncHandler(companyDashboard),
);
router.get(
  "/company/drives",
  protect,
  requireRole("COMPANY"),
  asyncHandler(listCompanyDrives),
);
router.get(
  "/company/drives/:id/candidates",
  protect,
  requireRole("COMPANY"),
  asyncHandler(listCandidates),
);
router.post(
  "/company/applications/:id/shortlist",
  protect,
  requireRole("COMPANY"),
  asyncHandler(companyShortlist),
);
router.post(
  "/company/applications/:id/reject",
  protect,
  requireRole("COMPANY"),
  asyncHandler(companyReject),
);
router.post(
  "/company/rounds/:id/results",
  protect,
  requireRole("COMPANY"),
  validate(roundResultSchema),
  asyncHandler(companyRoundResult),
);

export default router;
