// student routes
import { Router } from "express";
import {
  updateProfileSchema,
  setSkillsSchema,
  applySchema,
  confirmAttendanceSchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole, passwordChangeGate } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import { getProfile, updateProfile, setSkills, addCustomSkill } from "./studentController.js";
import { listStudentDrives, getStudentDrive } from "./driveController.js";
import multer from "multer";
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

// every student route runs the same gates
const studentOnly = [protect, requireRole("STUDENT"), passwordChangeGate, termsGate];

// resume upload: memory, max 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();

router.get(
  "/student/profile",
  ...studentOnly,
  asyncHandler(getProfile),
);
router.patch(
  "/student/profile",
  ...studentOnly,
  validate(updateProfileSchema),
  asyncHandler(updateProfile),
);
router.put(
  "/student/skills",
  ...studentOnly,
  validate(setSkillsSchema),
  asyncHandler(setSkills),
);

router.post(
  "/student/skills/custom",
  ...studentOnly,
  asyncHandler(addCustomSkill),
);

router.get(
  "/student/drives",
  ...studentOnly,
  asyncHandler(listStudentDrives),
);
router.get(
  "/student/drives/:id",
  ...studentOnly,
  asyncHandler(getStudentDrive),
);

router.post(
  "/student/resumes",
  ...studentOnly,
  upload.single("resume"),
  asyncHandler(uploadResume),
);
router.get(
  "/student/resumes",
  ...studentOnly,
  asyncHandler(listResumes),
);
router.post(
  "/student/resumes/auto-generate",
  ...studentOnly,
  asyncHandler(generateAutoResume),
);
router.post(
  "/student/drives/:id/apply",
  ...studentOnly,
  validate(applySchema),
  asyncHandler(applyToDrive),
);
router.get(
  "/student/applications",
  ...studentOnly,
  asyncHandler(listApplications),
);
router.get(
  "/student/applications/:id",
  ...studentOnly,
  asyncHandler(getApplication),
);
router.post(
  "/student/applications/:id/withdraw",
  ...studentOnly,
  asyncHandler(withdrawApplication),
);
router.post(
  "/student/applications/:id/confirm-attendance",
  ...studentOnly,
  validate(confirmAttendanceSchema),
  asyncHandler(confirmAttendance),
);
router.get(
  "/student/home",
  ...studentOnly,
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
  ...studentOnly,
  asyncHandler(listMyOffers),
);
router.post(
  "/student/offers/:id/accept",
  ...studentOnly,
  asyncHandler(acceptOffer),
);
router.post(
  "/student/offers/:id/decline",
  ...studentOnly,
  asyncHandler(declineOffer),
);


router.get(
  "/student/prepare/resources",
  ...studentOnly,
  asyncHandler(listPrepareResources),
);
router.get(
  "/student/prepare/resources/:id",
  ...studentOnly,
  asyncHandler(getPrepareResource),
);
router.put(
  "/student/prepare/resources/:id/progress",
  ...studentOnly,
  asyncHandler(setPrepareProgress),
);

export default router;
