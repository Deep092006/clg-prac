// audit log: who did what on sensitive actions
import db from "../db/index.js";
import { auditLogs } from "../db/schema/index.js";

export async function audit(
  collegeId: string,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string | null,
  details?: Record<string, unknown>,
) {

  await db.insert(auditLogs).values({
    collegeId,
    actorId,
    action,
    targetType,
    targetId,
    details: details ?? null,
  });
}
