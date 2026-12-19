// application validation schemas
import { z } from "zod";

export const applySchema = z.object({
  accept_drive_share: z.literal(true),
});
export type ApplyInput = z.infer<typeof applySchema>;
