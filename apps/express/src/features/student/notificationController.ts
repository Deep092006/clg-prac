// notifications: read mine, mark read
import { Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import db from "../../db/index.js";
import { notifications } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";

// my notifications, newest first
export async function listNotifications(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, req.user!.sub))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  let unread = 0;
  for (const n of rows) {
    if (!n.isRead) {
      unread++;
    }
  }

  res.json({
    data: {
      unread_count: unread,
      items: rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        is_read: n.isRead,
        created_at: n.createdAt,
      })),
    },
  });
}

// mark one as read
export async function markNotificationRead(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(notifications)
    .where(
      and(
        eq(notifications.id, req.params.id as string),
        eq(notifications.userId, req.user!.sub),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "NOTIFICATION_NOT_FOUND", "Notification not found");
  }

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.id, req.params.id as string));

  res.json({ data: { read: true } });
}
