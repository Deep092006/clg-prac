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

// same gates on every route below
const deptCompanyAdmin = [protect, requireRole("COLLEGE_DEPARTMENT", "COMPANY", "SUPER_ADMIN"), withScope];
const deptAdmin = [protect, requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"), withScope];

router.get(
  "/dept/drives/:id/applicants",
  ...deptCompanyAdmin,
  asyncHandler(listApplicants),
);
router.get(
  "/dept/applications/:id",
  ...deptCompanyAdmin,
  asyncHandler(getApplicationDept),
);
router.post(
  "/dept/drives/:id/shortlist",
  ...deptCompanyAdmin,
  validate(bulkApplicationsSchema),
  asyncHandler(shortlistApplications),
);
router.post(
  "/dept/drives/:id/reject",
  ...deptCompanyAdmin,
  validate(bulkApplicationsSchema),
  asyncHandler(rejectApplications),
);
router.post(
  "/dept/drives/:id/rounds",
  ...deptCompanyAdmin,
  validate(createRoundSchema),
  asyncHandler(createRound),
);
router.get(
  "/dept/drives/:id/rounds",
  ...deptCompanyAdmin,
  asyncHandler(listRounds),
);
router.patch(
  "/dept/rounds/:id",
  ...deptCompanyAdmin,
  validate(updateRoundSchema),
  asyncHandler(updateRound),
);
router.post(
  "/dept/rounds/:id/results",
  ...deptCompanyAdmin,
  validate(roundResultSchema),
  asyncHandler(markRoundResult),
);

router.post(
  "/dept/drives/:id/offers",
  ...deptCompanyAdmin,
  validate(issueOfferSchema),
  asyncHandler(issueOffer),
);
router.post(
  "/dept/offers/:id/extend",
  ...deptCompanyAdmin,
  validate(extendOfferSchema),
  asyncHandler(extendOffer),
);
router.post(
  "/dept/offers/:id/revoke",
  ...deptCompanyAdmin,
  asyncHandler(revokeOffer),
);

router.get(
  "/dept/drives/:id/export/applicants.xlsx",
  ...deptCompanyAdmin,
  asyncHandler(exportApplicants),
);
router.get(
  "/dept/drives/:id/export/resumes.zip",
  ...deptCompanyAdmin,
  asyncHandler(exportResumes),
);
router.get(
  "/dept/dashboard",
  ...deptAdmin,
  asyncHandler(deptDashboard),
);
router.get(
  "/dept/audit-logs",
  ...deptAdmin,
  asyncHandler(listAuditLogs),
);

// import file upload: memory, max 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post(
  "/dept/imports/students/parse",
  ...deptAdmin,
  upload.single("file"),
  asyncHandler(parseStudentsFile),
);
router.post(
  "/dept/imports/students/preview",
  ...deptAdmin,
  upload.single("file"),
  asyncHandler(previewStudentsImport),
);
router.get(
  "/dept/imports/:id",
  ...deptCompanyAdmin,
  asyncHandler(getImportJob),
);
router.post(
  "/dept/imports/rounds/:roundId/parse",
  ...deptCompanyAdmin,
  upload.single("file"),
  asyncHandler(parseRoundResultsFile),
);
router.post(
  "/dept/imports/rounds/:roundId/preview",
  ...deptCompanyAdmin,
  upload.single("file"),
  asyncHandler(previewRoundResults),
);
router.post(
  "/dept/imports/:id/confirm",
  ...deptCompanyAdmin,
  asyncHandler(confirmStudentsImport),
);
router.get(
  "/dept/imports/:id/credentials",
  ...deptAdmin,
  asyncHandler(downloadCredentials),
);

export default router;
