// student routes
import { Router } from "express";
import { updateProfileSchema, setSkillsSchema } from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import { getProfile, updateProfile, setSkills } from "./studentController.js";
import { listStudentDrives, getStudentDrive } from "./driveController.js";

const router = Router();

router.get(
  "/student/profile",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(getProfile),
);
router.patch(
  "/student/profile",
  protect,
  requireRole("STUDENT"),
  termsGate,
  validate(updateProfileSchema),
  asyncHandler(updateProfile),
);
router.put(
  "/student/skills",
  protect,
  requireRole("STUDENT"),
  termsGate,
  validate(setSkillsSchema),
  asyncHandler(setSkills),
);

router.get(
  "/student/drives",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(listStudentDrives),
);
router.get(
  "/student/drives/:id",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(getStudentDrive),
);

export default router;
