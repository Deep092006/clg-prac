// student routes
import { Router } from "express";
import { updateProfileSchema, setSkillsSchema } from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { termsGate } from "../../middleware/termsGate.js";
import { asyncHandler } from "../../middleware/error.js";
import { getProfile, updateProfile, setSkills } from "./studentController.js";
import { listStudentDrives, getStudentDrive } from "./driveController.js";
import multer from "multer";
import { applySchema, confirmAttendanceSchema } from "@placepath/shared";
import { uploadResume, listResumes } from "./resumeController.js";
import {
  applyToDrive,
  listApplications,
  getApplication,
  withdrawApplication,
  studentHome,
  confirmAttendance,
} from "./applicationController.js";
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

router.post(
  "/student/resumes",
  protect,
  requireRole("STUDENT"),
  termsGate,
  upload.single("resume"),
  asyncHandler(uploadResume),
);
router.get(
  "/student/resumes",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(listResumes),
);
router.post(
  "/student/drives/:id/apply",
  protect,
  requireRole("STUDENT"),
  termsGate,
  validate(applySchema),
  asyncHandler(applyToDrive),
);
router.get(
  "/student/applications",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(listApplications),
);
router.get(
  "/student/applications/:id",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(getApplication),
);
router.post(
  "/student/applications/:id/withdraw",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(withdrawApplication),
);
router.post(
  "/student/applications/:id/confirm-attendance",
  protect,
  requireRole("STUDENT"),
  termsGate,
  validate(confirmAttendanceSchema),
  asyncHandler(confirmAttendance),
);
router.get(
  "/student/home",
  protect,
  requireRole("STUDENT"),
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
  termsGate,
  asyncHandler(listMyOffers),
);
router.post(
  "/student/offers/:id/accept",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(acceptOffer),
);
router.post(
  "/student/offers/:id/decline",
  protect,
  requireRole("STUDENT"),
  termsGate,
  asyncHandler(declineOffer),
);

export default router;
