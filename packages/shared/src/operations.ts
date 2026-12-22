// operations validation schemas
import { z } from "zod";

export const bulkApplicationsSchema = z.object({
  application_ids: z.array(z.string().uuid()).min(1).max(200),
  reason: z.string().max(500).optional(),
});
export type BulkApplicationsInput = z.infer<typeof bulkApplicationsSchema>;

export const createRoundSchema = z.object({
  name: z.string().min(1).max(150),
  scheduled_at: z.string().datetime({ offset: true }).optional(),
});
export type CreateRoundInput = z.infer<typeof createRoundSchema>;

// edit a round: name and/or date-time, null clears the date
export const updateRoundSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  scheduled_at: z.string().datetime({ offset: true }).nullable().optional(),
});
export type UpdateRoundInput = z.infer<typeof updateRoundSchema>;

export const roundResultSchema = z.object({
  application_id: z.string().uuid(),
  result: z.enum(["PASS", "FAIL", "ABSENT"]),
  score: z.number().min(0).max(100).optional(),
  note: z.string().max(500).optional(),
});
export type RoundResultInput = z.infer<typeof roundResultSchema>;

export const issueOfferSchema = z.object({
  application_id: z.string().uuid(),
  package_lpa: z.number().positive().max(9999),
  expires_in_days: z.number().int().min(1).max(60).default(7),
  paperwork_deadline: z.string().datetime().optional(),
});
export type IssueOfferInput = z.infer<typeof issueOfferSchema>;

export const extendOfferSchema = z.object({
  days: z.number().int().min(1).max(30),
});
export type ExtendOfferInput = z.infer<typeof extendOfferSchema>;
