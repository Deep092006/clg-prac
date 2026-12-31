// admin routes: super admin only
import { Router } from "express";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import { listColleges, listCollegeCompanies } from "./adminController.js";

const router = Router();

const adminOnly = [protect, requireRole("SUPER_ADMIN")];

router.get(
  "/admin/colleges",
  ...adminOnly,
  asyncHandler(listColleges),
);
router.get(
  "/admin/colleges/:id/companies",
  ...adminOnly,
  asyncHandler(listCollegeCompanies),
);

export default router;
