// consent helpers: current texts, and writing acceptance rows
import { eq, and } from "drizzle-orm";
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
