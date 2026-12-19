// consent tables: the texts students read, and who accepted what
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users } from "./auth.js";

// terms, privacy and drive-share texts, versioned per college
export const consentTexts = pgTable(
  "consent_texts",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    type: varchar("type", { length: 30 }).notNull(),
    version: integer("version").notNull(),
    body: text("body").notNull(),
    isCurrent: boolean("is_current").notNull().default(true),
    publishedBy: uuid("published_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "consent_texts_type_check",
      sql`${t.type} in ('TERMS','PRIVACY','DRIVE_SHARE')`,
    ),
  ],
);

// one row per acceptance: this user accepted this exact version
export const consents = pgTable(
  "consents",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    consentTextId: uuid("consent_text_id")
      .notNull()
      .references(() => consentTexts.id),
    type: varchar("type", { length: 30 }).notNull(),
    driveId: uuid("drive_id"),
    status: varchar("status", { length: 20 }).notNull().default("GIVEN"),
    givenAt: timestamp("given_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "consents_type_check",
      sql`${t.type} in ('TERMS','PRIVACY','DRIVE_SHARE')`,
    ),
    check("consents_status_check", sql`${t.status} in ('GIVEN','WITHDRAWN')`),
  ],
);
