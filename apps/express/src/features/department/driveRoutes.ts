// drive routes: dept runs all drives, company only its own, admin any college
import { Router } from "express";
import {
  createDriveSchema,
  updateDriveSchema,
  cancelDriveSchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  createDrive,
  listDrives,
  getDrive,
  updateDrive,
  publishDrive,
  closeDrive,
  cancelDrive,
  cloneDrive,
} from "./driveController.js";

const router = Router();

router.post(
  "/dept/drives",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(createDriveSchema),
  asyncHandler(createDrive),
);
router.get(
  "/dept/drives",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(listDrives),
);
router.get(
  "/dept/drives/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(getDrive),
);
router.patch(
  "/dept/drives/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(updateDriveSchema),
  asyncHandler(updateDrive),
);
router.post(
  "/dept/drives/:id/publish",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(publishDrive),
);
router.post(
  "/dept/drives/:id/close",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(closeDrive),
);
router.post(
  "/dept/drives/:id/cancel",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(cancelDriveSchema),
  asyncHandler(cancelDrive),
);
router.post(
  "/dept/drives/:id/clone",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(cloneDrive),
);

export default router;
