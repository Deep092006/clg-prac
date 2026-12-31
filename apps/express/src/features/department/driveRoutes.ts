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

// same gates on every route below
const deptCompanyAdmin = [protect, requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"), withScope];

router.post(
  "/dept/drives",
  ...deptCompanyAdmin,
  validate(createDriveSchema),
  asyncHandler(createDrive),
);
router.get(
  "/dept/drives",
  ...deptCompanyAdmin,
  asyncHandler(listDrives),
);
router.get(
  "/dept/drives/:id",
  ...deptCompanyAdmin,
  asyncHandler(getDrive),
);
router.patch(
  "/dept/drives/:id",
  ...deptCompanyAdmin,
  validate(updateDriveSchema),
  asyncHandler(updateDrive),
);
router.post(
  "/dept/drives/:id/publish",
  ...deptCompanyAdmin,
  asyncHandler(publishDrive),
);
router.post(
  "/dept/drives/:id/close",
  ...deptCompanyAdmin,
  asyncHandler(closeDrive),
);
router.post(
  "/dept/drives/:id/cancel",
  ...deptCompanyAdmin,
  validate(cancelDriveSchema),
  asyncHandler(cancelDrive),
);
router.post(
  "/dept/drives/:id/clone",
  ...deptCompanyAdmin,
  asyncHandler(cloneDrive),
);

export default router;
