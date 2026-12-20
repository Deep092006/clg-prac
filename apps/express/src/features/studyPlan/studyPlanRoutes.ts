// study plan routes
import { Router } from "express";
import { protect, requireRole, passwordChangeGate } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  generateStudyPlan,
  getStudyPlan,
  studyPlanMessage,
  setTaskDone,
} from "./studyPlanController.js";

const router = Router();

const studentOnly = [protect, requireRole("STUDENT"), passwordChangeGate, termsGate];

router.post("/student/study-plan/generate", ...studentOnly, asyncHandler(generateStudyPlan));
router.get("/student/study-plan", ...studentOnly, asyncHandler(getStudyPlan));
router.post("/student/study-plan/:id/message", ...studentOnly, asyncHandler(studyPlanMessage));
router.patch("/student/study-plan/tasks/:taskId", ...studentOnly, asyncHandler(setTaskDone));

export default router;
