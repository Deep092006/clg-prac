// department prepare routes
import { Router } from "express";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  listDeptResources,
  createDeptResource,
  updateDeptResource,
  deleteDeptResource,
} from "./prepareController.js";

const router = Router();

router.get(
  "/dept/prepare/resources",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(listDeptResources),
);
router.post(
  "/dept/prepare/resources",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(createDeptResource),
);
router.patch(
  "/dept/prepare/resources/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(updateDeptResource),
);
router.delete(
  "/dept/prepare/resources/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(deleteDeptResource),
);

export default router;
