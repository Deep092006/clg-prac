// consent helpers: current texts, and writing acceptance rows
import { eq, and, desc } from "drizzle-orm";
import db from "../db/index.js";
import { consentTexts, consents } from "../db/schema/index.js";

// current TERMS and PRIVACY texts of a college
export async function currentTexts(collegeId: string) {

  const rows = await db
    .select()
    .from(consentTexts)
    .where(
      and(
        eq(consentTexts.collegeId, collegeId),
        eq(consentTexts.isCurrent, true),
      ),
    );

  return rows;
}

// write GIVEN rows for the current TERMS and PRIVACY
export async function acceptCurrentConsents(userId: string, collegeId: string) {

  const texts = await currentTexts(collegeId);

  for (const text of texts) {
    if (text.type === "DRIVE_SHARE") {
      continue;
    }

    await db.insert(consents).values({
      collegeId,
      userId,
      consentTextId: text.id,
      type: text.type,
      status: "GIVEN",
    });
  }
}

// has this user accepted the current TERMS and PRIVACY?
export async function hasAcceptedCurrent(userId: string, collegeId: string) {

  const texts = await currentTexts(collegeId);
  const needed = texts.filter((t) => t.type !== "DRIVE_SHARE");

  if (needed.length === 0) {
    return true;
  }

  const given = await db
    .select()
    .from(consents)
    .where(
      and(eq(consents.userId, userId), eq(consents.status, "GIVEN")),
    );

  const givenIds = given.map((g) => g.consentTextId);

  for (const text of needed) {
    if (!givenIds.includes(text.id)) {
      return false;
    }
  }

  return true;
}

// did this student say yes to sharing with this drive's company?
// the newest DRIVE_SHARE row wins: apply gives, withdraw takes back
export async function hasDriveShareConsent(
  userId: string,
  driveId: string,
  collegeId: string,
) {

  const rows = await db
    .select()
    .from(consents)
    .where(
      and(
        eq(consents.userId, userId),
        eq(consents.driveId, driveId),
        eq(consents.type, "DRIVE_SHARE"),
      ),
    )
    .orderBy(desc(consents.givenAt));

  if (rows.length > 0) {
    return rows[0].status === "GIVEN";
  }

  // no row: only ok when the college never had a share text to accept
  const texts = await currentTexts(collegeId);
  const shareText = texts.find((t) => t.type === "DRIVE_SHARE");

  return !shareText;
}

// students of one drive who currently consent to company sharing
// null means no share text exists, so nobody is filtered out
export async function consentedStudentIds(driveId: string, collegeId: string) {

  const texts = await currentTexts(collegeId);
  const shareText = texts.find((t) => t.type === "DRIVE_SHARE");

  if (!shareText) {
    return null;
  }

  const rows = await db
    .select()
    .from(consents)
    .where(
      and(eq(consents.driveId, driveId), eq(consents.type, "DRIVE_SHARE")),
    )
    .orderBy(desc(consents.givenAt));

  // newest row per student decides
  const seen = new Set<string>();
  const allowed = new Set<string>();

  for (const row of rows) {
    if (seen.has(row.userId)) {
      continue;
    }
    seen.add(row.userId);
    if (row.status === "GIVEN") {
      allowed.add(row.userId);
    }
  }

  return allowed;
}
