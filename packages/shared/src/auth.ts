// auth validation schemas, shared by backend and frontend
import { z } from "zod";

export const signupSchema = z.object({
  // single-college product: code is optional, backend picks the one college
  college_code: z.string().min(1).optional(),
  email: z.string().email(),
  password: z.string().min(8),
  full_name: z.string().min(1),
  role: z.string().optional(),
  accept_terms: z.literal(true),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const verifyOtpSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const resendOtpSchema = z.object({
  email: z.string().email(),
});
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;

export const signinSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type SigninInput = z.infer<typeof signinSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  password: z.string().min(8),
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["COLLEGE_DEPARTMENT", "COMPANY"]),
  college_code: z.string().optional(),
  company_id: z.string().uuid().optional(),
});
export type InviteInput = z.infer<typeof inviteSchema>;

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
  full_name: z.string().min(1),
  accept_terms: z.literal(true),
});
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
