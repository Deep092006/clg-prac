// profile and masters validation schemas
import { z } from "zod";

// every field optional, PATCH style
export const updateProfileSchema = z.object({
  roll_number: z.string().min(1).max(30).optional(),
  phone: z.string().max(20).optional(),
  department_id: z.string().uuid().optional(),
  batch_id: z.string().uuid().optional(),
  section: z.string().max(10).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  current_semester: z.number().int().min(1).max(8).optional(),
  cgpa: z.number().min(0).max(10).optional(),
  active_backlogs: z.number().int().min(0).optional(),
  tenth_percent: z.number().min(0).max(100).optional(),
  twelfth_percent: z.number().min(0).max(100).optional(),
  diploma_percent: z.number().min(0).max(100).optional(),
  gap_years: z.number().int().min(0).optional(),
  github_url: z.string().url().max(300).optional(),
  linkedin_url: z.string().url().max(300).optional(),
  portfolio_url: z.string().url().max(300).optional(),
  placement_opt_out: z.boolean().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const setSkillsSchema = z.object({
  skill_ids: z.array(z.string().uuid()).max(30),
});
export type SetSkillsInput = z.infer<typeof setSkillsSchema>;

export const createDepartmentSchema = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(200),
});
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;

export const createBatchSchema = z.object({
  name: z.string().min(1).max(50),
  graduation_year: z.number().int().min(2020).max(2100),
});
export type CreateBatchInput = z.infer<typeof createBatchSchema>;

export const createSkillSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.string().max(50).optional(),
});
export type CreateSkillInput = z.infer<typeof createSkillSchema>;

export const setActiveSchema = z.object({
  is_active: z.boolean(),
});
export type SetActiveInput = z.infer<typeof setActiveSchema>;
