// consent routes
import { Router } from "express";
import {
  acceptConsentsSchema,
  publishConsentTextSchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, optionalProtect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import { withScope } from "../../lib/scope.js";
import {
  getCurrentTexts,
  acceptConsents,
  myConsents,
  publishConsentText,
} from "./consentController.js";

const router = Router();

router.get("/consent-texts/current", optionalProtect, asyncHandler(getCurrentTexts));
router.post(
  "/consents/accept",
  protect,
  validate(acceptConsentsSchema),
  asyncHandler(acceptConsents),
);
router.get("/consents", protect, asyncHandler(myConsents));
router.post(
  "/dept/consent-texts",
  protect,
  requireRole("COLLEGE_DEPARTMENT", "SUPER_ADMIN"),
  withScope,
  validate(publishConsentTextSchema),
  asyncHandler(publishConsentText),
);

export default router;
