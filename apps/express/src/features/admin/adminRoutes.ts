// admin routes: super admin only
import { Router } from "express";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import { listColleges, listCollegeCompanies } from "./adminController.js";

const router = Router();

router.get(
  "/admin/colleges",
  protect,
  requireRole("SUPER_ADMIN"),
  asyncHandler(listColleges),
);
router.get(
  "/admin/colleges/:id/companies",
  protect,
  requireRole("SUPER_ADMIN"),
  asyncHandler(listCollegeCompanies),
);

export default router;
