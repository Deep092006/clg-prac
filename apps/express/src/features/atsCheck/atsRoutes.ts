// ats checker routes
import { Router } from "express";
import { protect, requireRole, passwordChangeGate } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  runAtsCheck,
  listAtsReports,
  getAtsReport,
} from "./atsController.js";

const router = Router();

const studentOnly = [protect, requireRole("STUDENT"), passwordChangeGate, termsGate];

router.post("/student/ats-check", ...studentOnly, asyncHandler(runAtsCheck));
router.get("/student/ats-check", ...studentOnly, asyncHandler(listAtsReports));
router.get("/student/ats-check/:id", ...studentOnly, asyncHandler(getAtsReport));

export default router;
