// in-app notifications, one small helper
import db from "../db/index.js";
import { notifications } from "../db/schema/index.js";

export async function notify(
  userId: string,
  type: string,
  title: string,
  body?: string,
) {

  await db.insert(notifications).values({
    userId,
    type,
    title,
    body: body ?? null,
  });
}
