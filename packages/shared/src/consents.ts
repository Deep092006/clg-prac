// consent validation schemas
import { z } from "zod";

export const acceptConsentsSchema = z.object({
  consent_text_ids: z.array(z.string().uuid()).min(1),
});
export type AcceptConsentsInput = z.infer<typeof acceptConsentsSchema>;

export const publishConsentTextSchema = z.object({
  type: z.enum(["TERMS", "PRIVACY", "DRIVE_SHARE"]),
  body: z.string().min(20),
});
export type PublishConsentTextInput = z.infer<typeof publishConsentTextSchema>;
