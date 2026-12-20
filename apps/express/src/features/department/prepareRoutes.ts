// department prepare routes
import { Router } from "express";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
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
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(listDeptResources),
);
router.post(
  "/dept/prepare/resources",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(createDeptResource),
);
router.patch(
  "/dept/prepare/resources/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(updateDeptResource),
);
router.delete(
  "/dept/prepare/resources/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(deleteDeptResource),
);

export default router;
