// company routes, department only
import { Router } from "express";
import {
  createCompanySchema,
  updateCompanySchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  createCompany,
  listCompanies,
  updateCompany,
} from "./companyController.js";

const router = Router();

router.post(
  "/dept/companies",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(createCompanySchema),
  asyncHandler(createCompany),
);
router.get(
  "/dept/companies",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(listCompanies),
);
router.patch(
  "/dept/companies/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(updateCompanySchema),
  asyncHandler(updateCompany),
);

export default router;
