// background jobs: close drives at deadline, expire offers
import { eq, and, lt } from "drizzle-orm";
import db from "../db/index.js";
import {
  drives,
  driveChangeLog,
  offers,
  applications,
} from "../db/schema/index.js";
import { notify } from "./notify.js";
import { addEvent } from "./applicationFlow.js";

// one pass of both jobs
export async function runJobs() {

  const now = new Date();

  // published drives past deadline become closed
  const expiredDrives = await db
    .select()
    .from(drives)
    .where(
      and(eq(drives.status, "PUBLISHED"), lt(drives.applyDeadline, now)),
    );

  for (const drive of expiredDrives) {
    await db
      .update(drives)
      .set({ status: "CLOSED", updatedAt: now })
      .where(eq(drives.id, drive.id));

    await db.insert(driveChangeLog).values({
      driveId: drive.id,
      changedBy: drive.createdBy,
      field: "status",
      oldValue: "PUBLISHED",
      newValue: "CLOSED",
      reason: "Deadline reached",
    });
  }

  // open offers past expiry expire, application goes back to rounds
  const expiredOffers = await db
    .select()
    .from(offers)
    .where(and(eq(offers.status, "ISSUED"), lt(offers.expiresAt, now)));

  for (const offer of expiredOffers) {
    await db
      .update(offers)
      .set({ status: "EXPIRED", respondedAt: now })
      .where(eq(offers.id, offer.id));

    await db
      .update(applications)
      .set({ status: "IN_ROUNDS", updatedAt: now })
      .where(eq(applications.id, offer.applicationId));

    await addEvent(offer.applicationId, "OFFER_EXPIRED", null, offer.studentId);
    await notify(
      offer.studentId,
      "OFFER_EXPIRED",
      "Offer expired",
      "An offer expired before you responded",
    );
  }

  return {
    drives_closed: expiredDrives.length,
    offers_expired: expiredOffers.length,
  };
}

// run every minute
export function startJobs() {

  setInterval(() => {
    runJobs().catch((err) => {
      console.error("job failed:", err);
    });
  }, 60 * 1000);
}
