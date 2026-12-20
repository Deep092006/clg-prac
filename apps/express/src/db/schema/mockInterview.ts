// ai mock interviews: session plus final feedback report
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

export const mockInterviews = pgTable("mock_interviews", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id),
  // null drive means a general interview
  driveId: uuid("drive_id").references(() => drives.id),
  roundType: varchar("round_type", { length: 12 }).notNull(),
  totalQuestions: integer("total_questions").notNull(),
  status: varchar("status", { length: 12 }).notNull().default("IN_PROGRESS"),
  report: jsonb("report"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});
