// student routes
import { Router } from "express";
import { updateProfileSchema, setSkillsSchema } from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole, passwordChangeGate } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import { getProfile, updateProfile, setSkills, addCustomSkill } from "./studentController.js";
import { listStudentDrives, getStudentDrive } from "./driveController.js";
import multer from "multer";
import { applySchema, confirmAttendanceSchema } from "@placepath/shared";
import { uploadResume, listResumes, generateAutoResume } from "./resumeController.js";
import {
  applyToDrive,
  listApplications,
  getApplication,
  withdrawApplication,
  studentHome,
  confirmAttendance,
} from "./applicationController.js";
import {
  listPrepareResources,
  getPrepareResource,
  setPrepareProgress,
} from "./prepareController.js";
import {
  listNotifications,
  markNotificationRead,
} from "./notificationController.js";
import {
  listMyOffers,
  acceptOffer,
  declineOffer,
} from "../department/offerController.js";

// resume upload: memory, max 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();

router.get(
  "/student/profile",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(getProfile),
);
router.patch(
  "/student/profile",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  validate(updateProfileSchema),
  asyncHandler(updateProfile),
);
router.put(
  "/student/skills",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  validate(setSkillsSchema),
  asyncHandler(setSkills),
);

router.post(
  "/student/skills/custom",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(addCustomSkill),
);

router.get(
  "/student/drives",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(listStudentDrives),
);
router.get(
  "/student/drives/:id",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(getStudentDrive),
);

router.post(
  "/student/resumes",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  upload.single("resume"),
  asyncHandler(uploadResume),
);
router.get(
  "/student/resumes",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(listResumes),
);
router.post(
  "/student/resumes/auto-generate",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(generateAutoResume),
);
router.post(
  "/student/drives/:id/apply",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  validate(applySchema),
  asyncHandler(applyToDrive),
);
router.get(
  "/student/applications",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(listApplications),
);
router.get(
  "/student/applications/:id",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(getApplication),
);
router.post(
  "/student/applications/:id/withdraw",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(withdrawApplication),
);
router.post(
  "/student/applications/:id/confirm-attendance",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  validate(confirmAttendanceSchema),
  asyncHandler(confirmAttendance),
);
router.get(
  "/student/home",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(studentHome),
);
router.get("/notifications", protect, asyncHandler(listNotifications));
router.post(
  "/notifications/:id/read",
  protect,
  asyncHandler(markNotificationRead),
);

router.get(
  "/student/offers",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(listMyOffers),
);
router.post(
  "/student/offers/:id/accept",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(acceptOffer),
);
router.post(
  "/student/offers/:id/decline",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(declineOffer),
);

export default router;

router.get(
  "/student/prepare/resources",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(listPrepareResources),
);
router.get(
  "/student/prepare/resources/:id",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(getPrepareResource),
);
router.put(
  "/student/prepare/resources/:id/progress",
  protect,
  requireRole("STUDENT"),
  passwordChangeGate,
  termsGate,
  asyncHandler(setPrepareProgress),
);
