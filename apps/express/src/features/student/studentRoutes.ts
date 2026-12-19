// student routes
import { Router } from "express";
import { updateProfileSchema, setSkillsSchema } from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import { getProfile, updateProfile, setSkills } from "./studentController.js";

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

export default router;
