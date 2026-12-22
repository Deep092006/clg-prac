// drives: a company coming to a college with eligibility rules
import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  smallint,
  integer,
  boolean,
  timestamp,
  check,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users, departments } from "./auth.js";
import { companies } from "./companies.js";
import { batches, skills } from "./masters.js";

export const drives = pgTable(
  "drives",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id),
    title: varchar("title", { length: 200 }).notNull(),
    roleTitle: varchar("role_title", { length: 200 }).notNull(),
    description: text("description"),
    location: varchar("location", { length: 200 }),
    workMode: varchar("work_mode", { length: 20 }).notNull().default("ONSITE"),
    packageMinLpa: numeric("package_min_lpa", { precision: 6, scale: 2 }),
    packageMaxLpa: numeric("package_max_lpa", { precision: 6, scale: 2 }),
    openings: integer("openings"),
    applyDeadline: timestamp("apply_deadline", { withTimezone: true }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("DRAFT"),
    resumeRequired: boolean("resume_required").notNull().default(true),

    // eligibility rules, null means no rule
    minCgpa: numeric("min_cgpa", { precision: 4, scale: 2 }),
    maxBacklogs: smallint("max_backlogs"),
    minTenthPercent: numeric("min_tenth_percent", { precision: 5, scale: 2 }),
    minTwelfthPercent: numeric("min_twelfth_percent", { precision: 5, scale: 2 }),
    maxGapYears: smallint("max_gap_years"),
    genderCriterion: varchar("gender_criterion", { length: 10 }),

    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // student/dept drive lists: one college, published, by deadline
    index("drives_college_status_deadline_idx").on(t.collegeId, t.status, t.applyDeadline),
    index("drives_company_status_idx").on(t.companyId, t.status),
    check(
      "drives_work_mode_check",
      sql`${t.workMode} in ('ONSITE','REMOTE','HYBRID')`,
    ),
    check(
      "drives_status_check",
      sql`${t.status} in ('DRAFT','PUBLISHED','CLOSED','CANCELLED')`,
    ),
    check(
      "drives_gender_check",
      sql`${t.genderCriterion} is null or ${t.genderCriterion} in ('MALE','FEMALE','OTHER')`,
    ),
  ],
);

// departments allowed to apply
export const driveDepartments = pgTable(
  "drive_departments",
  {
    driveId: uuid("drive_id")
      .notNull()
      .references(() => drives.id),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id),
  },
  (t) => [primaryKey({ columns: [t.driveId, t.departmentId] })],
);

// batches allowed to apply
export const driveBatches = pgTable(
  "drive_batches",
  {
    driveId: uuid("drive_id")
      .notNull()
      .references(() => drives.id),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batches.id),
  },
  (t) => [primaryKey({ columns: [t.driveId, t.batchId] })],
);

// skills the drive lists, used for the match count
export const driveSkills = pgTable(
  "drive_skills",
  {
    driveId: uuid("drive_id")
      .notNull()
      .references(() => drives.id),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id),
  },
  (t) => [primaryKey({ columns: [t.driveId, t.skillId] })],
);

// every important edit lands here with a reason
export const driveChangeLog = pgTable("drive_change_log", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  driveId: uuid("drive_id")
    .notNull()
    .references(() => drives.id),
  changedBy: uuid("changed_by")
    .notNull()
    .references(() => users.id),
  field: varchar("field", { length: 50 }).notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  reason: varchar("reason", { length: 300 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
