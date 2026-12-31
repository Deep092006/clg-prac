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

// same gates on every route below
const deptAdmin = [protect, requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"), withScope];

router.get(
  "/dept/prepare/resources",
  ...deptAdmin,
  asyncHandler(listDeptResources),
);
router.post(
  "/dept/prepare/resources",
  ...deptAdmin,
  asyncHandler(createDeptResource),
);
router.patch(
  "/dept/prepare/resources/:id",
  ...deptAdmin,
  asyncHandler(updateDeptResource),
);
router.delete(
  "/dept/prepare/resources/:id",
  ...deptAdmin,
  asyncHandler(deleteDeptResource),
);

export default router;
