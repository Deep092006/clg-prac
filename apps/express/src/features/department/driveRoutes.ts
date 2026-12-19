// drive routes, department only
import { Router } from "express";
import {
  createDriveSchema,
  updateDriveSchema,
  cancelDriveSchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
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
  requireRole("COLLEGE_DEPARTMENT"),
  validate(createDriveSchema),
  asyncHandler(createDrive),
);
router.get(
  "/dept/drives",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(listDrives),
);
router.get(
  "/dept/drives/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(getDrive),
);
router.patch(
  "/dept/drives/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(updateDriveSchema),
  asyncHandler(updateDrive),
);
router.post(
  "/dept/drives/:id/publish",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(publishDrive),
);
router.post(
  "/dept/drives/:id/close",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(closeDrive),
);
router.post(
  "/dept/drives/:id/cancel",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(cancelDriveSchema),
  asyncHandler(cancelDrive),
);
router.post(
  "/dept/drives/:id/clone",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(cloneDrive),
);

export default router;
