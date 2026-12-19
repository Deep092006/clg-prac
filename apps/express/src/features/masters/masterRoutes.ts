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
router.get("/masters/departments", protect, termsGate, asyncHandler(listDepartments));
router.get("/masters/batches", protect, termsGate, asyncHandler(listBatches));
router.get("/masters/skills", protect, termsGate, asyncHandler(listSkills));

// department manages
router.post(
  "/dept/masters/departments",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(createDepartmentSchema),
  asyncHandler(createDepartment),
);
router.post(
  "/dept/masters/batches",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(createBatchSchema),
  asyncHandler(createBatch),
);
router.post(
  "/dept/masters/skills",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(createSkillSchema),
  asyncHandler(createSkill),
);
router.patch(
  "/dept/masters/departments/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(setActiveSchema),
  asyncHandler(setDepartmentActive),
);
router.patch(
  "/dept/masters/batches/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(setActiveSchema),
  asyncHandler(setBatchActive),
);
router.patch(
  "/dept/masters/skills/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(setActiveSchema),
  asyncHandler(setSkillActive),
);

export default router;
