// ai resume builder tables: one draft per building session, sections hold the content
import {
  pgTable,
  uuid,
  varchar,
  boolean,
  integer,
  jsonb,
  timestamp,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { users } from "./auth.js";

// one resume being built with the agent
export const resumeDrafts = pgTable(
  "resume_drafts",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    title: varchar("title", { length: 120 }).notNull().default("My resume"),
    status: varchar("status", { length: 15 }).notNull().default("BUILDING"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "resume_drafts_status_check",
      sql`${t.status} in ('BUILDING','READY')`,
    ),
  ],
);

// one section of the draft, bullets are plain text lines
export const resumeSections = pgTable(
  "resume_sections",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => resumeDrafts.id),
    type: varchar("type", { length: 20 }).notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    bullets: jsonb("bullets").notNull().default([]),
    done: boolean("done").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "resume_sections_type_check",
      sql`${t.type} in ('SUMMARY','PROJECTS','SKILLS','EXPERIENCE','ACHIEVEMENTS','EDUCATION')`,
    ),
  ],
);
