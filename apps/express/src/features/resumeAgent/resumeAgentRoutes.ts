// resume agent routes, student only
import { Router } from "express";
import { protect, requireRole, passwordChangeGate } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  startDraft,
  sendMessage,
  getDraft,
  updateSection,
  generatePdf,
} from "./resumeAgentController.js";

const router = Router();

router.use("/student/resume-agent", protect, requireRole("STUDENT"), passwordChangeGate, termsGate);

router.post("/student/resume-agent/start", asyncHandler(startDraft));
router.post("/student/resume-agent/:draftId/message", asyncHandler(sendMessage));
router.get("/student/resume-agent/:draftId", asyncHandler(getDraft));
router.post("/student/resume-agent/:draftId/pdf", asyncHandler(generatePdf));
router.patch(
  "/student/resume-agent/:draftId/sections/:sectionId",
  asyncHandler(updateSection),
);

export default router;
