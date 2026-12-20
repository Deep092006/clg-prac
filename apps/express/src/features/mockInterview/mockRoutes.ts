// mock interview routes
import { Router } from "express";
import { protect, requireRole, passwordChangeGate } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  startInterview,
  answerInterview,
  endInterview,
  getInterview,
  listInterviews,
} from "./mockController.js";

const router = Router();

const studentOnly = [protect, requireRole("STUDENT"), passwordChangeGate, termsGate];

router.post("/student/mock-interview/start", ...studentOnly, asyncHandler(startInterview));
router.get("/student/mock-interview", ...studentOnly, asyncHandler(listInterviews));
router.get("/student/mock-interview/:id", ...studentOnly, asyncHandler(getInterview));
router.post("/student/mock-interview/:id/message", ...studentOnly, asyncHandler(answerInterview));
router.post("/student/mock-interview/:id/end", ...studentOnly, asyncHandler(endInterview));

export default router;
