// consents: read current texts, accept them, publish new versions
import { Request, Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import db from "../../db/index.js";
import { colleges, consentTexts, consents } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { currentTexts } from "../../lib/consents.js";

// current texts of a college (public, signup page reads this)
export async function getCurrentTexts(req: Request, res: Response) {

  const collegeCode = req.query.college_code as string | undefined;

  // logged-in users get their own college texts without the code
  const authReq = req as AuthRequest;
  let collegeId = authReq.user?.college_id ?? null;

  if (!collegeId) {
    if (!collegeCode) {
      throw new AppError(400, "VALIDATION_ERROR", "college_code is required");
    }

    const collegeRows = await db
      .select()
      .from(colleges)
      .where(eq(colleges.code, collegeCode));

    if (collegeRows.length === 0) {
      throw new AppError(404, "COLLEGE_NOT_FOUND", "College not found");
    }

    collegeId = collegeRows[0].id;
  }

  const texts = await currentTexts(collegeId);

  res.json({
    data: texts.map((t) => ({
      id: t.id,
      type: t.type,
      version: t.version,
      body: t.body,
    })),
  });
}

// accept the current TERMS and PRIVACY
export async function acceptConsents(req: AuthRequest, res: Response) {

  const { consent_text_ids } = req.body;
  const collegeId = req.user!.college_id!;

  const texts = await currentTexts(collegeId);
  const needed = texts.filter((t) => t.type !== "DRIVE_SHARE");

  // the ids sent must cover the current TERMS and PRIVACY
  for (const text of needed) {
    if (!consent_text_ids.includes(text.id)) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Please accept the current terms and privacy policy",
      );
    }
  }

  for (const text of needed) {
    await db.insert(consents).values({
      collegeId,
      userId: req.user!.sub,
      consentTextId: text.id,
      type: text.type,
      status: "GIVEN",
    });
  }

  res.json({ data: { accepted: true } });
}

// my consent history
export async function myConsents(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(consents)
    .where(eq(consents.userId, req.user!.sub))
    .orderBy(desc(consents.givenAt));

  res.json({
    data: rows.map((c) => ({
      id: c.id,
      type: c.type,
      status: c.status,
      given_at: c.givenAt,
    })),
  });
}

// department publishes a new version, it becomes current
export async function publishConsentText(req: AuthRequest, res: Response) {

  const { type, body } = req.body;
  const collegeId = req.user!.college_id!;

  // old version stops being current
  await db
    .update(consentTexts)
    .set({ isCurrent: false })
    .where(
      and(
        eq(consentTexts.collegeId, collegeId),
        eq(consentTexts.type, type),
        eq(consentTexts.isCurrent, true),
      ),
    );

  // next version number
  const oldRows = await db
    .select()
    .from(consentTexts)
    .where(
      and(eq(consentTexts.collegeId, collegeId), eq(consentTexts.type, type)),
    )
    .orderBy(desc(consentTexts.version))
    .limit(1);

  const version = oldRows.length > 0 ? oldRows[0].version + 1 : 1;

  const rows = await db
    .insert(consentTexts)
    .values({
      collegeId,
      type,
      version,
      body,
      isCurrent: true,
      publishedBy: req.user!.sub,
    })
    .returning();

  res.status(201).json({
    data: {
      id: rows[0].id,
      type: rows[0].type,
      version: rows[0].version,
    },
  });
}
