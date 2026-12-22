// rounds, round results, offers, audit logs
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  timestamp,
  jsonb,
  check,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users } from "./auth.js";
import { drives } from "./drives.js";
import { applications } from "./applications.js";

// interview rounds of a drive
export const rounds = pgTable("rounds", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  driveId: uuid("drive_id")
    .notNull()
    .references(() => drives.id),
  name: varchar("name", { length: 150 }).notNull(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// one result per student per round
export const roundResults = pgTable(
  "round_results",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    roundId: uuid("round_id")
      .notNull()
      .references(() => rounds.id),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id),
    result: varchar("result", { length: 10 }).notNull(),
    score: numeric("score", { precision: 5, scale: 2 }),
    note: varchar("note", { length: 500 }),
    markedBy: uuid("marked_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("round_results_unique").on(t.roundId, t.applicationId),
    check("round_results_result_check", sql`${t.result} in ('PASS','FAIL','ABSENT')`),
  ],
);

// student confirmed they will attend a round
export const roundAttendance = pgTable(
  "round_attendance",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    roundId: uuid("round_id")
      .notNull()
      .references(() => rounds.id),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("round_attendance_unique").on(t.roundId, t.applicationId),
  ],
);

// offers made to students
export const offers = pgTable(
  "offers",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id),
    driveId: uuid("drive_id")
      .notNull()
      .references(() => drives.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    packageLpa: numeric("package_lpa", { precision: 6, scale: 2 }).notNull(),
    status: varchar("status", { length: 15 }).notNull().default("ISSUED"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    // joining paperwork deadline, set when the college knows it (home shows it)
    paperworkDeadline: timestamp("paperwork_deadline", { withTimezone: true }),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // my offers, newest first
    index("offers_student_created_idx").on(t.studentId, t.createdAt),
    check(
      "offers_status_check",
      sql`${t.status} in ('ISSUED','ACCEPTED','DECLINED','REVOKED','EXPIRED')`,
    ),
  ],
);

// who did what, for sensitive actions
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  collegeId: uuid("college_id")
    .notNull()
    .references(() => colleges.id),
  actorId: uuid("actor_id").references(() => users.id),
  action: varchar("action", { length: 60 }).notNull(),
  targetType: varchar("target_type", { length: 40 }).notNull(),
  targetId: uuid("target_id"),
  details: jsonb("details"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
