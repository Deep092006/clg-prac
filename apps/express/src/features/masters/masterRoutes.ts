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

// same gates on every route below
const mastersRead = [protect, termsGate, withScope];
const deptAdmin = [protect, requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"), withScope];

// everyone reads
router.get("/masters/departments", ...mastersRead, asyncHandler(listDepartments));
router.get("/masters/batches", ...mastersRead, asyncHandler(listBatches));
router.get("/masters/skills", ...mastersRead, asyncHandler(listSkills));

// department manages
router.post(
  "/dept/masters/departments",
  ...deptAdmin,
  validate(createDepartmentSchema),
  asyncHandler(createDepartment),
);
router.post(
  "/dept/masters/batches",
  ...deptAdmin,
  validate(createBatchSchema),
  asyncHandler(createBatch),
);
router.post(
  "/dept/masters/skills",
  ...deptAdmin,
  validate(createSkillSchema),
  asyncHandler(createSkill),
);
router.patch(
  "/dept/masters/departments/:id",
  ...deptAdmin,
  validate(setActiveSchema),
  asyncHandler(setDepartmentActive),
);
router.patch(
  "/dept/masters/batches/:id",
  ...deptAdmin,
  validate(setActiveSchema),
  asyncHandler(setBatchActive),
);
router.patch(
  "/dept/masters/skills/:id",
  ...deptAdmin,
  validate(setActiveSchema),
  asyncHandler(setSkillActive),
);

export default router;
