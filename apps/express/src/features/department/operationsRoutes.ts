// operations routes: dept all, company own-drive only, admin any college
import { Router } from "express";
import multer from "multer";
import {
  bulkApplicationsSchema,
  createRoundSchema,
  updateRoundSchema,
  roundResultSchema,
  issueOfferSchema,
  extendOfferSchema,
} from "@placepath/shared";
import { protect, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  listApplicants,
  getApplicationDept,
  shortlistApplications,
  rejectApplications,
  createRound,
  listRounds,
  updateRound,
  markRoundResult,
} from "./operationsController.js";
import {
  issueOffer,
  extendOffer,
  revokeOffer,
} from "./offerController.js";
import {
  parseRoundResultsFile,
  previewRoundResults,
  parseStudentsFile,
  previewStudentsImport,
  getImportJob,
  confirmStudentsImport,
  downloadCredentials,
} from "./importController.js";
import {
  exportApplicants,
  exportResumes,
  deptDashboard,
  listAuditLogs,
} from "./exportController.js";

const router = Router();

router.get(
  "/dept/drives/:id/applicants",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(listApplicants),
);
router.get(
  "/dept/applications/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(getApplicationDept),
);
router.post(
  "/dept/drives/:id/shortlist",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(bulkApplicationsSchema),
  asyncHandler(shortlistApplications),
);
router.post(
  "/dept/drives/:id/reject",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(bulkApplicationsSchema),
  asyncHandler(rejectApplications),
);
router.post(
  "/dept/drives/:id/rounds",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(createRoundSchema),
  asyncHandler(createRound),
);
router.get(
  "/dept/drives/:id/rounds",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(listRounds),
);
router.patch(
  "/dept/rounds/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(updateRoundSchema),
  asyncHandler(updateRound),
);
router.post(
  "/dept/rounds/:id/results",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(roundResultSchema),
  asyncHandler(markRoundResult),
);

router.post(
  "/dept/drives/:id/offers",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(issueOfferSchema),
  asyncHandler(issueOffer),
);
router.post(
  "/dept/offers/:id/extend",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  validate(extendOfferSchema),
  asyncHandler(extendOffer),
);
router.post(
  "/dept/offers/:id/revoke",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(revokeOffer),
);

router.get(
  "/dept/drives/:id/export/applicants.xlsx",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(exportApplicants),
);
router.get(
  "/dept/drives/:id/export/resumes.zip",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(exportResumes),
);
router.get(
  "/dept/dashboard",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(deptDashboard),
);
router.get(
  "/dept/audit-logs",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(listAuditLogs),
);

// import file upload: memory, max 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post(
  "/dept/imports/students/parse",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  upload.single("file"),
  asyncHandler(parseStudentsFile),
);
router.post(
  "/dept/imports/students/preview",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  upload.single("file"),
  asyncHandler(previewStudentsImport),
);
router.get(
  "/dept/imports/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(getImportJob),
);
router.post(
  "/dept/imports/rounds/:roundId/parse",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  upload.single("file"),
  asyncHandler(parseRoundResultsFile),
);
router.post(
  "/dept/imports/rounds/:roundId/preview",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  upload.single("file"),
  asyncHandler(previewRoundResults),
);
router.post(
  "/dept/imports/:id/confirm",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"),
  withScope,
  asyncHandler(confirmStudentsImport),
);
router.get(
  "/dept/imports/:id/credentials",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  asyncHandler(downloadCredentials),
);

export default router;
