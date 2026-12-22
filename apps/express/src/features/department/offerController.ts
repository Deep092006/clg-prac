// offers: dept/company/admin issue for a drive, student accepts or declines
import { Response } from "express";
import { eq, and, ne, desc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  drives,
  companies,
  applications,
  offers,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { notify } from "../../lib/notify.js";
import { addEvent } from "../../lib/applicationFlow.js";
import { formatIst, timeLeft } from "../../lib/time.js";
import { assertOwnDrive, assertCanSeeApplication } from "../../lib/scope.js";

// is this string shaped like a uuid? bad shape means not found
function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// offer answer shape
async function buildOffer(offer: typeof offers.$inferSelect) {

  const driveRows = await db
    .select()
    .from(drives)
    .where(eq(drives.id, offer.driveId));

  const companyRows = await db
    .select()
    .from(companies)
    .where(eq(companies.id, driveRows[0].companyId));

  return {
    id: offer.id,
    application_id: offer.applicationId,
    drive: {
      id: driveRows[0].id,
      title: driveRows[0].title,
      role_title: driveRows[0].roleTitle,
      company: companyRows[0].name,
    },
    package_lpa: Number(offer.packageLpa),
    status: offer.status,
    expires_at: offer.expiresAt,
    expires_ist: formatIst(offer.expiresAt),
    paperwork_deadline: offer.paperworkDeadline,
    paperwork_deadline_ist: offer.paperworkDeadline
      ? formatIst(offer.paperworkDeadline)
      : null,
    paperwork_time_left: offer.paperworkDeadline
      ? timeLeft(offer.paperworkDeadline)
      : null,
    created_at: offer.createdAt,
  };
}

// issue an offer (department)
export async function issueOffer(req: AuthRequest, res: Response) {

  const driveId = req.params.id as string;

  if (!looksLikeUuid(driveId)) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  const driveRows = await db
    .select()
    .from(drives)
    .where(
      and(eq(drives.id, driveId), eq(drives.collegeId, req.user!.college_id!)),
    );

  if (driveRows.length === 0) {
    throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
  }

  assertOwnDrive(req, driveRows[0]);

  const appRows = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.id, req.body.application_id),
        eq(applications.driveId, driveId),
      ),
    );

  if (appRows.length === 0) {
    throw new AppError(404, "APPLICATION_NOT_FOUND", "Application not found");
  }

  const app = appRows[0];
  await assertCanSeeApplication(req, app);

  if (app.status !== "SHORTLISTED" && app.status !== "IN_ROUNDS") {
    throw new AppError(
      400,
      "INVALID_STATUS",
      "Offers go to shortlisted or in-rounds students",
    );
  }

  const days = (req.body.expires_in_days as number | undefined) ?? 7;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const offerRows = await db
    .insert(offers)
    .values({
      applicationId: app.id,
      driveId,
      studentId: app.studentId,
      packageLpa: String(req.body.package_lpa),
      status: "ISSUED",
      expiresAt,
      paperworkDeadline: req.body.paperwork_deadline
        ? new Date(req.body.paperwork_deadline)
        : null,
    })
    .returning();

  await db
    .update(applications)
    .set({ status: "OFFERED", updatedAt: new Date() })
    .where(eq(applications.id, app.id));

  await addEvent(app.id, "OFFER_ISSUED", `${req.body.package_lpa} LPA`, req.user!.sub);
  await notify(
    app.studentId,
    "OFFER_ISSUED",
    "You have an offer",
    `${driveRows[0].title}: ${req.body.package_lpa} LPA`,
  );
  await audit(req.user!.college_id!, req.user!.sub, "OFFER_ISSUE", "OFFER", offerRows[0].id, {
    package_lpa: req.body.package_lpa,
  });

  res.status(201).json({ data: await buildOffer(offerRows[0]) });
}

// offer in scope or 404 (company: own drive offers only)
async function deptOffer(req: AuthRequest, offerId: string) {

  if (!looksLikeUuid(offerId)) {
    throw new AppError(404, "OFFER_NOT_FOUND", "Offer not found");
  }

  const rows = await db
    .select()
    .from(offers)
    .innerJoin(drives, eq(offers.driveId, drives.id))
    .where(
      and(eq(offers.id, offerId), eq(drives.collegeId, req.user!.college_id!)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "OFFER_NOT_FOUND", "Offer not found");
  }

  if (
    req.user!.role === "COMPANY" &&
    rows[0].drives.companyId !== req.user!.company_id
  ) {
    throw new AppError(404, "OFFER_NOT_FOUND", "Offer not found");
  }

  return rows[0].offers;
}

// extend an offer deadline (department)
export async function extendOffer(req: AuthRequest, res: Response) {

  const offer = await deptOffer(req, req.params.id as string);

  if (offer.status !== "ISSUED") {
    throw new AppError(400, "INVALID_STATUS", "Only an open offer can be extended");
  }

  const newExpiry = new Date(
    offer.expiresAt.getTime() + (req.body.days as number) * 24 * 60 * 60 * 1000,
  );

  const updated = await db
    .update(offers)
    .set({ expiresAt: newExpiry })
    .where(eq(offers.id, offer.id))
    .returning();

  await notify(offer.studentId, "OFFER_EXTENDED", "Offer extended", "You have more time to decide");
  await audit(req.user!.college_id!, req.user!.sub, "OFFER_EXTEND", "OFFER", offer.id, {
    days: req.body.days,
  });

  res.json({ data: await buildOffer(updated[0]) });
}

// revoke an offer (department)
export async function revokeOffer(req: AuthRequest, res: Response) {

  const offer = await deptOffer(req, req.params.id as string);

  if (offer.status !== "ISSUED") {
    throw new AppError(400, "INVALID_STATUS", "Only an open offer can be revoked");
  }

  const updated = await db
    .update(offers)
    .set({ status: "REVOKED", respondedAt: new Date() })
    .where(eq(offers.id, offer.id))
    .returning();

  await db
    .update(applications)
    .set({ status: "REJECTED", updatedAt: new Date() })
    .where(eq(applications.id, offer.applicationId));

  await addEvent(offer.applicationId, "OFFER_REVOKED", null, req.user!.sub);
  await notify(offer.studentId, "OFFER_REVOKED", "Offer update", "An offer was withdrawn");
  await audit(req.user!.college_id!, req.user!.sub, "OFFER_REVOKE", "OFFER", offer.id);

  res.json({ data: await buildOffer(updated[0]) });
}

// my offers (student)
export async function listMyOffers(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(offers)
    .where(eq(offers.studentId, req.user!.sub))
    .orderBy(desc(offers.createdAt));

  const list = [];
  for (const offer of rows) {
    list.push(await buildOffer(offer));
  }

  res.json({ data: list });
}

// my open offer or 404 (student side)
async function myOffer(req: AuthRequest, offerId: string) {

  if (!looksLikeUuid(offerId)) {
    throw new AppError(404, "OFFER_NOT_FOUND", "Offer not found");
  }

  const rows = await db
    .select()
    .from(offers)
    .where(and(eq(offers.id, offerId), eq(offers.studentId, req.user!.sub)));

  if (rows.length === 0) {
    throw new AppError(404, "OFFER_NOT_FOUND", "Offer not found");
  }

  if (rows[0].status !== "ISSUED") {
    throw new AppError(400, "INVALID_STATUS", "This offer is no longer open");
  }

  if (rows[0].expiresAt.getTime() < Date.now()) {
    throw new AppError(400, "OFFER_EXPIRED", "This offer has expired");
  }

  return rows[0];
}

// accept an offer: other active applications auto-withdraw
export async function acceptOffer(req: AuthRequest, res: Response) {

  const offer = await myOffer(req, req.params.id as string);

  const updated = await db
    .update(offers)
    .set({ status: "ACCEPTED", respondedAt: new Date() })
    .where(eq(offers.id, offer.id))
    .returning();

  await db
    .update(applications)
    .set({ status: "ACCEPTED", updatedAt: new Date() })
    .where(eq(applications.id, offer.applicationId));

  await addEvent(offer.applicationId, "OFFER_ACCEPTED", null, req.user!.sub);

  // withdraw my other active applications
  const others = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.studentId, req.user!.sub),
        ne(applications.id, offer.applicationId),
      ),
    );

  for (const other of others) {
    if (
      other.status === "APPLIED" ||
      other.status === "SHORTLISTED" ||
      other.status === "IN_ROUNDS" ||
      other.status === "OFFERED"
    ) {
      await db
        .update(applications)
        .set({ status: "WITHDRAWN", updatedAt: new Date() })
        .where(eq(applications.id, other.id));
      await addEvent(
        other.id,
        "WITHDRAWN",
        "Accepted another offer",
        req.user!.sub,
      );

      // close its open offer too
      await db
        .update(offers)
        .set({ status: "DECLINED", respondedAt: new Date() })
        .where(
          and(eq(offers.applicationId, other.id), eq(offers.status, "ISSUED")),
        );
    }
  }

  await notify(
    req.user!.sub,
    "OFFER_ACCEPTED",
    "Offer accepted",
    "Congratulations, your placement is confirmed",
  );

  res.json({ data: await buildOffer(updated[0]) });
}

// decline an offer
export async function declineOffer(req: AuthRequest, res: Response) {

  const offer = await myOffer(req, req.params.id as string);

  const updated = await db
    .update(offers)
    .set({ status: "DECLINED", respondedAt: new Date() })
    .where(eq(offers.id, offer.id))
    .returning();

  await db
    .update(applications)
    .set({ status: "DECLINED", updatedAt: new Date() })
    .where(eq(applications.id, offer.applicationId));

  await addEvent(offer.applicationId, "OFFER_DECLINED", null, req.user!.sub);

  res.json({ data: await buildOffer(updated[0]) });
}
