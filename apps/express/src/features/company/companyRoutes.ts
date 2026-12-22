// company portal routes: company own scope, admin picks a company
import { Router } from "express";
import { roundResultSchema } from "@placepath/shared";
import { protect, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../middleware/error.js";
import { withCompanyScope } from "../../lib/scope.js";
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
  requireRole("COMPANY", "SUPER_ADMIN"),
  withCompanyScope,
  asyncHandler(companyDashboard),
);
router.get(
  "/company/drives",
  protect,
  requireRole("COMPANY", "SUPER_ADMIN"),
  withCompanyScope,
  asyncHandler(listCompanyDrives),
);
router.get(
  "/company/drives/:id/candidates",
  protect,
  requireRole("COMPANY", "SUPER_ADMIN"),
  withCompanyScope,
  asyncHandler(listCandidates),
);
router.post(
  "/company/applications/:id/shortlist",
  protect,
  requireRole("COMPANY", "SUPER_ADMIN"),
  withCompanyScope,
  asyncHandler(companyShortlist),
);
router.post(
  "/company/applications/:id/reject",
  protect,
  requireRole("COMPANY", "SUPER_ADMIN"),
  withCompanyScope,
  asyncHandler(companyReject),
);
router.post(
  "/company/rounds/:id/results",
  protect,
  requireRole("COMPANY", "SUPER_ADMIN"),
  withCompanyScope,
  validate(roundResultSchema),
  asyncHandler(companyRoundResult),
);

export default router;
