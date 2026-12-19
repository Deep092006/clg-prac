// drive validation schemas
import { z } from "zod";

export const createDriveSchema = z.object({
  company_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  role_title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  location: z.string().max(200).optional(),
  work_mode: z.enum(["ONSITE", "REMOTE", "HYBRID"]).optional(),
  package_min_lpa: z.number().min(0).optional(),
  package_max_lpa: z.number().min(0).optional(),
  openings: z.number().int().min(1).optional(),
  apply_deadline: z.string().datetime({ offset: true }),
  resume_required: z.boolean().optional(),
  min_cgpa: z.number().min(0).max(10).optional(),
  max_backlogs: z.number().int().min(0).optional(),
  min_tenth_percent: z.number().min(0).max(100).optional(),
  min_twelfth_percent: z.number().min(0).max(100).optional(),
  max_gap_years: z.number().int().min(0).optional(),
  gender_criterion: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  department_ids: z.array(z.string().uuid()).min(1),
  batch_ids: z.array(z.string().uuid()).min(1),
  skill_ids: z.array(z.string().uuid()).optional(),
});
export type CreateDriveInput = z.infer<typeof createDriveSchema>;

export const updateDriveSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  role_title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  location: z.string().max(200).optional(),
  work_mode: z.enum(["ONSITE", "REMOTE", "HYBRID"]).optional(),
  package_min_lpa: z.number().min(0).optional(),
  package_max_lpa: z.number().min(0).optional(),
  openings: z.number().int().min(1).optional(),
  apply_deadline: z.string().datetime({ offset: true }).optional(),
  resume_required: z.boolean().optional(),
  min_cgpa: z.number().min(0).max(10).optional(),
  max_backlogs: z.number().int().min(0).optional(),
  min_tenth_percent: z.number().min(0).max(100).optional(),
  min_twelfth_percent: z.number().min(0).max(100).optional(),
  max_gap_years: z.number().int().min(0).optional(),
  gender_criterion: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  department_ids: z.array(z.string().uuid()).min(1).optional(),
  batch_ids: z.array(z.string().uuid()).min(1).optional(),
  skill_ids: z.array(z.string().uuid()).optional(),
  reason: z.string().min(1).max(300).optional(),
});
export type UpdateDriveInput = z.infer<typeof updateDriveSchema>;

export const cancelDriveSchema = z.object({
  reason: z.string().min(1).max(300),
});
export type CancelDriveInput = z.infer<typeof cancelDriveSchema>;
