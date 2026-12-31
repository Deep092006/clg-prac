// company portal routes: company own scope, admin picks a company
import { Router } from "express";
import { roundResultSchema } from "@placepath/shared";
import { protect, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  companyDashboard,
  listCompanyDrives,
  listCandidates,
  companyShortlist,
  companyReject,
  companyRoundResult,
} from "./companyController.js";

const router = Router();

// same gates on every route below
const companyAdmin = [protect, requireRole("COMPANY", "SUPER_ADMIN"), withScope];

router.get(
  "/company/dashboard",
  ...companyAdmin,
  asyncHandler(companyDashboard),
);
router.get(
  "/company/drives",
  ...companyAdmin,
  asyncHandler(listCompanyDrives),
);
router.get(
  "/company/drives/:id/candidates",
  ...companyAdmin,
  asyncHandler(listCandidates),
);
router.post(
  "/company/applications/:id/shortlist",
  ...companyAdmin,
  asyncHandler(companyShortlist),
);
router.post(
  "/company/applications/:id/reject",
  ...companyAdmin,
  asyncHandler(companyReject),
);
router.post(
  "/company/rounds/:id/results",
  ...companyAdmin,
  validate(roundResultSchema),
  asyncHandler(companyRoundResult),
);

export default router;
