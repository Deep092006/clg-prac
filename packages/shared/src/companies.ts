// company validation schemas
import { z } from "zod";

export const createCompanySchema = z.object({
  name: z.string().min(1).max(200),
  website: z.string().max(300).optional(),
  sector: z.string().max(100).optional(),
});
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

export const updateCompanySchema = z.object({
  name: z.string().min(1).max(200).optional(),
  website: z.string().max(300).optional(),
  sector: z.string().max(100).optional(),
  is_active: z.boolean().optional(),
});
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
