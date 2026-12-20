// ats checker reports: score breakdown plus ai analysis, saved per run
import {
  pgTable,
  uuid,
  integer,
  varchar,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { users } from "./auth.js";
import { drives } from "./drives.js";
import { resumes } from "./applications.js";

export const atsReports = pgTable("ats_reports", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id),
  // null drive means a general role check
  driveId: uuid("drive_id").references(() => drives.id),
  resumeId: uuid("resume_id")
    .notNull()
    .references(() => resumes.id),
  score: integer("score").notNull(),
  band: varchar("band", { length: 12 }).notNull(),
  report: jsonb("report").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
