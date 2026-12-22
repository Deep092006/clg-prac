// master routes
import { Router } from "express";
import {
  createDepartmentSchema,
  createBatchSchema,
  createSkillSchema,
  setActiveSchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  listDepartments,
  listBatches,
  listSkills,
  createDepartment,
  createBatch,
  createSkill,
  setDepartmentActive,
  setBatchActive,
  setSkillActive,
} from "./masterController.js";

const router = Router();

// everyone reads
router.get("/masters/departments", protect, termsGate, withScope, asyncHandler(listDepartments));
router.get("/masters/batches", protect, termsGate, withScope, asyncHandler(listBatches));
router.get("/masters/skills", protect, termsGate, withScope, asyncHandler(listSkills));

// department manages
router.post(
  "/dept/masters/departments",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(createDepartmentSchema),
  asyncHandler(createDepartment),
);
router.post(
  "/dept/masters/batches",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(createBatchSchema),
  asyncHandler(createBatch),
);
router.post(
  "/dept/masters/skills",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(createSkillSchema),
  asyncHandler(createSkill),
);
router.patch(
  "/dept/masters/departments/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(setActiveSchema),
  asyncHandler(setDepartmentActive),
);
router.patch(
  "/dept/masters/batches/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(setActiveSchema),
  asyncHandler(setBatchActive),
);
router.patch(
  "/dept/masters/skills/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(setActiveSchema),
  asyncHandler(setSkillActive),
);

export default router;
