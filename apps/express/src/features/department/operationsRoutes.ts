// department operations routes
import { Router } from "express";
import {
  bulkApplicationsSchema,
  createRoundSchema,
  roundResultSchema,
  issueOfferSchema,
  extendOfferSchema,
} from "@placepath/shared";
import { protect, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  listApplicants,
  getApplicationDept,
  shortlistApplications,
  rejectApplications,
  createRound,
  listRounds,
  markRoundResult,
} from "./operationsController.js";
import {
  issueOffer,
  extendOffer,
  revokeOffer,
} from "./offerController.js";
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
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(listApplicants),
);
router.get(
  "/dept/applications/:id",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(getApplicationDept),
);
router.post(
  "/dept/drives/:id/shortlist",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(bulkApplicationsSchema),
  asyncHandler(shortlistApplications),
);
router.post(
  "/dept/drives/:id/reject",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(bulkApplicationsSchema),
  asyncHandler(rejectApplications),
);
router.post(
  "/dept/drives/:id/rounds",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(createRoundSchema),
  asyncHandler(createRound),
);
router.get(
  "/dept/drives/:id/rounds",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(listRounds),
);
router.post(
  "/dept/rounds/:id/results",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(roundResultSchema),
  asyncHandler(markRoundResult),
);

router.post(
  "/dept/drives/:id/offers",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(issueOfferSchema),
  asyncHandler(issueOffer),
);
router.post(
  "/dept/offers/:id/extend",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  validate(extendOfferSchema),
  asyncHandler(extendOffer),
);
router.post(
  "/dept/offers/:id/revoke",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(revokeOffer),
);

router.get(
  "/dept/drives/:id/export/applicants.xlsx",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(exportApplicants),
);
router.get(
  "/dept/drives/:id/export/resumes.zip",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(exportResumes),
);
router.get(
  "/dept/dashboard",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(deptDashboard),
);
router.get(
  "/dept/audit-logs",
  protect,
  requireRole("COLLEGE_DEPARTMENT"),
  asyncHandler(listAuditLogs),
);

export default router;
