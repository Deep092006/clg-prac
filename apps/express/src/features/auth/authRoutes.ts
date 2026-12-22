// auth routes
import { Router } from "express";
import {
  signupSchema,
  verifyOtpSchema,
  resendOtpSchema,
  signinSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  inviteSchema,
  acceptInviteSchema,
} from "@placepath/shared";
import { validate } from "../../middleware/validate.js";
import { protect, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/error.js";
import {
  signup,
  verifyOtp,
  resendOtp,
  signin,
  refresh,
  signout,
  forgotPassword,
  resetPassword,
  me,
  changePassword,
  createInvite,
  acceptInvite,
} from "./authController.js";

const router = Router();

router.post("/signup", validate(signupSchema), asyncHandler(signup));
router.post("/verify-otp", validate(verifyOtpSchema), asyncHandler(verifyOtp));
router.post("/resend-otp", validate(resendOtpSchema), asyncHandler(resendOtp));
router.post("/signin", validate(signinSchema), asyncHandler(signin));
router.post("/refresh", asyncHandler(refresh));
router.post("/signout", asyncHandler(signout));
router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  asyncHandler(forgotPassword),
);
router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  asyncHandler(resetPassword),
);
router.get("/me", protect, asyncHandler(me));
router.post("/change-password", protect, asyncHandler(changePassword));
router.post(
  "/invitations",
  protect,
  requireRole("SUPER_ADMIN", "COLLEGE_DEPARTMENT"),
  validate(inviteSchema),
  asyncHandler(createInvite),
);
router.post(
  "/accept-invite",
  validate(acceptInviteSchema),
  asyncHandler(acceptInvite),
);

export default router;
