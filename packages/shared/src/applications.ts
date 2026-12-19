// application validation schemas
import { z } from "zod";

export const applySchema = z.object({
  accept_drive_share: z.literal(true),
});
export type ApplyInput = z.infer<typeof applySchema>;

export const confirmAttendanceSchema = z.object({
  round_id: z.string().uuid(),
});
export type ConfirmAttendanceInput = z.infer<typeof confirmAttendanceSchema>;
